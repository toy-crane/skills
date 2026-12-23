#!/usr/bin/env python3
"""Read and count what a person did in this machine's Claude Code and Codex sessions.

    review_sessions.py read                     the saved answers, then every wording of the last 14 days
    review_sessions.py search REGEX... [--not REGEX] [--ids]
                                                the wordings of the last 90 days that match any of these, or
                                                only their ids, ready for count
    review_sessions.py count IDS[@DATE]...      each group's sessions, period, and projects, after DATE if given
    review_sessions.py answer WHAT ANSWER...    save what the person decided, one line each
    review_sessions.py compare (IDS | --error REGEX) (--split DATE | --skill NAME)
                                                sessions with it before and after a day, or by the version of
                                                a skill each session loaded

`read` and `search` say when more pages follow; `--page N` prints one.

A wording is one thing the person typed, one command they called, or the name of one key they entered.
Wordings that differ only in spacing, punctuation, or case share an id. Counts are of sessions, never of
times. Keys, tokens, e-mail addresses, and phone numbers are masked before anything is printed or saved.
Only `answer` writes, and only to ~/.review-sessions/answers.md. Standard library only.
"""
import argparse
import datetime as dt
import glob
import json
import logging
logging.getLogger().addHandler(logging.NullHandler())  # a pyenv build without blake2 logs on import hashlib
import hashlib
import operator
import os
import re
import sys
from collections import Counter, defaultdict, namedtuple
from functools import lru_cache, partial
from multiprocessing import Pool

HOME = os.path.expanduser("~")
ANSWERS = os.path.join(HOME, ".review-sessions", "answers.md")
NOW = dt.datetime.now().astimezone()
READ_SINCE = NOW - dt.timedelta(days=14)
COUNT_SINCE = NOW - dt.timedelta(days=90)
REPEAT = 3     # sessions
PAGE = 28_000  # bytes; past 30,000 Claude Code saves a command's output to a file and shows only its start

# kind: "said" (value: the words), "error", "load" (value: the skill's version), or "active" (a log's first
# and last moment).
Event = namedtuple("Event", "uid session time cwd kind value")

MASKS = [(re.compile(pattern, re.A), hidden) for pattern, hidden in (
    (r"(://[^/\s:@]{1,64}:)[^@\s]{1,200}@", r"\1<secret>@"),
    (r"[\w.+-]{1,64}@[\w-]+(?:\.[\w-]+)+", "<email>"),
    (r"(?i)([\w.-]{0,40}(?:key|token|secret|password|passwd|credential)[\w.-]{0,40}[\"']?\s*[=:]\s*)(?:\"[^\"]*\"|'[^']*'|[!-~]+)", r"\1<secret>"),
    (r"((?:비밀번호|비번|암호)\s*(?:는|은|:|=)\s*)[!-~]{4,}", r"\1<secret>"),
    (r"(?i)(--[\w-]{0,40}(?:key|token|secret|password)\s+|(?:비밀번호|비번|암호|password|passwd)\s+(?:is\s+)?(?=[!-~]*\d))[!-~]{4,}", r"\1<secret>"),
    (r"(?i)\b(bearer\s+)[\w.~+/=-]{8,}", r"\1<secret>"),
    (r"\b(?:gh[pousr]_|xox[abp]-|lin_api_|[sr]k_(?:live|test)_|(?:sk-|re_)(?=[\w-]*[\dA-Z]))[\w-]{8,}|\bA[KS]IA[0-9A-Z]{16}\b|[0-9a-f]{32,}", "<secret>"),
    (r"(?<![\w-])(?=[\w-]*\d)(?=[\w-]*[a-z])(?=[\w-]*[A-Z])[\w-]{20,}", "<secret>"),
    (r"\+(?=(?:[ ().-]{0,2}\d){9})[\d ().-]*\d|(?<!\d)(?:0|82)1[016789][ -]?\d{3,4}[ -]?\d{4}(?!\d)", "<phone>"),
    (r"(?<![\d-])(?:\(\d{2,4}\) ?|\d{2,4}[ .-])\d{3,4}[ .-]\d{4}(?![\d-])", "<phone>"),
)]
KEY_NAME = re.compile(r"\b([A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+)\W{0,3}<secret>")
HOST_BLOCK = re.compile(r"<([a-z][a-z0-9]*(?:[-_][a-z0-9]+)+)\b[^>]*>.*?</\1\b[^>]*>", re.S)
CODEX_HOST = ("# AGENTS.md instructions", "<INSTRUCTIONS>", "<permissions", "<skill>")
LOADED = re.compile(r"Base directory for this skill: [^\n]*/([\w:-]+)\s*\n(.*?)(?:\n+ARGUMENTS: .*)?$", re.S)
SCRATCH = re.compile(r"/projects/-(?:private|var|tmp)-")
NO_PROJECT = re.compile(r"/(?:private|var|tmp)/|.*/scratch-workspaces/")  # the Claude app's folder for a chat without one
NOT_TYPED = ("isMeta", "isSidechain", "isCompactSummary", "textNotTyped", "hostSaysNotTyped", "mayNotBeTyped")


# ---------------------------------------------------------------- reading the logs

def mask(text):
    for pattern, hidden in MASKS:
        text = pattern.sub(hidden, text)
    return " ".join(text.split())


def moment(stamp):
    try:
        return dt.datetime.fromisoformat(str(stamp).replace("Z", "+00:00")).astimezone()
    except ValueError:
        return None


def text_of(content):
    if isinstance(content, str):
        return content
    return "\n".join(str(part.get("text") or "") for part in content or [] if isinstance(part, dict))


def content_of(record):
    return (record.get("message") or {}).get("content")


def blocks(record):
    content = content_of(record)
    return [block for block in content if isinstance(block, dict)] if isinstance(content, list) else []


def records_with(data, *needles):
    """The records that hold one of these bytes. Most of a log is tool output nobody needs parsed."""
    lines = set()
    for needle in needles:
        at = data.find(needle)
        while at >= 0:
            end = data.find(b"\n", at)
            end = len(data) if end < 0 else end
            lines.add((data.rfind(b"\n", 0, at) + 1, end))
            at = data.find(needle, end)
    for start, end in sorted(lines):
        try:
            record = json.loads(data[start:end])
        except ValueError:
            continue
        if isinstance(record, dict):
            yield record


def typed(text):
    """The wordings in one message a person sent: their words, or a command and what they typed after it."""
    command = re.search(r"<command-name>/?([^<]+)</command-name>", text)
    if command:
        after = re.search(r"<command-args>(.*?)</command-args>", text, re.S)
        parts = ["/" + command.group(1), after.group(1) if after else ""]
    else:
        text = re.sub(r"<bash-input>(.*?)</bash-input>", r"!\1", text, flags=re.S)
        parts = [re.sub(r"\[Image[^\]]*\]", "", HOST_BLOCK.sub("", text))]
    for words in filter(None, map(mask, parts)):
        yield words
        for name in KEY_NAME.findall(words):
            yield f"[key] {name}"


def own_answers(record):
    """The answers a person typed to an agent's question instead of picking an offered one."""
    details = record.get("toolUseResult")
    answers = details.get("answers") if isinstance(details, dict) else None
    for question in (details.get("questions") or []) if isinstance(answers, dict) else []:
        offered = sorted((str(option.get("label")) for option in question.get("options") or []), key=len, reverse=True)
        given = answers.get(question.get("question")) or ""
        for answer in map(str, given if isinstance(given, list) else [given]):
            rest = answer
            for label in offered:
                rest = rest.replace(label, "")
            if rest.strip(" ,") and not answer.startswith("[User "):  # Claude Code's own note that nobody answered
                yield answer


def entered_keys(data):
    """The keys a person entered in the secret-env pane: the call names the key, its result says it was saved."""
    for call in records_with(data, b"request_secret"):
        for block in blocks(call):
            if block.get("type") != "tool_use" or not str(block.get("name")).endswith("request_secret"):
                continue
            for answer in records_with(data, f'"tool_use_id":"{block.get("id")}"'.encode()):
                if any(re.search(r"\b(?:saved|stored)\b", text_of(result.get("content"))) for result in blocks(answer)):
                    yield answer, str((block.get("input") or {}).get("name"))


def ends(data):
    """A log's first and last dated records: the days its session was in use."""
    dated = [line for line in data.split(b"\n") if b'"timestamp":"' in line]
    return records_with(b"\n".join(dated[:1] + dated[-1:]), b"{")


def claude_events(data, error, skill):
    def event(record, kind, value=""):
        return Event(record.get("uuid"), record.get("sessionId"), moment(record.get("timestamp")), record.get("cwd") or "", kind, value)

    for record in records_with(data, b'"kind":"human"', b'"answers":{'):
        if record.get("type") != "user" or any(record.get(flag) for flag in NOT_TYPED):
            continue
        origin = record.get("origin")
        human = isinstance(origin, dict) and origin.get("kind") == "human"
        for text in [text_of(content_of(record))] if human else own_answers(record):
            for words in typed(text):
                yield event(record, "said", words)
    for record, name in entered_keys(data):
        yield event(record, "said", f"[key] {name}")
    if error:
        for record in records_with(data, b'"is_error":true'):
            if any(block.get("is_error") and error.search(text_of(block.get("content"))) for block in blocks(record)):
                yield event(record, "error")
        for record in ends(data):
            yield event(record, "active")
    if skill:
        for record in records_with(data, b"Base directory for this skill: "):
            loaded = LOADED.match(text_of(content_of(record))) if record.get("isMeta") else None
            if loaded and loaded.group(1) == skill:
                yield event(record, "load", hashlib.sha256(loaded.group(2).strip().encode("utf-8", "replace")).hexdigest()[:8])


def codex_events(data, error):
    meta = next(records_with(data, b'"session_meta"'), {}).get("payload") or {}

    def event(record, kind, value=""):
        return Event(None, meta.get("id"), moment(record.get("timestamp")), meta.get("cwd") or "", kind, value)

    if meta.get("originator") != "codex_exec" and meta.get("source") != "exec" and meta.get("thread_source") != "subagent":
        for record in records_with(data, b'"role":"user"'):
            payload = record.get("payload") or {}
            text = text_of(payload.get("content")) if record.get("type") == "response_item" and payload.get("role") == "user" else ""
            for words in typed(text) if not text.startswith(CODEX_HOST) else ():
                yield event(record, "said", words)
    if error:
        for record in ends(data):
            yield event(record, "active")
        for record in records_with(data, b'_call_output"'):
            output = (record.get("payload") or {}).get("output")
            text = text_of(output) if isinstance(output, (str, list)) else json.dumps(output, ensure_ascii=False)
            if re.search(r'(?:"exit_code"\s*:\s*|exit(?:ed with)? code )[1-9]', text[:600] + text[-200:]) and error.search(text):
                yield event(record, "error")


def events_in(path, error=None, skill=None):
    try:
        with open(path, "rb") as log:
            data = log.read()
    except OSError:
        return []
    found = codex_events(data, error) if "/.codex/sessions/" in path else claude_events(data, error, skill)
    return [event for event in found if event.time and event.time >= COUNT_SINCE]


def load(error=None, skill=None):
    """Every event of the last 90 days in order of time, and how many logs were read.

    A forked session starts with copies of the records it forked from, so a record that sits in several
    logs belongs to one session: the one whose id sorts first. Only skill loads
    stay in every log, for `compare` to know a fork's version.
    """
    paths = [path for pattern in (".claude/projects/*/*.jsonl", ".codex/sessions/*/*/*/*.jsonl")
             for path in glob.glob(os.path.join(HOME, pattern)) if os.path.getmtime(path) >= COUNT_SINCE.timestamp()]
    if error:  # evaluations run in temporary folders, and an agent's errors there are not its daily work
        paths = [path for path in paths if not SCRATCH.search(path)]
    read_log, workers = partial(events_in, error=error, skill=skill), min(os.cpu_count() or 1, len(paths) // 20)
    if workers > 1:
        with Pool(workers) as pool:
            found = pool.map(read_log, paths, chunksize=8)
    else:
        found = map(read_log, paths)
    once = {}
    for event in sorted((event for events in found for event in events), key=lambda event: (str(event.session), event.time)):
        origin = event.uid if event.uid and event.kind != "load" else (event.session, event.time)
        once.setdefault((origin, event.kind, event.value), event)
    return sorted(once.values(), key=lambda event: event.time), len(paths)


# ---------------------------------------------------------------- wordings, sessions, projects

def wording_id(words):
    plain = words if words[0] in "/![" else re.sub(r"[\W_ㅋㅎㅠㅜ]+", "", words.lower()) or words
    return hashlib.sha256(plain.encode("utf-8", "replace")).hexdigest()[:8]


def wordings(events):
    said = defaultdict(list)
    for event in events:
        if event.kind == "said":
            said[wording_id(event.value)].append(event)
    return said


def uses_of(said, ids):
    keys = [key for key in ids.split(",") if key]
    unknown = [key for key in keys if key not in said]
    if unknown:
        sys.exit(f"No wording has the id {', '.join(unknown)}.")
    return [event for key in dict.fromkeys(keys) for event in said[key]]


def sessions(events):
    return {event.session for event in events}


def day(event):
    return event.time.date().isoformat()


def date(text):
    return dt.date.fromisoformat(text).isoformat()


def period(events):
    days = sorted(map(day, events))
    return f"{days[0]} to {days[-1]}"


@lru_cache(None)
def project_of(folder):
    """The project a folder belongs to: its subfolders and worktrees are the same project."""
    worktree = re.match(r"(.+?)/\.claude/worktrees/", folder)
    if worktree:
        return worktree.group(1)
    at = folder
    while at != os.path.dirname(at):
        git = os.path.join(at, ".git")
        if os.path.isdir(git):
            return at
        if os.path.isfile(git):
            with open(git, encoding="utf-8", errors="replace") as pointer:
                main = re.match(r"gitdir:\s*(.+?)/\.git/worktrees/", pointer.read())
            return os.path.normpath(os.path.join(at, main.group(1))) if main else at
        at = os.path.dirname(at)
    gone = re.search(r"/\.codex/worktrees/[^/]+/([^/]+)", folder)  # Codex deletes these; only the name is left
    return gone.group(1) if gone else folder


def in_project(event):
    return not NO_PROJECT.match(short(event.cwd))


def projects(events):
    """Sessions per project, the project with the most first."""
    found = Counter(project for _, project in {(event.session, project_of(event.cwd)) for event in events if in_project(event)})
    for name in [project for project in found if "/" not in project]:
        for path in [project for project in found if project.endswith("/" + name)][:1]:
            found[path] += found.pop(name)
    return sorted(found.items(), key=lambda project: (-project[1], project[0]))


def short(path):
    return "~" + path[len(HOME):] if path.startswith(HOME) else path


def instruction_files(folders):
    """Where a rule the person already wrote down can be: their own files, and those of these projects."""
    places = [os.path.join(HOME, name) for name in (".claude/CLAUDE.md", ".claude/rules/**/*.md", ".codex/AGENTS.md")]
    for folder in folders:
        places += [os.path.join(folder, name) for name in ("CLAUDE.md", "CLAUDE.local.md", "AGENTS.md", ".claude/CLAUDE.md", ".claude/rules/**/*.md")]
        places.append(os.path.join(HOME, ".claude/projects", re.sub("[^a-zA-Z0-9]", "-", folder), "memory/MEMORY.md"))
    return sorted({path for place in places for path in glob.glob(place, recursive=True)})


# ---------------------------------------------------------------- commands

LINES = "Each line: id, sessions in the last 14 days/in 90 days, words."


def listing(said, keys, cut):
    """One line per wording, the most repeated first."""
    def line(key):
        recent = [event for event in said[key] if event.time >= READ_SINCE]
        return f"{key} {len(sessions(recent))}/{len(sessions(said[key]))} {cut(said[key][-1].value)}"
    return [line(key) for key in sorted(keys, key=lambda key: (-len(sessions(said[key])), said[key][0].time))]


def show(lines, page):
    """Print one page. Every line is on some page, so nothing is left out without a word."""
    pages, size = [[]], 0
    for line in lines:
        length = len(line.encode("utf-8", "replace")) + 1
        if size + length > PAGE:
            pages.append([])
            size = 0
        pages[-1].append(line)
        size += length
    if not 0 < page <= len(pages):
        sys.exit(f"There is no page {page}: the last one is {len(pages)}.")
    print("\n".join(pages[page - 1]))
    if page < len(pages):
        print(f"\nPage {page} of {len(pages)}. The same command with --page {page + 1} goes on.")


def read(args):
    events, logs = load()
    said = wordings(events)
    if logs and not said:
        print(f"{logs} session logs hold no typed words this script recognizes. The log format may have changed: "
              "report that, not that nothing repeats.")
        return
    try:
        with open(ANSWERS, encoding="utf-8") as saved:
            answers = ["Answers so far, as date | what | answer:", *saved.read().splitlines()]
    except FileNotFoundError:
        answers = ["No answers so far."]
    recent = [key for key, uses in said.items() if uses[-1].time >= READ_SINCE]
    show([*answers, "", f"Everything the person did in the last 14 days, {len(recent)} wordings. {LINES}",
          *listing(said, recent, lambda words: words if len(words) <= 1000 else words[:1000] + "…")], args.page)


def search(args):
    said = wordings(load()[0])

    def find(words):
        for pattern in args.patterns:
            found = re.search(pattern, words, re.I)
            if found:
                return found.start()
            if re.search(re.sub(r"\s+", "", pattern), re.sub(r"\s+", "", words), re.I):
                return 0
        return None

    def cut(words):
        start = max(0, find(words) - 40)
        return ("…" if start else "") + words[start:start + 120] + ("…" if len(words) > start + 120 else "")

    found = [key for key, uses in said.items() if find(uses[-1].value) is not None
             and not (args.without and re.search(args.without, uses[-1].value, re.I))]
    if args.ids:
        print(",".join(found))
        return
    show([f"{len(found)} wordings of the last 90 days match. {LINES}", *listing(said, found, cut)], args.page)


def count(args):
    said = wordings(load()[0])
    folders = set()
    for number, group in enumerate(args.groups, 1):
        ids, _, after = group.partition("@")
        after = after and date(after)
        uses = [event for event in uses_of(said, ids) if day(event) > after]
        where = projects(uses)
        line = f"{number}. {len(sessions(uses))} sessions" + (f" after {after}" if after else "")
        if uses:
            recent = sessions(event for event in uses if event.time >= READ_SINCE)
            named = ", ".join(f"{short(project)} {n}" for project, n in where[:3]) + (", …" if len(where) > 3 else "")
            outside = len(sessions(uses) - sessions(filter(in_project, uses)))
            line += f", {period(uses)}, {len(where)} project{'s' * (len(where) != 1)}" + (f" ({named})" if where else "")
            line += (f" and {outside} outside any project" if outside else "") + f", {len(recent)} in the last 14 days"
            words = Counter(words for _, words in sorted({(event.session, event.value) for event in uses})).most_common(1)[0][0]
            line += f', most often "{words[:60]}{"…" * (len(words) > 60)}"'
        if len(sessions(uses)) < REPEAT:
            print(line + f": fewer than {REPEAT}, no repeat")
        else:
            print(line)
            folders.update(project for project, _ in where)
    if folders:
        print("\nA rule against a repeat may already be in one of these:\n" + "\n".join(map(short, instruction_files(folders))))


def answer(args):
    if len(args.pairs) % 2:
        sys.exit("Give each WHAT its ANSWER.")
    fields = [mask(field).replace("|", "/") for field in args.pairs]
    lines = [f"{NOW.date()} | {what} | {decided}\n" for what, decided in zip(fields[::2], fields[1::2])]
    os.makedirs(os.path.dirname(ANSWERS), exist_ok=True)
    with open(ANSWERS, "a+", encoding="utf-8") as saved:
        saved.seek(0)
        before = saved.read()
        saved.write(("" if not before or before.endswith("\n") else "\n") + "".join(lines))
    print("".join(lines), end="")


def compare(args):
    error = re.compile(args.error, re.I) if args.error else None
    events, _ = load(error, args.skill)
    if error:
        hits, active = ([event for event in events if event.kind == kind] for kind in ("error", "active"))
    else:
        hits, active = uses_of(wordings(events), args.ids), [event for event in events if event.kind == "said"]
    if args.split:
        for name, side in (("before", operator.lt), ("on", operator.eq), ("after", operator.gt)):
            had, of = (sessions(event for event in some if side(day(event), args.split)) for some in (hits, active))
            if name != "on" or had | of:
                print(f"{name} {args.split}: {len(had)} of {len(had | of)} sessions")
        return
    loaded, loads, had, without, hits, copied = {}, defaultdict(list), defaultdict(set), set(), set(hits), set()
    for event in events:
        if event.kind == "load":
            loaded[event.session] = event.value
            if event.uid not in copied:  # a fork counts only when it had the error itself
                loads[event.value].append(event)
            copied.add(event.uid)
        elif event in hits and event.session in loaded:
            had[loaded[event.session]].add(event.session)
        elif event in hits:
            without.add(event.session)
    for version, uses in loads.items():
        print(f"{args.skill} {version}, loaded {period(uses)}: {len(had[version])} of {len(had[version] | sessions(uses))} sessions")
    print(f"{len(without)} sessions had it without {args.skill} loaded")


def main():
    sys.stdout.reconfigure(errors="replace")
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    commands = parser.add_subparsers(dest="command", required=True)
    for name in ("read", "search"):
        commands.add_parser(name).add_argument("--page", type=int, default=1)
    searched = commands.choices["search"]
    searched.add_argument("patterns", nargs="+", metavar="REGEX")
    searched.add_argument("--not", dest="without", metavar="REGEX")
    searched.add_argument("--ids", action="store_true")
    commands.add_parser("count").add_argument("groups", nargs="+", metavar="IDS[@DATE]")
    commands.add_parser("answer").add_argument("pairs", nargs="+", metavar="WHAT ANSWER")
    compared = commands.add_parser("compare")
    what = compared.add_mutually_exclusive_group(required=True)
    what.add_argument("ids", nargs="?", metavar="IDS")
    what.add_argument("--error", metavar="REGEX")
    by = compared.add_mutually_exclusive_group(required=True)
    by.add_argument("--split", metavar="DATE", type=date)
    by.add_argument("--skill", metavar="NAME")
    args = parser.parse_args()
    {"read": read, "search": search, "count": count, "answer": answer, "compare": compare}[args.command](args)


if __name__ == "__main__":
    main()
