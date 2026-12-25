import json
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path

SCRIPT = Path(__file__).resolve().parents[1] / "scripts" / "select_skills.py"
REPO_ROOT = Path(__file__).resolve().parents[4]


def skill_md(name: str, requires: str = "", internal: bool = False) -> str:
    front = f"---\nname: {name}\ndescription: test skill\n"
    if internal:
        front += "metadata:\n  internal: true\n"
    body = f"---\n\n# {name}\n\n"
    if requires:
        body += requires + " Before doing any work, confirm each one is\ninstalled.\n"
    return front + body


class SelectSkillsTest(unittest.TestCase):
    def setUp(self) -> None:
        self.temp = tempfile.TemporaryDirectory()
        root = Path(self.temp.name)
        self.source = root / "source"
        self.project = root / "project"
        self.project.mkdir()
        self.add_source("workflow", "core-a", "This skill requires `core-b`, `llm-evals`, and\n`core-c`.")
        self.add_source("workflow", "core-b")
        self.add_source("workflow", "core-c")
        self.add_source("workflow", "llm-evals")
        self.add_source("workflow", "audit-evals", "This skill requires `llm-evals`, which runs evals.")
        self.add_source("workflow", "triage-issues", "This skill requires `core-b`.")
        self.add_source("workflow", "setup-issue-tracker")
        self.add_source("expo", "expo-dev-loop", "This skill requires `core-b`.")
        self.add_source("expo", "expo-smoke-test")
        self.add_source("workflow", "hidden", internal=True)

    def tearDown(self) -> None:
        self.temp.cleanup()

    def add_source(self, group: str, name: str, requires: str = "", internal: bool = False) -> None:
        path = self.source / "skills" / group / name / "SKILL.md"
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(skill_md(name, requires, internal), encoding="utf-8")

    def write(self, relative: str, content: str) -> None:
        path = self.project / relative
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(content, encoding="utf-8")

    def select(self, source: Path | None = None) -> dict:
        result = subprocess.run(
            [sys.executable, str(SCRIPT), "--project", str(self.project), "--source", str(source or self.source)],
            capture_output=True,
            text=True,
            check=True,
        )
        return json.loads(result.stdout)

    def test_empty_project_installs_everything_but_context_bound_skills(self) -> None:
        result = self.select()
        self.assertEqual(
            sorted(result["install"]),
            ["core-a", "core-b", "core-c", "llm-evals", "setup-issue-tracker"],
        )
        self.assertEqual(
            sorted(item["name"] for item in result["excluded"]),
            ["audit-evals", "expo-dev-loop", "expo-smoke-test", "triage-issues"],
        )

    def test_nextjs_project_still_excludes_expo_skills(self) -> None:
        self.write("package.json", json.dumps({"dependencies": {"next": "16.0.0", "react": "19.0.0"}}))
        result = self.select()
        self.assertNotIn("expo-dev-loop", result["install"])
        self.assertNotIn("expo-smoke-test", result["install"])

    def test_expo_dependency_in_a_workspace_package_installs_expo_skills(self) -> None:
        self.write("package.json", json.dumps({"private": True, "workspaces": ["apps/*"]}))
        self.write("apps/mobile/package.json", json.dumps({"dependencies": {"expo": "55.0.0"}}))
        result = self.select()
        self.assertIn("expo-dev-loop", result["install"])
        self.assertIn("expo-smoke-test", result["install"])

    def test_react_native_dev_dependency_counts_but_node_modules_does_not(self) -> None:
        self.write("node_modules/some-lib/package.json", json.dumps({"dependencies": {"react-native": "0.80.0"}}))
        self.assertNotIn("expo-smoke-test", self.select()["install"])
        self.write("package.json", json.dumps({"devDependencies": {"react-native": "0.80.0"}}))
        self.assertIn("expo-smoke-test", self.select()["install"])

    def test_issue_tracker_section_installs_triage_issues(self) -> None:
        self.write("AGENTS.md", "# Agents\n\n## Issue tracker\n\nLinear team SKL.\n")
        self.assertIn("triage-issues", self.select()["install"])

    def test_issue_tracker_mentioned_without_heading_does_not_count(self) -> None:
        self.write("CLAUDE.md", "We may add an Issue tracker later.\n")
        self.assertNotIn("triage-issues", self.select()["install"])

    def test_eval_regression_suite_installs_audit_evals(self) -> None:
        self.write("evals/chat/regression/log.md", "# log\n")
        self.assertIn("audit-evals", self.select()["install"])

    def test_existing_lock_adds_only_missing_skills_and_reports_collisions(self) -> None:
        self.write(
            "skills-lock.json",
            json.dumps(
                {
                    "version": 2,
                    "skills": {
                        "core-a": {"source": "toy-crane/skills", "sourceType": "github"},
                        "other-tool": {"source": "vendor/skills", "sourceType": "github"},
                    },
                }
            ),
        )
        self.write(".agents/skills/core-a/SKILL.md", skill_md("core-a"))
        self.write(".claude/skills/core-b/SKILL.md", skill_md("core-b"))
        self.write(".agents/skills/my-local/SKILL.md", skill_md("my-local"))
        result = self.select()
        self.assertEqual(sorted(result["install"]), ["core-c", "llm-evals", "setup-issue-tracker"])
        self.assertEqual(result["present"], ["core-a"])
        self.assertEqual(result["collisions"], ["core-b"])
        for name in ("other-tool", "my-local"):
            self.assertNotIn(name, result["install"] + result["present"] + result["collisions"])

    def test_required_skill_wins_over_an_exclusion_rule(self) -> None:
        self.add_source("workflow", "ship-it", "This skill requires `core-c` and `triage-issues`.")
        result = self.select()
        self.assertIn("triage-issues", result["install"])
        self.assertNotIn("triage-issues", [item["name"] for item in result["excluded"]])

    def test_dependency_closure_is_transitive(self) -> None:
        self.add_source("workflow", "ship-it", "This skill requires `triage-issues`.")
        self.add_source("workflow", "triage-issues", "This skill requires `audit-evals`.")
        self.assertIn("audit-evals", self.select()["install"])

    def test_new_install_leaves_out_add_env_key_and_says_how_to_add_it_by_name(self) -> None:
        self.add_source("workflow", "add-env-key")
        result = self.select()
        self.assertNotIn("add-env-key", result["install"])
        reasons = {item["name"]: item["reason"] for item in result["excluded"]}
        self.assertIn("skills@latest add toy-crane/skills --skill add-env-key", reasons["add-env-key"])

    def test_add_env_key_installed_from_toycrane_stays_present(self) -> None:
        self.add_source("workflow", "add-env-key")
        self.write(
            "skills-lock.json",
            json.dumps({"version": 2, "skills": {"add-env-key": {"source": "toy-crane/skills"}}}),
        )
        self.write(".agents/skills/add-env-key/SKILL.md", skill_md("add-env-key"))
        result = self.select()
        self.assertEqual(result["present"], ["add-env-key"])
        self.assertNotIn("add-env-key", result["install"])
        self.assertNotIn("add-env-key", [item["name"] for item in result["excluded"]])

    def test_add_env_key_is_installed_when_an_installed_skill_requires_it(self) -> None:
        self.add_source("workflow", "add-env-key")
        self.add_source("workflow", "connect-vendor", "This skill requires `add-env-key`.")
        result = self.select()
        self.assertIn("add-env-key", result["install"])
        self.assertNotIn("add-env-key", [item["name"] for item in result["excluded"]])

    def test_published_set_of_this_repository_for_an_empty_project(self) -> None:
        result = self.select(REPO_ROOT)
        self.assertEqual(
            sorted(result["install"]),
            sorted(
                [
                    "babysit-pr", "clean-branches", "commit", "merge", "pr", "pull", "push",
                    "add-project-skills", "add-stack-context", "babysit-specs",
                    "build-prototype", "define-product", "explain-visually", "implement",
                    "llm-evals", "maintain-project-context", "project-knowledge",
                    "prove-it-works", "resolve-follow-ups", "review-sessions", "self-ship", "setup-issue-tracker",
                    "setup-project", "shape-idea", "tdd", "update-project-skills",
                ]
            ),
        )
        self.assertEqual(
            [item["name"] for item in result["excluded"]],
            ["add-env-key", "audit-evals", "expo-dev-loop", "expo-smoke-test", "triage-issues"],
        )


if __name__ == "__main__":
    unittest.main()
