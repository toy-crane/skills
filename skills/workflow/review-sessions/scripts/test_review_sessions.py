"""What the script reads, counts, and writes, seen through its command line.

Every log is invented and lives in a throwaway home folder.
"""
import datetime as dt
import json
import os
import re
import subprocess
import sys
import tempfile
import unittest
import uuid
from pathlib import Path

SCRIPT = Path(__file__).with_name("review_sessions.py")
SEOUL = dt.timezone(dt.timedelta(hours=9))
NOW = dt.datetime.now(SEOUL).replace(hour=12, minute=0) - dt.timedelta(days=1)


def day(ago):
    return (NOW - dt.timedelta(days=ago)).date().isoformat()


def typed(text, **extra):
    return {"type": "user", "origin": {"kind": "human"}, "message": {"role": "user", "content": text}, **extra}


def tool_call(name, tool_input, result, error=False, details=None):
    call = "toolu_" + uuid.uuid4().hex
    block = {"type": "tool_result", "tool_use_id": call, "content": result, **({"is_error": True} if error else {})}
    return [
        {"type": "assistant", "message": {"role": "assistant", "content": [{"type": "tool_use", "id": call, "name": name, "input": tool_input}]}},
        {"type": "user", "message": {"role": "user", "content": [block]}, "toolUseResult": details or {}},
    ]


def failed(command, result):
    return tool_call("Bash", {"command": command}, result, error=True)


def wake(*messages, reason="mention"):
    """What the Claude app hands a project thread: the person's message inside a frame the app wrote."""
    inner = "".join(f'<message trigger="true" from="{who}" trust="{trust}" author="Dana" id="cmsg_1">{text}</message>' for who, trust, text in messages)
    return typed(f'<wake reason="{reason}" current-time="2026-12-23T01:00:00Z">\n<project id="chan_1" type="project"><thread ts="cmsg_0">{inner}</thread></project>\n'
                 "<system-note>The user last wrote 0m ago.</system-note>\n</wake>", textNotTyped=True, mayNotBeTyped=True)


def skill_body(name, body):
    return {"type": "user", "isMeta": True, "message": {"role": "user", "content": [
        {"type": "text", "text": f"Base directory for this skill: /opt/skills/{name}\n\n{body}"}]}}


class ReviewSessions(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        self.home = Path(folder.name).resolve()

    def run_script(self, *args):
        done = subprocess.run([sys.executable, "-I", str(SCRIPT), *args], capture_output=True, text=True,
                              env={"HOME": str(self.home), "TZ": "Asia/Seoul", "PATH": os.environ["PATH"]})
        self.assertEqual(done.returncode, 0, done.stderr)
        return done.stdout

    def write(self, path, text):
        path = self.home / path
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(text, encoding="utf-8")

    def claude(self, ago, *records, cwd="/Users/dana/code/shop", session=None, projects=".claude/projects"):
        """One Claude Code log. A plain string is something the person typed."""
        session = session or str(uuid.uuid4())
        lines = []
        for n, record in enumerate(records):
            record = typed(record) if isinstance(record, str) else record
            when = NOW - dt.timedelta(days=ago) + dt.timedelta(minutes=n)
            lines.append({"uuid": str(uuid.uuid4()), "sessionId": session, "cwd": cwd,
                          "timestamp": when.astimezone(dt.timezone.utc).isoformat().replace("+00:00", "Z"), **record})
        text = "".join(json.dumps(line, ensure_ascii=False, separators=(",", ":")) + "\n" for line in lines)
        self.write(f"{projects}/{re.sub('[^a-zA-Z0-9]', '-', cwd)}/{session}.jsonl", text)
        return text

    def codex(self, ago, *texts, outputs=(), **meta):
        when = (NOW - dt.timedelta(days=ago)).astimezone(dt.timezone.utc)
        session = str(uuid.uuid4())
        head = {"id": session, "cwd": "/Users/dana/code/shop", "originator": "codex-tui", "source": "cli", "thread_source": "user", **meta}
        lines = [{"timestamp": when.isoformat(), "type": "session_meta", "payload": head}] + [
            {"timestamp": when.isoformat(), "type": "response_item", "payload": {
                "type": "message", "role": "user", "content": [{"type": "input_text", "text": text}]}} for text in texts] + [
            {"timestamp": (NOW - dt.timedelta(days=later)).astimezone(dt.timezone.utc).isoformat(), "type": "response_item",
             "payload": {"type": "function_call_output", "output": output}} for later, output in outputs]
        self.write(f".codex/sessions/{when:%Y/%m/%d}/rollout-{session}.jsonl",
                   "".join(json.dumps(line, ensure_ascii=False, separators=(",", ":")) + "\n" for line in lines))

    def wordings(self, *args):
        """{words: (id, sessions in 14 days, sessions in 90 days)} from `read` or `search`."""
        found = re.findall(r"^([0-9a-f]{8}) (\d+)/(\d+) (.*)$", self.run_script(*args), re.M)
        return {words: (key, int(recent), int(total)) for key, recent, total, words in found}

    def ids(self, pattern):
        return ",".join(key for key, _, _ in self.wordings("search", pattern).values())

    def answers(self):
        saved = self.home / ".review-sessions/answers.md"
        return saved.read_text(encoding="utf-8") if saved.exists() else ""

    # ------------------------------------------------ what counts as the person's own doing

    def test_reads_what_the_person_typed_called_and_entered(self):
        self.claude(
            2, "사과를 세어줘",
            typed("<command-message>ship</command-message>\n<command-name>/ship</command-name>\n<command-args>초안으로</command-args>"),
            typed("<bash-input>make all</bash-input><bash-stdout>built</bash-stdout><bash-stderr></bash-stderr>"),
            *tool_call("mcp__secret-env__request_secret", {"name": "STRIPE_KEY", "file": ".env"},
                       "The user saved STRIPE_KEY to .env. Its value is hidden from you; use it by name."),
            *tool_call("AskUserQuestion", {}, "answered", details={
                "questions": [{"question": "무슨 색?", "options": [{"label": "빨강"}, {"label": "노랑"}]}],
                "answers": {"무슨 색?": "둘 다 말고 파랑"}}),
        )
        self.codex(2, "<environment_context>\n<cwd>/x</cwd>\n</environment_context>", "배를 세어줘")
        self.assertEqual(set(self.wordings("read")),
                         {"사과를 세어줘", "/ship", "초안으로", "!make all", "[key] STRIPE_KEY", "둘 다 말고 파랑", "배를 세어줘"})

    def test_leaves_out_what_no_person_typed(self):
        task = '<scheduled-task name="daily" file="/x">\nThis is an automated run.\n\n이슈를 요약해줘\n</scheduled-task>'
        self.claude(
            2, "감을 세어줘",
            typed(task),
            typed(task, origin={"kind": "task-notification", "subkind": "scheduled-trigger"}, hostSaysNotTyped=True),
            typed("다른 에이전트의 말", origin={"kind": "peer"}, isMeta=True),
            typed("앱이 넣은 첫 말", origin=None, hostSaysNotTyped=True),
            typed("<wake>깨우기</wake> 이어서", textNotTyped=True, hostSaysNotTyped=True, mayNotBeTyped=True),
            typed("곁가지 말", isSidechain=True),
            typed('이 글을 고쳐줘\n\n<pasted_content id="1">\n붙여 넣은 말\n</pasted_content id="1">'),
            typed([{"type": "text", "text": "<system-reminder>\n알림\n</system-reminder>"}, {"type": "text", "text": "귤을 세어줘 [Image #1]"}]),
            typed("요약: 사람이 한 말", origin=None, isCompactSummary=True),
            skill_body("ship", "스킬 본문"),
            {"type": "last-prompt", "lastPrompt": "감을 세어줘"},
            *tool_call("mcp__secret-env__request_secret", {"name": "OTHER_KEY"}, "The user cancelled entering OTHER_KEY."),
            *tool_call("Read", {}, "The user saved FAKE_KEY to .env."),
            *[record for answer in ("빨강, 진하게, 노랑", ["빨강, 진하게", "노랑"], "[User did not answer this question — they sent a message instead.]")
              for record in tool_call("AskUserQuestion", {}, "answered", details={
                  "questions": [{"question": "색?", "options": [{"label": "빨강, 진하게"}, {"label": "노랑"}]}], "answers": {"색?": answer}})],
        )
        self.claude(2, {**typed("claude -p 로 넣은 말"), "origin": None, "promptSource": "sdk"})
        self.codex(2, "코덱스 리뷰", originator="codex_exec", source="exec")
        self.codex(2, "하위 에이전트 말", thread_source="subagent")
        self.codex(2, "<skill>\n<name>ship</name>\n<path>/opt/skills/ship/SKILL.md</path>\n코덱스 스킬 본문\n</skill>")
        self.assertEqual(set(self.wordings("read")), {"감을 세어줘", "이 글을 고쳐줘", "귤을 세어줘"})

    def test_reads_the_persons_words_out_of_the_frame_of_a_project_thread(self):
        self.claude(
            2, wake(("human", "principal", "살구를 세어줘 &#34;두 번&#34; &lt;b&gt;")),
            wake(("human", "peer", "다른 스레드에 한 말")), wake(("agent", "relay", "다른 에이전트의 보고")),
            wake(("human", "principal", 'Chose "고치기" on the decision card'), reason="decision-chosen"))
        self.assertEqual(set(self.wordings("read")), {'살구를 세어줘 "두 번" <b>'})

    def test_reads_the_other_log_folders_the_person_named(self):
        elsewhere = "runners/one/_sessions/a.claude-config/projects"
        self.claude(2, "매실을 세어줘", projects=elsewhere)
        self.claude(3, "매실을 세어줘")
        self.assertEqual(self.wordings("read")["매실을 세어줘"][1:], (1, 1))
        self.write(".review-sessions/logs.txt", "# runners\n\n~/runners/*/_sessions/*.claude-config/projects\n")
        self.assertEqual(self.wordings("read")["매실을 세어줘"][1:], (2, 2))

    # ------------------------------------------------ reading and searching

    def test_reads_two_weeks_and_searches_ninety_days(self):
        self.claude(3, "화면 보여줘!")
        self.claude(20, "화면보여줘")
        self.claude(40, "바뀐 화면을 띄워 봐")
        self.claude(100, "화면을 열어줘")
        self.assertEqual({w: n for w, (_, *n) in self.wordings("read").items()}, {"화면 보여줘!": [1, 2]})
        self.assertEqual({w: n for w, (_, *n) in self.wordings("search", "화 면").items()},
                         {"화면 보여줘!": [1, 2], "바뀐 화면을 띄워 봐": [0, 1]})
        self.assertEqual(set(self.wordings("search", "띄워", "보여")), {"화면 보여줘!", "바뀐 화면을 띄워 봐"})

    def test_pages_whatever_is_longer_than_a_command_may_print(self):
        self.claude(1, *[f"{n}번째 부탁입니다. " + "길게 적습니다. " * 60 for n in range(150)])
        self.write(".review-sessions/answers.md", "".join(f"2026-01-01 | {n}번째 답 | 고치기\n" for n in range(900)))
        for command, lines in ((["read"], r"\| (\d+)번째 답"), (["read"], r"^[0-9a-f]{8} \d+/\d+ (\d+)번째"), (["search", "부탁"], r"^[0-9a-f]{8} \d+/\d+ (\d+)번째")):
            pages = [self.run_script(*command)]
            while f"--page {len(pages) + 1}" in pages[-1]:
                pages.append(self.run_script(*command, "--page", str(len(pages) + 1)))
            self.assertGreater(len(pages), 1)
            self.assertEqual([len(page.encode()) for page in pages if len(page.encode()) > 30_000], [])  # bytes, not characters
            seen = [int(n) for n in re.findall(lines, "".join(pages), re.M)]
            self.assertEqual(sorted(seen), list(range(len(seen))))
            self.assertIn(len(seen), (150, 900))

    def test_gives_the_ids_of_every_match_for_a_group_too_large_to_pick_by_hand(self):
        for ago in (1, 2, 3):
            self.claude(ago, *[f"{n}번째 수박을 세어줘" for n in range(ago * 400, ago * 400 + 400)], "수박 말고 다른 것")
        self.claude(4, "수박 말고 다른 것")
        ids = self.run_script("search", "수박", "--not", "말고", "--ids").strip()
        self.assertEqual(len(ids.split(",")), 1200)
        self.assertIn("1. 3 sessions", self.run_script("count", ids))

    def test_says_so_when_no_typed_words_are_recognized(self):
        self.write(".claude/projects/-x/a.jsonl", '{"type":"person","words":"새 형식"}\nnot json "kind":"human"\n')
        self.assertIn("no typed words", self.run_script("read"))

    # ------------------------------------------------ counting

    def test_counts_sessions_and_projects_across_wordings(self):
        shop = self.home / "code/shop"
        (shop / ".git").mkdir(parents=True)
        (shop / "apps/web").mkdir(parents=True)
        self.claude(3, "포도를 세어줘", "포도 다시 세어줘", "포도를 세어줘", cwd=str(shop))
        self.claude(9, "포도 개수 알려줘", cwd=str(shop / "apps/web"))
        self.claude(30, "포도를 세어줘", cwd=str(shop / ".claude/worktrees/fix-1"))
        self.claude(50, "포도 몇 개야", cwd=str(self.home / "code/farm"))
        counted = self.run_script("count", self.ids("포도"))
        self.assertRegex(counted, rf"^1\. 4 sessions, {day(50)} to {day(3)}, 2 projects")
        self.assertIn('most often "포도를 세어줘"', counted)

    def test_counts_a_session_without_a_project_folder_under_no_project(self):
        for cwd in ("/Users/dana/code/shop", "/private/tmp/try", "/Users/dana/Library/Application Support/Claude/scratch-workspaces/1/2/scratch-a",
                    "/Users/dana/Library/Application Support/Claude/scratch-workspaces/1/2/scratch-b"):
            self.claude(3, "모과를 세어줘", cwd=cwd)
        counted = self.run_script("count", self.ids("모과"))
        self.assertIn("1. 4 sessions", counted)
        self.assertIn("1 project (/Users/dana/code/shop 1)", counted)
        self.assertIn("3 outside any project", counted)

    def test_counts_a_worktree_with_a_relative_pointer_as_its_project(self):
        shop, tree = self.home / "code/shop", self.home / "code/shop-fix"
        (shop / ".git").mkdir(parents=True)
        self.write("code/shop-fix/.git", "gitdir: ../shop/.git/worktrees/shop-fix\n")
        for cwd in (shop, tree, tree):
            self.claude(3, "호두를 세어줘", cwd=str(cwd))
        self.assertIn("1 project (~/code/shop 3)", self.run_script("count", self.ids("호두")))

    def test_counts_a_forked_session_once(self):
        first = self.claude(3, "참외를 세어줘", session="aaaa")
        self.write(".claude/projects/-Users-dana-code-shop/bbbb.jsonl", first.replace('"aaaa"', '"bbbb"'))
        self.claude(4, "참외를 세어줘")
        self.assertIn("1. 2 sessions", self.run_script("count", self.ids("참외")))

    def test_says_when_a_group_is_no_repeat(self):
        for ago in (1, 2):
            self.claude(ago, "살구를 세어줘")
        for ago in (1, 2, 3):
            self.claude(ago, "자두를 세어줘")
        counted = self.run_script("count", self.ids("살구"), self.ids("자두"))
        self.assertRegex(counted, r"(?m)^1\. 2 sessions.*fewer than 3")
        self.assertRegex(counted, r"(?m)^2\. 3 sessions(?!.*fewer than 3)")

    def test_counts_only_the_days_after_an_answer(self):
        for ago in (2, 5, 8, 20, 21):
            self.claude(ago, "멜론을 세어줘")
        counted = self.run_script("count", f"{self.ids('멜론')}@{day(20)}")
        self.assertRegex(counted, rf"^1\. 3 sessions after {day(20)}, {day(8)} to {day(2)}")

    def test_names_the_instruction_files_where_a_rule_may_already_be(self):
        shop, farm = self.home / "code/shop", self.home / "code/farm"
        for project in (shop, farm):
            (project / ".git").mkdir(parents=True)
        self.write(".claude/CLAUDE.md", "- 규칙\n")
        self.write("code/shop/AGENTS.md", "- 규칙\n")
        self.write("code/shop/.claude/rules/style.md", "- 규칙\n")
        self.write("code/farm/CLAUDE.md", "- 규칙\n")
        for ago in (1, 2, 3):
            self.claude(ago, "체리를 세어줘", cwd=str(shop))
        counted = self.run_script("count", self.ids("체리"))
        for path in ("~/.claude/CLAUDE.md", "~/code/shop/AGENTS.md", "~/code/shop/.claude/rules/style.md"):
            self.assertIn(path, counted)
        self.assertNotIn("farm", counted)

    def test_counts_every_clone_of_a_repository_as_one_project(self):
        for folder, url in (("code/shop", "git@github.com:Dana/shop.git"), ("runners/1/dana/shop", "https://github.com/dana/shop"),
                            ("runners/2/dana/farm", "https://x:y@github.com/dana/farm.git")):
            self.write(f"{folder}/.git/config", f'[core]\n\tbare = false\n[remote "origin"]\n\turl = {url}\n')
        for folder in ("code/shop", "runners/1/dana/shop", "runners/2/dana/farm", "runners/1/_sessions/cse_1/dana-shop", "runners/1/_sessions/cse_2"):
            self.claude(3, "앵두를 세어줘", cwd=str(self.home / folder))
        counted = self.run_script("count", self.ids("앵두"))
        self.assertIn("2 projects (~/code/shop 3, ~/runners/2/dana/farm 1) and 1 outside any project", counted)

    # ------------------------------------------------ what stopped the agent

    def stops(self):
        """{name: (id, sessions in 14 days, sessions in 90 days)}"""
        return self.wordings("stops")

    def test_groups_what_stopped_the_agent_by_message_and_counts_sessions(self):
        for ago, file, lock in ((1, "a.ts", 41), (2, "src/b.ts", 7), (30, "c.ts", 1234)):
            again = failed("make", f"Exit code 2\nbuilding\nerror: cannot open '{file}' at /Users/dana/code/shop/{file}:{lock}")
            self.claude(ago, *again, *again)
        self.claude(3, *tool_call("Bash", {}, "error: cannot open 'z.ts', says the manual"))
        (name, (_, recent, total)), = self.stops().items()
        self.assertIn("cannot open", name)
        self.assertEqual((recent, total), (2, 3))

    def test_keeps_a_plain_name_in_quotes_apart(self):
        for ago in (1, 2):
            for script in ("lint", "verify"):
                self.claude(ago, *failed("npm run x", f'Exit code 1\nnpm error Missing script: "{script}"'))
        self.assertEqual(set(self.stops()), {'npm error Missing script: "lint"', 'npm error Missing script: "verify"'})

    def test_finds_a_command_the_shell_refused_inside_a_result_that_reads_as_success(self):
        self.claude(1, *tool_call("Bash", {"command": "grep -rn x --include=*.ts . | head"}, "(eval):1: no matches found: --include=*.ts\n0"))
        self.claude(2, *failed("ls docs/*.md", "Exit code 1\n(eval):3: no matches found: docs/*.md"))
        self.claude(1, *tool_call("Bash", {}, "zsh:1: command not found: rig --session one-1 open"))
        self.claude(2, *tool_call("Bash", {}, "(eval):2: command not found: rig --session two-2 close"))
        self.claude(1, *tool_call("Bash", {}, "bash: line 1: rig: command not found"))
        self.claude(2, *tool_call("Bash", {}, "zsh: command not found: rig"))
        self.claude(3, *tool_call("Read", {}, "12\tzsh: command not found: rig"))
        self.assertEqual({name: n for name, (_, *n) in self.stops().items()},
                         {"no matches found": [2, 2], "command not found: rig …": [2, 2], "command not found: rig": [2, 2]})

    def test_leaves_out_what_the_person_refused_what_happened_once_and_what_evaluations_met(self):
        for ago in (1, 2, 3):
            self.claude(ago, *failed("rm x", "The user doesn't want to proceed with this tool use. The tool use was rejected"),
                        *failed("grep x", "Exit code 1"), *failed("make", "Exit code 1\n<tool_use_error></tool_use_error>"))
            self.claude(ago, *failed("make", "Exit code 1\nerror: only in evaluations"), cwd="/private/tmp/eval-1")
            self.claude(ago, *failed("cat a; grep x a", "Exit code 1\n12 files"), *failed("make", "<tool_use_error>Error calling tool (Bash): interrupt</tool_use_error>"))
        self.claude(2, *failed("make", "Exit code 1\nerror: just once"), *failed("make", "Exit code 1\nerror: just once"))
        for ago in (20, 30, 40):
            self.claude(ago, *failed("make", "Exit code 1\nerror: long gone"))
        self.assertEqual(self.stops(), {})
        self.assertIn("Nothing", self.run_script("stops"))
        self.claude(1, *failed("", "this page is a draft, so nothing here opens it"))
        self.claude(2, *failed("", "this page is a draft, so nothing here opens it"))
        self.assertEqual(set(self.stops()), {"this page is a draft, so nothing here opens it"})

    def test_counts_and_compares_what_stopped_the_agent_by_id(self):
        for ago in (1, 2, 8, 30):
            self.claude(ago, *failed("make", "Exit code 1\nerror: the lock is held"))
        self.claude(3, *failed("make", "Exit code 1\nerror: no lock file"), *failed("make", "Exit code 1\nerror: the lock is held"))
        self.claude(4, *failed("make", "Exit code 1\nerror: no lock file"))
        self.claude(5, "다른 부탁")
        ids = ",".join(key for key, _, _ in self.stops().values())
        self.assertRegex(self.run_script("count", ids), rf"^1\. 6 sessions, {day(30)} to {day(1)}, 1 project .*5 in the last 14 days")
        self.assertRegex(self.run_script("count", f"{ids}@{day(4)}"), rf"^1\. 3 sessions after {day(4)}")
        compared = self.run_script("compare", ids, "--split", day(6))
        self.assertIn(f"before {day(6)}: 2 of 2 sessions", compared)
        self.assertIn(f"after {day(6)}: 4 of 5 sessions", compared)

    def test_compares_an_error_the_shell_printed_in_a_result_that_reads_as_success(self):
        self.claude(3, *tool_call("Bash", {}, "(eval):1: no matches found: *.ts\n0"))
        self.claude(3, *tool_call("Bash", {}, "ok"))
        self.assertIn(f"after {day(20)}: 1 of 2 sessions", self.run_script("compare", "--error", "no matches found", "--split", day(20)))

    def test_shows_the_latest_examples_of_a_stop_with_their_calls(self):
        for ago in (1, 2, 3, 4):
            self.claude(ago, *failed(f"make step-{ago} --token abcdef123456", f"Exit code 1\nstarting\nerror: the lock is held\nby worker {ago}"))
        (key, _, _), = self.stops().values()
        shown = self.run_script("examples", key)
        self.assertEqual(re.findall(r"make step-(\d)", shown), ["1", "2", "3"])
        self.assertIn("by worker 1", shown)
        self.assertIn(day(1), shown)
        self.assertIn(".claude/projects/-Users-dana-code-shop/", shown)
        self.assertNotIn("abcdef123456", shown)

    def test_masks_an_example_before_cutting_it(self):
        secret = "hunter2-" + "x7" * 40
        for ago in (1, 2):
            self.claude(ago, *failed("make", "Exit code 1\nstart\nDB_PASSWORD=" + secret + "y" * 240 + "\nerror: the lock is held"))
        shown = self.run_script("examples", next(iter(self.stops().values()))[0])
        self.assertIn("the lock is held", shown)
        self.assertNotIn("x7x7", shown)

    def test_reads_what_stopped_codex(self):
        for ago in (1, 2):
            self.codex(ago, outputs=[(ago, json.dumps({"output": "error: the lock is held", "metadata": {"exit_code": 1}}))])
            self.codex(ago, outputs=[(ago, "Exit code: 2\nWall time: 0.4 seconds\nOutput:\nerror: the lock is held")])
            self.codex(ago, outputs=[(ago, "Script completed\nWall time 0.1 seconds\nOutput:\n" + json.dumps(
                {"exit_code": 1, "output": "error: the lock is held\n"}) + "\n" + json.dumps({"exit_code": 0, "output": "error: printed by a page"}))])
            self.codex(ago, outputs=[(ago, "Exit code: 1\nOutput:\nerror: only in evaluations")], cwd="/private/tmp/eval-1")
            self.codex(ago, outputs=[(ago, "Exit code: 0\nWall time: 0.4 seconds\nOutput:\nerror: the lock is held")])
        self.assertEqual([n[1:] for n in self.stops().values()], [(6, 6)])

    def test_reads_a_codex_failure_after_a_header_of_several_lines(self):
        for ago in (1, 2):
            self.codex(ago, outputs=[(ago, "Chunk ID: 6e26ea\nWall time: 0.1 seconds\nProcess exited with code 1\nOriginal token count: 9\nFinal output:\nerror: the lock is held")])
            self.codex(ago, outputs=[(ago, "Chunk ID: 6e26ea\nWall time: 0.1 seconds\nProcess exited with code 0\nFinal output:\nerror: a page\nProcess exited with code 1")])
        self.assertEqual({name: n for name, (_, *n) in self.stops().items()}, {"error: the lock is held": [2, 2]})
        self.assertIn(f"after {day(20)}: 2 of 4 sessions", self.run_script("compare", "--error", "lock is held", "--split", day(20)))

    def test_finds_a_command_the_shell_refused_in_a_codex_result_that_reads_as_success(self):
        refused = json.dumps({"exit_code": 0, "output": "zsh:1: no matches found: *.ts\n0\nerror: printed by a page"})
        for ago in (1, 2):
            self.codex(ago, outputs=[(ago, refused)])
            self.codex(ago, outputs=[(ago, "Script completed\nOutput:\n" + json.dumps({"exit_code": 1, "output": "error: the lock is held"}) + "\n" + refused)])
        self.assertEqual({name: n for name, (_, *n) in self.stops().items()}, {"no matches found": [4, 4], "error: the lock is held": [2, 2]})

    # ------------------------------------------------ what must never show, and what is written

    def test_masks_keys_tokens_addresses_and_phone_numbers(self):
        hidden = ["sk-proj-7Qm2ZxV9tLr4Kc8WnB1eHd6Y", "ghp_Ab12Cd34Ef56Gh78Ij90", "hunter2pass", "dana.kim@example.com",
                  "010-1234-5678", "01012345678", "+82 10-1234-5678", "821012345678", "0123456789abcdef0123456789abcdef", "s3cr3tpw",
                  "abcdef123456", "sk_live_abcdefgh12345678", "pa55word1", "02 123 4567", "415 555 2671",
                  "ghp_AbCdEfGhIjKlMnOpQrStUvWxYz", "re_AbCdEfGh_IjKlMnOpQrStUvWx", "QwErTyUiOpAs",
                  "horse battery staple", "window seven", "02)345-6789"]
        self.claude(
            1, f"키는 {hidden[0]} 이야", f"깃허브는 {hidden[1]}", f"DB_PASSWORD={hidden[2]} 넣어줘", f"{hidden[3]}으로 메일 보내줘",
            f"{hidden[4]}로 문자", f"{hidden[5]} 저장", f"{hidden[6]} 로 전화", f"연락처 {hidden[7]}", f"해시 {hidden[8]}", f"비밀번호는 {hidden[9]} 이야",
            f"deploy --token {hidden[10]}", f"{hidden[11]} 로 결제", f"비밀번호 {hidden[12]} 로 로그인", f"{hidden[13]} 로 전화", f"call {hidden[14]}",
            f"새 토큰 {hidden[15]}", f"메일 키 {hidden[16]}", f"deploy --api-key {hidden[17]}",
            f'deploy --password "correct {hidden[18]}"', f"비밀번호는 'tulip {hidden[19]}' 이야", f"{hidden[20]} 로 전화",
            typed(f"<command-name>/login</command-name>\n<command-args>{hidden[3]}</command-args>"))
        shown = self.run_script("read") + self.run_script("search", ".")
        self.run_script("answer", f"{hidden[3]} 으로 메일 보내기", f"API_KEY={hidden[0]} 로 고치기")
        self.assertIn("으로 메일 보내기", self.answers())
        self.assertIn("[key] DB_PASSWORD", shown)
        self.assertEqual([value for value in hidden if value in shown + self.answers()], [])

    def test_keeps_ordinary_words_about_keys_and_numbers(self):
        plain = ["비밀번호 칸을 넓혀줘", "2026-12-23 회의를 옮겨줘", "token 수를 세어줘", "주문 20261223001 을 찾아줘",
                 "비밀번호 input 을 넓혀줘", "2026 12 23 회의", "sk_buff 구조를 설명해줘", "--token 옵션을 빼줘",
                 "re_render_component 이름을 바꿔줘", "sk-folding-cube 를 돌려줘",
                 '비밀번호 "2단계 인증" 화면을 고쳐줘', '비밀번호는 "다시 입력" 이라고 적어줘']
        self.claude(1, *plain)
        self.assertEqual(set(self.wordings("read")), set(plain))

    def test_saves_an_answer_as_one_dated_line_that_can_be_deleted(self):
        self.run_script("answer", "사과를 세어 줘", "그냥 두기", "배를\n세어 | 줘", "고치기")
        today = dt.datetime.now(SEOUL).date().isoformat()
        self.assertEqual(self.answers(), f"{today} | 사과를 세어 줘 | 그냥 두기\n{today} | 배를 세어 / 줘 | 고치기\n")
        self.assertIn("사과를 세어 줘 | 그냥 두기", self.run_script("read"))
        self.write(".review-sessions/answers.md", f"{today} | 배를 세어 / 줘 | 고치기")  # a line deleted by hand
        self.assertNotIn("사과", self.run_script("read"))
        self.run_script("answer", "감을 세어 줘", "고치기")
        self.assertEqual(self.answers(), f"{today} | 배를 세어 / 줘 | 고치기\n{today} | 감을 세어 줘 | 고치기\n")

    def test_writes_nothing_until_an_answer_is_saved(self):
        for ago in (1, 2, 3):
            self.claude(ago, "망고를 세어줘")
        before = {path: path.stat().st_mtime_ns for path in self.home.rglob("*")}
        key = self.ids("망고")
        for args in (["read"], ["stops"], ["count", key], ["compare", key, "--split", day(2)]):
            self.assertTrue(self.run_script(*args))
        self.assertEqual({path: path.stat().st_mtime_ns for path in self.home.rglob("*")}, before)

    # ------------------------------------------------ counting again after a fix

    def test_compares_words_before_and_after_a_fix(self):
        for ago in (40, 35, 30, 5):
            self.claude(ago, "키위를 세어줘")
        for ago in (41, 6, 7):
            self.claude(ago, "다른 부탁")
        compared = self.run_script("compare", self.ids("키위"), "--split", day(20))
        self.assertIn(f"before {day(20)}: 3 of 4 sessions", compared)
        self.assertIn(f"after {day(20)}: 1 of 3 sessions", compared)

    def test_compares_an_error_before_and_after_a_fix(self):
        locked = tool_call("Bash", {}, "Exit code 1\nerror: the lock is held", error=True)
        for ago in (30, 25, 4):
            self.claude(ago, *locked)
        self.claude(24, *tool_call("Bash", {}, "the lock is held, says the manual"))
        self.claude(3, *tool_call("Bash", {}, "ok"))
        self.claude(3, *locked, cwd="/private/tmp/eval-1")
        compared = self.run_script("compare", "--error", "lock is held", "--split", day(20))
        self.assertIn(f"before {day(20)}: 2 of 3 sessions", compared)
        self.assertIn(f"after {day(20)}: 1 of 2 sessions", compared)

    def test_compares_a_codex_error_whose_exit_code_follows_long_output(self):
        self.codex(3, outputs=[(3, json.dumps({"output": "the lock is held " + "x" * 2000, "metadata": {"exit_code": 1}}))])
        self.assertIn(f"after {day(20)}: 1 of 1 sessions", self.run_script("compare", "--error", "lock is held", "--split", day(20)))

    def test_compares_codex_sessions_that_went_on_after_the_fix(self):
        for output in ("Process exited with code 1\nthe lock is held", "Process exited with code 0\nok"):
            self.codex(30, outputs=[(4, output)])
        compared = self.run_script("compare", "--error", "lock is held", "--split", day(20))
        self.assertIn(f"before {day(20)}: 0 of 2 sessions", compared)
        self.assertIn(f"after {day(20)}: 1 of 2 sessions", compared)

    def test_compares_a_fork_by_the_version_it_was_forked_with(self):
        locked = tool_call("Bash", {}, "Exit code 1\nerror: the lock is held", error=True)
        first = self.claude(5, skill_body("ship", "Deploy."), session="aaaa")
        self.claude(4, *locked, session="bbbb")
        fork = self.home / ".claude/projects/-Users-dana-code-shop/bbbb.jsonl"
        fork.write_text(first.replace('"aaaa"', '"bbbb"') + fork.read_text(encoding="utf-8"), encoding="utf-8")
        idle = self.home / ".claude/projects/-Users-dana-code-shop/cccc.jsonl"  # a copy that met nothing of its own
        idle.write_text(first.replace('"aaaa"', '"cccc"'), encoding="utf-8")
        compared = self.run_script("compare", "--error", "lock is held", "--skill", "ship")
        self.assertIn("1 of 2 sessions", compared)
        self.assertIn("0 sessions had it without", compared)

    def test_compares_by_the_skill_version_each_session_loaded(self):
        locked = tool_call("Bash", {}, "Exit code 1\nerror: the lock is held", error=True)
        for ago in (30, 25, 6):  # an old copy can stay in use after the fix
            self.claude(ago, skill_body("ship", f"Deploy.\n\nARGUMENTS: {ago}"), *locked)
        self.claude(5, skill_body("ship", "Wait for the lock. Deploy."), *locked)
        self.claude(4, skill_body("ship", "Wait for the lock. Deploy."))
        self.claude(3, *locked, skill_body("ship", "Wait for the lock. Deploy."))
        self.claude(2, *locked)
        self.claude(1, skill_body("ship", "Wait for the lock. Deploy."), cwd="/private/tmp/eval-1")
        compared = self.run_script("compare", "--error", "lock is held", "--skill", "ship")
        self.assertIn(f"{day(30)} to {day(6)}: 3 of 3 sessions", compared)
        self.assertIn(f"{day(5)} to {day(3)}: 1 of 3 sessions", compared)
        self.assertIn("2 sessions had it without", compared)


if __name__ == "__main__":
    unittest.main()
