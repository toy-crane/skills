import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SKILL = Path(__file__).resolve().parents[1]
SCRIPT = SKILL / "scripts" / "sync_shared_section.py"
SECTION = (SKILL / "templates" / "shared-section.md").read_text(encoding="utf-8")
START = "<!-- toycrane-skills:start -->"
END = "<!-- toycrane-skills:end -->"
OLD_SECTION = f"{START}\n## Toycrane skills\n\n- An older line.\n{END}\n"


class SyncSharedSectionTest(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        self.project = Path(self.temp.name)

    def tearDown(self) -> None:
        self.temp.cleanup()

    def write(self, relative: str, content: str) -> None:
        path = self.project / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(content.encode("utf-8"))

    def read(self, relative: str) -> str:
        return (self.project / relative).read_bytes().decode("utf-8")

    def files(self) -> set[str]:
        return {str(p.relative_to(self.project)) for p in self.project.rglob("*") if not p.is_dir()}

    def sync(self, code: int = 0) -> dict:
        result = subprocess.run(
            [sys.executable, str(SCRIPT), "--project", str(self.project)],
            capture_output=True,
            text=True,
        )
        self.assertEqual(result.returncode, code, result.stderr)
        return json.loads(result.stdout)

    def test_project_without_instructions_gets_agents_md(self) -> None:
        self.assertEqual(self.sync(), {"files": {"AGENTS.md": "created"}})
        self.assertEqual(self.read("AGENTS.md"), SECTION)
        self.assertEqual(self.files(), {"AGENTS.md"})

    def test_section_is_appended_and_user_text_is_kept(self) -> None:
        self.write("AGENTS.md", "# 규칙\n\n- 한국어로 쓴다.")
        self.assertEqual(self.sync(), {"files": {"AGENTS.md": "created"}})
        self.assertEqual(self.read("AGENTS.md"), "# 규칙\n\n- 한국어로 쓴다.\n\n" + SECTION)
        self.assertEqual(self.files(), {"AGENTS.md"})

    def test_claude_md_that_loads_agents_md_is_left_alone(self) -> None:
        for claude in ("@AGENTS.md\n", "# Claude\n\nSee @./AGENTS.md.\n"):
            with self.subTest(claude=claude):
                self.write("AGENTS.md", "# Rules\n")
                self.write("CLAUDE.md", claude)
                self.assertEqual(self.sync(), {"files": {"AGENTS.md": "created"}})
                self.assertEqual(self.read("CLAUDE.md"), claude)
                self.assertEqual(self.read("AGENTS.md"), "# Rules\n\n" + SECTION)

    def test_claude_md_that_only_mentions_the_import_gets_its_own_section(self) -> None:
        self.write("AGENTS.md", "# Rules\n")
        self.write("CLAUDE.md", "Do not use `@AGENTS.md`.\n\n```\n@AGENTS.md\n```\n")
        self.assertEqual(self.sync(), {"files": {"AGENTS.md": "created", "CLAUDE.md": "created"}})

    def test_project_with_only_claude_md_reaches_both_clients(self) -> None:
        self.write("CLAUDE.md", "# Claude\n")
        self.assertEqual(self.sync(), {"files": {"AGENTS.md": "created", "CLAUDE.md": "created"}})
        self.assertEqual(self.read("CLAUDE.md"), "# Claude\n\n" + SECTION)
        self.assertEqual(self.read("AGENTS.md"), SECTION)

    def test_separate_files_each_get_one_section(self) -> None:
        self.write("AGENTS.md", "# Codex\n")
        self.write("CLAUDE.md", "# Claude\n")
        self.sync()
        self.assertEqual(self.read("AGENTS.md"), "# Codex\n\n" + SECTION)
        self.assertEqual(self.read("CLAUDE.md"), "# Claude\n\n" + SECTION)

    def test_claude_reads_the_section_once_with_two_claude_files(self) -> None:
        self.write("CLAUDE.md", "# Root\n")
        self.write(".claude/CLAUDE.md", "# Nested\n")
        self.assertEqual(self.sync(), {"files": {"AGENTS.md": "created", "CLAUDE.md": "created"}})
        self.assertEqual(self.read(".claude/CLAUDE.md"), "# Nested\n")

    def test_nested_claude_md_that_imports_agents_md_is_enough(self) -> None:
        self.write("CLAUDE.md", "# Root\n")
        self.write(".claude/CLAUDE.md", "@../AGENTS.md\n")
        self.assertEqual(self.sync(), {"files": {"AGENTS.md": "created"}})

    def test_symlinked_files_are_written_once_through_the_link(self) -> None:
        self.write("AGENTS.md", "# Rules\n")
        os.symlink("AGENTS.md", self.project / "CLAUDE.md")
        self.assertEqual(self.sync(), {"files": {"AGENTS.md": "created"}})
        self.assertTrue((self.project / "CLAUDE.md").is_symlink())
        self.assertEqual(self.read("AGENTS.md").count(START), 1)

    def test_claude_files_linked_to_each_other_keep_the_section(self) -> None:
        self.write("AGENTS.md", "# Codex\n")
        self.write(".claude/CLAUDE.md", "# Claude\n")
        os.symlink(".claude/CLAUDE.md", self.project / "CLAUDE.md")
        self.assertEqual(self.sync(), {"files": {"AGENTS.md": "created", "CLAUDE.md": "created"}})
        self.assertEqual(self.sync(), {"files": {"AGENTS.md": "unchanged", "CLAUDE.md": "unchanged"}})
        self.assertEqual(self.read(".claude/CLAUDE.md"), "# Claude\n\n" + SECTION)

    def test_old_section_is_replaced_in_place(self) -> None:
        self.write("AGENTS.md", "# Before\n\n" + OLD_SECTION + "\n# After\n끝")
        self.assertEqual(self.sync(), {"files": {"AGENTS.md": "updated"}})
        self.assertEqual(self.read("AGENTS.md"), "# Before\n\n" + SECTION + "\n# After\n끝")

    def test_second_run_changes_nothing(self) -> None:
        self.write("AGENTS.md", "# Rules\r\n\r\n- Windows line ends.\r\n")
        self.sync()
        first = self.read("AGENTS.md")
        self.assertTrue(first.startswith("# Rules\r\n\r\n- Windows line ends.\r\n"))
        self.assertNotIn("\n", first.replace("\r\n", ""))
        self.assertEqual(self.sync(), {"files": {"AGENTS.md": "unchanged"}})
        self.assertEqual(self.read("AGENTS.md"), first)

    def test_unclear_boundaries_stop_before_any_write(self) -> None:
        broken = {
            "start only": f"{START}\n- line\n",
            "end only": f"- line\n{END}\n",
            "reversed": f"{END}\n- line\n{START}\n",
            "two sections": OLD_SECTION + OLD_SECTION,
        }
        for name, content in broken.items():
            with self.subTest(name):
                self.write("AGENTS.md", "# Codex\n")
                self.write("CLAUDE.md", content)
                result = self.sync(code=1)
                self.assertEqual(list(result["problems"]), ["CLAUDE.md"])
                self.assertEqual(self.read("AGENTS.md"), "# Codex\n")
                self.assertEqual(self.read("CLAUDE.md"), content)

    def test_section_leaves_a_claude_md_that_starts_loading_agents_md(self) -> None:
        self.write("AGENTS.md", "# Codex\n")
        self.write("CLAUDE.md", "# Claude\n")
        self.sync()
        self.write("CLAUDE.md", "@AGENTS.md\n\n" + self.read("CLAUDE.md"))
        self.assertEqual(self.sync(), {"files": {"AGENTS.md": "unchanged", "CLAUDE.md": "removed"}})
        self.assertEqual(self.read("CLAUDE.md"), "@AGENTS.md\n\n# Claude\n\n")
        self.assertEqual(self.sync(), {"files": {"AGENTS.md": "unchanged"}})

    def test_markers_shown_in_a_code_block_are_not_a_boundary(self) -> None:
        blocks = {
            "fence": f"```md\n{START}\n- sample\n{END}\n```\n",
            "indented fence": f"   ```md\n{START}\n- sample\n{END}\n   ```\n",
            "indented block": f"Example:\n\n    {START}\n    - sample\n    {END}\n",
            "tab-indented block": f"Example:\n\n\t{START}\n\t- sample\n\t{END}\n",
            "fence in a list": f"- Example:\n\n    ```md\n    {START}\n    - sample\n    {END}\n    ```\n",
        }
        for name, shown in blocks.items():
            with self.subTest(name):
                self.write("AGENTS.md", shown)
                self.assertEqual(self.sync(), {"files": {"AGENTS.md": "created"}})
                self.assertEqual(self.read("AGENTS.md"), shown + "\n" + SECTION)
                self.assertEqual(self.sync(), {"files": {"AGENTS.md": "unchanged"}})

    def test_markers_quoted_in_prose_are_not_a_boundary(self) -> None:
        self.write("AGENTS.md", f"The `{START}` marker opens it.\n")
        self.assertEqual(self.sync(), {"files": {"AGENTS.md": "created"}})


if __name__ == "__main__":
    unittest.main()
