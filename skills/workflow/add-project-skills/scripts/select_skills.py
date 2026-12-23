#!/usr/bin/env python3
"""Select the Toycrane skills a project should install.

Reads the published set from a checkout of toy-crane/skills (--source) and the
target project (--project), then prints JSON:

  install     published skills that fit the project and are not there yet
  present     fitting skills already installed from toy-crane/skills
  collisions  published names that exist locally without a toy-crane/skills
              lock entry; adopting one needs the user's approval
  excluded    skills left out, each with its reason: the context the project
              lacks, or that a new install does not include it by default
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

TOYCRANE_SOURCE = "toy-crane/skills"
SKIP_DIRS = {"node_modules", ".git"}
EXPO_PACKAGES = {"expo", "react-native"}
DEPENDENCY_FIELDS = ("dependencies", "devDependencies", "peerDependencies")
REQUIRES = re.compile(r"This skill requires (.+?)(?:\.\s|\.$|,\s*which\b)", re.DOTALL)
SKILL_NAME = re.compile(r"`([a-z0-9]+(?:-[a-z0-9]+)*)`")


def walk(project: Path, filename: str):
    stack = [project]
    while stack:
        directory = stack.pop()
        for entry in directory.iterdir():
            if entry.is_dir() and not entry.is_symlink():
                if entry.name not in SKIP_DIRS:
                    stack.append(entry)
            elif entry.name == filename:
                yield entry


def frontmatter(text: str) -> str:
    if not text.startswith("---"):
        return ""
    end = text.find("\n---", 3)
    return text[3:end] if end != -1 else ""


def published_skills(source: Path) -> dict[str, set[str]]:
    """Map each published skill name to the skills its text requires."""
    skills: dict[str, set[str]] = {}
    for path in sorted((source / "skills").glob("*/*/SKILL.md")):
        text = path.read_text(encoding="utf-8")
        if re.search(r"^\s*internal:\s*true\s*$", frontmatter(text), re.MULTILINE):
            continue
        match = REQUIRES.search(text)
        requires = set(SKILL_NAME.findall(match.group(1))) if match else set()
        skills[path.parent.name] = requires
    return skills


def uses_expo(project: Path) -> bool:
    for path in walk(project, "package.json"):
        try:
            manifest = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        for field in DEPENDENCY_FIELDS:
            if EXPO_PACKAGES & set((manifest.get(field) or {}).keys()):
                return True
    return False


def has_issue_tracker(project: Path) -> bool:
    for name in ("AGENTS.md", "CLAUDE.md"):
        path = project / name
        if path.is_file() and re.search(
            r"^## Issue tracker\s*$", path.read_text(encoding="utf-8"), re.MULTILINE
        ):
            return True
    return False


def has_regression_suite(project: Path) -> bool:
    return any(path.parent.name == "regression" for path in walk(project, "log.md"))


def exclusions(project: Path, toycrane_locked: set[str]) -> dict[str, str]:
    excluded: dict[str, str] = {}
    if not uses_expo(project):
        reason = "no package.json depends on expo or react-native"
        excluded["expo-dev-loop"] = reason
        excluded["expo-smoke-test"] = reason
    if not has_issue_tracker(project):
        excluded["triage-issues"] = "AGENTS.md and CLAUDE.md carry no ## Issue tracker section"
    if not has_regression_suite(project):
        excluded["audit-evals"] = "no eval regression suite (regression/log.md)"
    if "add-env-key" not in toycrane_locked:
        excluded["add-env-key"] = (
            "left out by default, since the secret-env mod asks for keys in Claude Code; "
            "for Codex or a session without the mod, install it by name: "
            "<runner> skills@latest add toy-crane/skills --skill add-env-key"
        )
    return excluded


def select(project: Path, source: Path) -> dict[str, object]:
    skills = published_skills(source)

    lock_path = project / "skills-lock.json"
    lock = json.loads(lock_path.read_text(encoding="utf-8")).get("skills", {}) if lock_path.is_file() else {}
    toycrane_locked = {name for name, entry in lock.items() if entry.get("source") == TOYCRANE_SOURCE}

    excluded = {name: reason for name, reason in exclusions(project, toycrane_locked).items() if name in skills}

    selected = {name for name in skills if name not in excluded}
    pending = list(selected)
    while pending:
        for required in skills.get(pending.pop(), set()):
            if required in skills and required not in selected:
                selected.add(required)
                pending.append(required)
    excluded = {name: reason for name, reason in excluded.items() if name not in selected}

    local = {
        name
        for name in selected
        if name in lock
        or (project / ".agents" / "skills" / name).exists()
        or (project / ".claude" / "skills" / name).exists()
    }

    return {
        "install": sorted(selected - local),
        "present": sorted(local & toycrane_locked),
        "collisions": sorted(local - toycrane_locked),
        "excluded": [{"name": name, "reason": excluded[name]} for name in sorted(excluded)],
    }


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--project", required=True, type=Path, help="target project root")
    parser.add_argument("--source", required=True, type=Path, help="checkout of toy-crane/skills")
    args = parser.parse_args()
    if not (args.source / "skills").is_dir():
        print(f"No skills/ directory under {args.source}", file=sys.stderr)
        return 1
    print(json.dumps(select(args.project.resolve(), args.source.resolve()), indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
