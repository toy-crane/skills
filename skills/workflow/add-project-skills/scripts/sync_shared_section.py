#!/usr/bin/env python3
"""Write the Toycrane shared section into a project's agent instructions.

The section comes from templates/shared-section.md beside this script. Codex
reads AGENTS.md, and Claude Code reads AGENTS.md only when no CLAUDE.md exists,
so the section goes to AGENTS.md and also to a CLAUDE.md that does not load it.

Prints JSON: each file with created, updated, or unchanged. When a file's
section boundary is unclear, prints the problem, writes nothing, and exits 1.
"""

from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

TEMPLATE = Path(__file__).resolve().parents[1] / "templates" / "shared-section.md"
START = "<!-- toycrane-skills:start -->"
END = "<!-- toycrane-skills:end -->"
CODE = re.compile(r"^(`{3,}|~{3,}).*?^\1|`[^`\n]*`", re.DOTALL | re.MULTILINE)
IMPORT = re.compile(r"(?<!\S)@(\S+)")


def read(path: Path) -> str:
    return path.read_bytes().decode("utf-8") if path.is_file() else ""


def loads(claude: Path, agents: Path) -> bool:
    """Whether this Claude file is AGENTS.md itself or imports it."""
    if claude.resolve() == agents.resolve():
        return True
    prose = CODE.sub("", read(claude))
    return any(
        (claude.parent / target.rstrip(".,;:)")).resolve() == agents.resolve()
        for target in IMPORT.findall(prose)
    )


def target_files(project: Path) -> list[Path]:
    agents = project / "AGENTS.md"
    claude_files = [p for p in (project / "CLAUDE.md", project / ".claude" / "CLAUDE.md") if p.is_file()]
    if not claude_files or any(loads(path, agents) for path in claude_files):
        return [agents]
    return [agents, claude_files[0]]


def with_section(text: str, section: str) -> str:
    """Return text holding the section once. Raises ValueError when its boundary is unclear."""
    lines = text.splitlines(keepends=True)
    starts = [i for i, line in enumerate(lines) if line.strip() == START]
    ends = [i for i, line in enumerate(lines) if line.strip() == END]
    newline = "\r\n" if "\r\n" in text else "\n"
    section = section.replace("\n", newline)
    if not starts and not ends:
        if not text:
            return section
        return text + (newline if text.endswith(newline) else newline * 2) + section
    if len(starts) != 1 or len(ends) != 1 or ends[0] < starts[0]:
        raise ValueError(f"expected one {START} before one {END}, found {len(starts)} and {len(ends)}")
    return "".join(lines[: starts[0]]) + section + "".join(lines[ends[0] + 1 :])


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--project", required=True, type=Path, help="target project root")
    project = parser.parse_args().project.resolve()
    section = TEMPLATE.read_text(encoding="utf-8")

    planned: list[tuple[Path, str, str]] = []
    problems: dict[str, str] = {}
    for path in target_files(project):
        name = str(path.relative_to(project))
        before = read(path)
        try:
            planned.append((path, before, with_section(before, section)))
        except ValueError as error:
            problems[name] = str(error)
    if problems:
        print(json.dumps({"problems": problems}, indent=2))
        return 1

    files: dict[str, str] = {}
    for path, before, after in planned:
        if after == before:
            status = "unchanged"
        else:
            had_section = any(line.strip() == START for line in before.splitlines())
            status = "updated" if had_section else "created"
            path.resolve().write_bytes(after.encode("utf-8"))
        files[str(path.relative_to(project))] = status
    print(json.dumps({"files": files}, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
