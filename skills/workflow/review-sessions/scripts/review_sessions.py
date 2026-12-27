#!/usr/bin/env python3
"""Read and count what a person did, and what stopped the agent, in this machine's Claude Code and Codex sessions.

    review_sessions.py read                     the saved answers, then every wording of the last 14 days
    review_sessions.py search REGEX... [--not REGEX] [--ids]
                                                the wordings of the last 90 days that match any of these, or
                                                only their ids, ready for count
    review_sessions.py stops                    what stopped the agent in the last 14 days, in two sessions or more
    review_sessions.py examples IDS             the latest three sessions one of these stops was in: the call and its result
    review_sessions.py count IDS[@DATE]...      each group's sessions, period, and projects, after DATE if given
    review_sessions.py answer WHAT ANSWER...    save what the person decided, one line each
    review_sessions.py compare (IDS | --error REGEX) (--split DATE | --skill NAME)
                                                sessions with it before and after a day, or by the version of
                                                a skill each session loaded

`read`, `search`, and `stops` say when more pages follow; `--page N` prints one.

A wording is one thing the person typed, one command they called, or the name of one key they entered.
Wordings that differ only in spacing, punctuation, or case share an id. A stop is one error message of a
tool, without the paths, quoted values, and numbers that change from one session to the next, or one
command the shell refused, also when the call around it reads as a success. Counts are of sessions, never
of times. Keys, tokens, e-mail addresses, and phone numbers are masked before anything is printed or saved.

Logs come from ~/.claude/projects and ~/.codex/sessions. When ~/.review-sessions/logs.txt exists, each line
of it names one more folder like ~/.claude/projects, and may hold * and ~.
Only `answer` writes, and only to ~/.review-sessions/answers.md. Standard library only.
"""
import argparse
import datetime as dt
import glob
import json
import logging
logging.getLogger().addHandler(logging.NullHandler())  # a pyenv build without blake2 logs on import hashlib
import hashlib
import html
import operator
import os
import re
import sys
from collections import Counter, defaultdict, namedtuple
from functools import lru_cache, partial
from multiprocessing import Pool

HOME = os.path.expanduser("~")
ANSWERS = os.path.join(HOME, ".review-sessions", "answers.md")
MORE_LOGS = os.path.join(HOME, ".review-sessions", "logs.txt")
NOW = dt.datetime.now().astimezone()
READ_SINCE = NOW - dt.timedelta(days=14)
COUNT_SINCE = NOW - dt.timedelta(days=90)
REPEAT = 3     # sessions
EXAMPLES = 3   # sessions
PAGE = 28_000  # bytes; past 30,000 Claude Code saves a command's output to a file and shows only its start

# kind: "said" (value: the words), "stop" (value: the message), "error" (a stop that holds the words asked
# for), "load" (value: the skill's version), or "active" (a log's first and last moment). source: the log and
# the call of a stop.
Event = namedtuple("Event", "uid session time cwd kind value source", defaults=[None])

MASKS = [(re.compile(pattern, re.A), hidden) for pattern, hidden in (
    (r"(://[^/\s:@]{1,64}:)[^@\s]{1,200}@", r"\1<secret>@"),
    (r"[\w.+-]{1,64}@[\w-]+(?:\.[\w-]+)+", "<email>"),
    (r"(?i)([\w.-]{0,40}(?:key|token|secret|password|passwd|credential)[\w.-]{0,40}[\"']?\s*[=:]\s*)(?:\"[^\"]*\"|'[^']*'|[!-~]+)", r"\1<secret>"),
    (r"(?i)(--[\w-]{0,40}(?:key|token|secret|password)\s+|(?:비밀번호|비번|암호)\s*(?:는|은|:|=)\s*|(?:비밀번호|비번|암호|password|passwd)\s+(?:is\s+)?(?=[!-~]*\d))"
     r"(?:\"[ -~]+?\"|'[ -~]+?'|[!-~]{4,})", r"\1<secret>"),
    (r"(?i)\b(bearer\s+)[\w.~+/=-]{8,}", r"\1<secret>"),
    (r"\b(?:gh[pousr]_|xox[abp]-|lin_api_|[sr]k_(?:live|test)_|(?:sk-|re_)(?=[\w-]*[\dA-Z]))[\w-]{8,}|\bA[KS]IA[0-9A-Z]{16}\b|[0-9a-f]{32,}", "<secret>"),
    (r"(?<![\w-])(?=[\w-]*\d)(?=[\w-]*[a-z])(?=[\w-]*[A-Z])[\w-]{20,}", "<secret>"),
    (r"\+(?=(?:[ ().-]{0,2}\d){9})[\d ().-]*\d|(?<!\d)(?:0|82)1[016789][ -]?\d{3,4}[ -]?\d{4}(?!\d)", "<phone>"),
    (r"(?<![\d-])\(?\d{2,4}(?:\) ?|[ .-])\d{3,4}[ .-]\d{4}(?![\d-])", "<phone>"),
)]
KEY_NAME = re.compile(r"\b([A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+)\W{0,3}<secret>")
HOST_BLOCK = re.compile(r"<([a-z][a-z0-9]*(?:[-_][a-z0-9]+)+)\b[^>]*>.*?</\1\b[^>]*>", re.S)
CODEX_HOST = ("# AGENTS.md instructions", "<INSTRUCTIONS>", "<permissions", "<skill>")
LOADED = re.compile(r"Base directory for this skill: [^\n]*/([\w:-]+)\s*\n(.*?)(?:\n+ARGUMENTS: .*)?$", re.S)
SCRATCH = re.compile(r"/projects/-(?:private|var|tmp)-")
# The folders the Claude app and its runner give a session without a project.
NO_PROJECT = re.compile(r"/(?:private|var|tmp)/|.*/scratch-workspaces/|.*/_sessions/[^/]+/?$")
NOT_TYPED = ("isMeta", "isSidechain", "isCompactSummary", "textNotTyped", "hostSaysNotTyped", "mayNotBeTyped")
# A project thread hands over the person's message inside a frame that the app wrote. The app escapes the
# message, so nothing in it can pass for a frame.
FRAME = re.compile(r'<wake reason="(?!decision-chosen")[^"]*"')
FRAMED = re.compile(r'<message (?=[^>]*trigger="true")(?=[^>]*from="human")(?=[^>]*trust="principal")[^>]*>(.*?)</message>', re.S)
SHELL_LINE = re.compile(r"^(?:\(eval\):\d+: |zsh:(?:\d+:)? |(?:/bin/)?(?:ba)?sh: (?:line \d+: )?)(.+)$", re.M)
REFUSED = re.compile(r"The user doesn't want to (?:proceed|take this action)|Denied by user|a chat message closed these questions|: interrupt\b")
NO_MESSAGE = re.compile(r"(?:Exit code:? \d+|Process exited with code \d+|Wall time: .*|Chunk ID: .*|Original token count: \d+|Script completed|(?:Final )?[Oo]utput:)$")
MESSAGE = re.compile(r"error|not found|no matches|no such|denied|cannot|can't|could not|unable|failed|fatal|invalid|unknown|refused|not allowed|not permitted|must ", re.I)
DRESSING = re.compile(r"\x1b\[[0-9;]*m|</?tool_use_error>")
VARIES = [(re.compile(pattern), name) for pattern, name in (
    (r"(?!([\"'`])[A-Za-z][\w-]*\1)(?:\"[^\"]+\"|'[^']+'|`[^`]+`)", "'…'"),
    (r"(?<![\w<])[\w.~@*-]*/[\w.@/*\[\]()+-]+", "<path>"), (r"\b(?=\w*\d)[0-9a-f]{7,}\b", "<id>"), (r"\d+", "N"))]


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


def framed(text):
    """The person's own messages in the frame of a project thread."""
    return [html.unescape(message) for message in FRAMED.findall(text)] if FRAME.search(text) else []


def stop_name(text):
    """The line of a result that says what went wrong, without what changes from one session to the next."""
    lines = [line.strip() for line in DRESSING.sub("", text).split("\n")]
    command = any(map(NO_MESSAGE.match, lines[:1]))
    lines = [line for line in lines if line and not NO_MESSAGE.match(line)]
    # A command that only ended with an exit code, such as a search without a match, says nothing went wrong.
    line = next((line for line in lines if MESSAGE.search(line)), "" if command or not lines else lines[0])
    line = mask(line[:1000])
    for pattern, name in VARIES:
        line = pattern.sub(name, line)
    return line[:120]


def shell_name(line):
    """What the shell refused. It names a whole unsplit variable as the command, so words after it are kept apart."""
    missing = re.match(r"command not found: *(\S+)(.*)", line) or re.match(r"(\S+): command not found()$", line)
    if missing:
        return f"command not found: {mask(missing.group(1))}" + " …" * bool(missing.group(2).strip())
    return "no matches found" if line.startswith("no matches found") else stop_name(line)


def stops_in(text, is_error):
    """The names of what stopped one call, none when the person refused it."""
    if is_error and REFUSED.search(text):
        return []
    return list(dict.fromkeys(filter(None, map(shell_name, SHELL_LINE.findall(text)) if SHELL_LINE.search(text) else [stop_name(text)] if is_error else [])))


def codex_results(payload):
    """The text of each command in a Codex result, and whether it failed."""
    output = payload.get("output")
    text = text_of(output) if isinstance(output, (str, list)) else json.dumps(output, ensure_ascii=False)
    results = []
    for line in dict.fromkeys([text, *text.split("\n")]):  # one JSON object, or one on a line for each command
        try:
            result = json.loads(line) if line.startswith("{") else None
        except ValueError:
            continue
        if isinstance(result, dict) and isinstance(result.get("output"), str):
            code = result.get("exit_code", (result.get("metadata") or {}).get("exit_code"))
            results.append((f"Exit code {code or 0}\n{result['output']}", bool(code)))
    if results:
        return results
    header = re.split(r"^(?:Final )?[Oo]utput:", text, maxsplit=1, flags=re.M)[0]
    return [(text, bool(re.search(r"^(?:Exit code: |Process exited with code )[1-9]", "\n".join(header.split("\n")[:8]), re.M)))]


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


def claude_events(data, path, stops, error, skill):
    def event(record, kind, value="", source=None):
        return Event(record.get("uuid"), record.get("sessionId"), moment(record.get("timestamp")), record.get("cwd") or "", kind, value, source)

    for record in records_with(data, b'"kind":"human"', b'"answers":{'):
        origin = record.get("origin")
        human = isinstance(origin, dict) and origin.get("kind") == "human"
        if record.get("type") != "user":
            continue
        if any(record.get(flag) for flag in NOT_TYPED):
            texts = framed(text_of(content_of(record))) if human else []
        else:
            texts = [text_of(content_of(record))] if human else own_answers(record)
        for text in texts:
            for words in typed(text):
                yield event(record, "said", words)
    for record, name in entered_keys(data):
        yield event(record, "said", f"[key] {name}")
    if stops:
        for record in records_with(data, b'"is_error":true', b"(eval):", b"zsh:", b"sh: "):
            for block in blocks(record):
                if block.get("type") != "tool_result":
                    continue
                text, is_error = text_of(block.get("content")), bool(block.get("is_error"))
                for name in stops_in(text, is_error):
                    yield event(record, "stop", name, (path, block.get("tool_use_id")))
                if error and error.search(text if is_error else "\n".join(SHELL_LINE.findall(text))):
                    yield event(record, "error")
        for record in ends(data):
            yield event(record, "active")
    if skill:
        for record in records_with(data, b"Base directory for this skill: "):
            loaded = LOADED.match(text_of(content_of(record))) if record.get("isMeta") else None
            if loaded and loaded.group(1) == skill:
                yield event(record, "load", hashlib.sha256(loaded.group(2).strip().encode("utf-8", "replace")).hexdigest()[:8])


def codex_events(data, path, stops, error):
    meta = next(records_with(data, b'"session_meta"'), {}).get("payload") or {}

    def event(record, kind, value="", source=None):
        return Event(None, meta.get("id"), moment(record.get("timestamp")), meta.get("cwd") or "", kind, value, source)

    if meta.get("originator") != "codex_exec" and meta.get("source") != "exec" and meta.get("thread_source") != "subagent":
        for record in records_with(data, b'"role":"user"'):
            payload = record.get("payload") or {}
            text = text_of(payload.get("content")) if record.get("type") == "response_item" and payload.get("role") == "user" else ""
            for words in typed(text) if not text.startswith(CODEX_HOST) else ():
                yield event(record, "said", words)
    if stops and not re.match(r"/(?:private|var|tmp)/", str(meta.get("cwd"))):
        for record in ends(data):
            yield event(record, "active")
        for record in records_with(data, b'_call_output"'):
            payload = record.get("payload") or {}
            for text, is_error in codex_results(payload):
                for name in stops_in(text, is_error):
                    yield event(record, "stop", name, (path, payload.get("call_id")))
                if error and error.search(text if is_error else "\n".join(SHELL_LINE.findall(text))):
                    yield event(record, "error")


def events_in(path, stops=False, error=None, skill=None):
    try:
        with open(path, "rb") as log:
            data = log.read()
    except OSError:
        return []
    if SCRATCH.search(path):  # evaluations run in temporary folders, and what an agent meets there is not its daily work
        stops, skill = False, None
    found = codex_events(data, path, stops, error) if "/.codex/sessions/" in path else claude_events(data, path, stops, error, skill)
    return [event for event in found if event.time and event.time >= COUNT_SINCE]


def log_folders():
    try:
        with open(MORE_LOGS, encoding="utf-8") as more:
            named = [line.strip() for line in more if line.strip() and not line.startswith("#")]
    except FileNotFoundError:
        named = []
    return [os.path.join(HOME, ".claude/projects"), *map(os.path.expanduser, named)]


def load(stops=False, error=None, skill=None):
    """Every event of the last 90 days in order of time, and how many logs were read.

    A forked session starts with copies of the records it forked from, so a record that sits in several
    logs belongs to one session: the one whose id sorts first. Only skill loads
    stay in every log, for `compare` to know a fork's version.
    """
    patterns = [os.path.join(folder, "*/*.jsonl") for folder in log_folders()] + [os.path.join(HOME, ".codex/sessions/*/*/*/*.jsonl")]
    paths = [path for path in sorted({path for pattern in patterns for path in glob.glob(pattern)}) if os.path.getmtime(path) >= COUNT_SINCE.timestamp()]
    read_log, workers = partial(events_in, stops=stops, error=error, skill=skill), min(os.cpu_count() or 1, len(paths) // 20)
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


def wordings(events, kinds=("said",)):
    """The events of these kinds by id. The id of a stop never equals that of a wording with the same text."""
    found = defaultdict(list)
    for event in events:
        if event.kind in kinds:
            found[wording_id(event.value if event.kind == "said" else f"[stop] {event.value}")].append(event)
    return found


def uses_of(said, ids):
    keys = [key for key in ids.split(",") if key]
    unknown = [key for key in keys if key not in said]
    if unknown:
        sys.exit(f"Nothing has the id {', '.join(unknown)}.")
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
def repository_of(folder):
    """owner/name of the remote a clone came from, so that two clones on this machine are one project."""
    try:
        with open(os.path.join(folder, ".git/config"), encoding="utf-8", errors="replace") as config:
            remote = re.search(r'\[remote "origin"\][^\[]*?\burl\s*=\s*\S*?([^/:\s]+/[^/\s]+?)(?:\.git)?/?\s*(?:\n|$)', config.read())
    except OSError:
        return None
    return remote.group(1).lower() if remote else None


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
    gone = re.search(r"/(?:\.codex/worktrees|_sessions)/[^/]+/([^/]+)", folder)  # deleted after the session; only the name is left
    return gone.group(1) if gone else folder


def in_project(event):
    return not NO_PROJECT.match(short(event.cwd))


def projects(events):
    """Sessions per project, the project with the most first."""
    found = Counter(project for _, project in {(event.session, project_of(event.cwd)) for event in events if in_project(event)})
    for project in sorted(found, key=lambda project: (len(project), project)):  # the shortest path stands for its clones
        same = [other for other in found if other != project and len(other) >= len(project)
                and repository_of(project) and repository_of(other) == repository_of(project)] if project in found else []
        for other in same:
            found[project] += found.pop(other)
    for name in [project for project in found if "/" not in project]:
        for path in [project for project in found if project.endswith("/" + name) or (repository_of(project) or "").replace("/", "-") == name][:1]:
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


def listing(said, keys, cut, order=True):
    """One line per wording, the most repeated first unless the keys come in order."""
    def line(key):
        recent = [event for event in said[key] if event.time >= READ_SINCE]
        return f"{key} {len(sessions(recent))}/{len(sessions(said[key]))} {cut(said[key][-1].value)}"
    return [line(key) for key in (sorted(keys, key=lambda key: (-len(sessions(said[key])), said[key][0].time)) if order else keys)]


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


def stops(args):
    found = wordings(load(stops=True)[0], ("stop",))
    recent = [key for key, uses in found.items() if uses[-1].time >= READ_SINCE and len(sessions(uses)) > 1]
    recent.sort(key=lambda key: -len(sessions(event for event in found[key] if event.time >= READ_SINCE)))
    if not recent:
        print("Nothing stopped the agent in more than one session.")
        return
    show([f"What stopped the agent in the last 14 days, in two sessions or more of the last 90, {len(recent)} messages. "
          "Each line: id, sessions in the last 14 days/in 90 days, message.", *listing(found, recent, str, order=False)], args.page)


def call_and_result(path, call):
    """The call and the result of one stop, read again from its log."""
    with open(path, "rb") as log:
        data = log.read()
    asked, result = "", ""
    for record in records_with(data, str(call).encode()):
        payload = record.get("payload") or {}
        if payload.get("call_id") == call:
            if "output" in payload:
                result = "\n".join(text for text, _ in codex_results(payload))
            else:
                asked = f"{payload.get('name')} {payload.get('arguments') or payload.get('input') or payload.get('action') or ''}"
        for block in blocks(record):
            if block.get("type") == "tool_use" and block.get("id") == call:
                given = block.get("input") or {}
                asked = f"{block.get('name')} {given.get('command') or json.dumps(given, ensure_ascii=False)}"
            elif block.get("tool_use_id") == call:
                result = text_of(block.get("content"))
    return asked, result


def examples(args):
    uses = uses_of(wordings(load(stops=True)[0], ("stop",)), args.ids)
    latest = {}
    for event in sorted(uses, key=lambda event: event.time, reverse=True):
        latest.setdefault(event.session, event)
    for event in list(latest.values())[:EXAMPLES]:
        asked, result = call_and_result(*event.source)
        lines = [mask(line) for line in result.split("\n")]  # before the cut, which could leave part of a key
        at = next((n for n, line in enumerate(result.split("\n")) if event.value in stops_in(line, True)), 0)
        before, after = "\n".join(lines[:at])[-300:], "\n".join(lines[at:])[:900]
        print(f"{day(event)} {short(event.cwd)}\nlog: {short(event.source[0])}\ncall: {mask(asked)[:1500]}\nresult: {before}\n{after}\n")


def count(args):
    said = wordings(load(stops=True)[0], ("said", "stop"))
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
    events, _ = load(True, error, args.skill)
    hits = [event for event in events if event.kind == "error"] if error else uses_of(wordings(events, ("said", "stop")), args.ids)
    words = any(event.kind == "said" for event in hits)
    active = [event for event in events if event.kind == ("said" if words else "active")]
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
    for name in ("read", "search", "stops"):
        commands.add_parser(name).add_argument("--page", type=int, default=1)
    searched = commands.choices["search"]
    searched.add_argument("patterns", nargs="+", metavar="REGEX")
    searched.add_argument("--not", dest="without", metavar="REGEX")
    searched.add_argument("--ids", action="store_true")
    commands.add_parser("examples").add_argument("ids", metavar="IDS")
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
    {"read": read, "search": search, "stops": stops, "examples": examples, "count": count, "answer": answer, "compare": compare}[args.command](args)


if __name__ == "__main__":
    main()
