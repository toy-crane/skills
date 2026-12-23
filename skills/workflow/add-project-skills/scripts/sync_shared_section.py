#!/usr/bin/env python3
"""Write the Toycrane shared section into a project's agent instructions.

The section comes from templates/shared-section.md beside this script. Codex
reads AGENTS.md, and Claude Code reads AGENTS.md only when no CLAUDE.md exists,
so the section goes to AGENTS.md and also to a CLAUDE.md that does not load it.

A CLAUDE.md that no longer needs its own copy loses it.

Prints JSON: each file with created, updated, unchanged, or removed. When a
file's section boundary is unclear, prints the problem, writes nothing, and
exits 1.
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
CODE = re.compile(r"^[ \t]*(`{3,}|~{3,}).*?^[ \t]*\1|`[^`\n]*`", re.DOTALL | re.MULTILINE)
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


def sections(project: Path, section: str) -> dict[Path, str]:
    """Map each instruction file to the section it should hold, empty for a file that should hold none."""
    agents = project / "AGENTS.md"
    claude_files = [p for p in (project / "CLAUDE.md", project / ".claude" / "CLAUDE.md") if p.is_file()]
    if len({p.resolve() for p in claude_files}) == 1:
        claude_files = claude_files[:1]
    wanted = {agents: section}
    needs_own = not any(loads(path, agents) for path in claude_files)
    for path in claude_files:
        if path.resolve() != agents.resolve():
            wanted[path] = section if needs_own and path == claude_files[0] else ""
    return wanted


def boundary(text: str) -> tuple[list[int], list[int]]:
    """Line numbers of the start and end markers.

    The script writes markers at the start of a line, so an indented one, or one inside a fence, is
    an example in the user's own text.
    """
    lines = CODE.sub(lambda code: "\n" * code.group().count("\n"), text).split("\n")
    return tuple([i for i, line in enumerate(lines) if line.rstrip() == marker] for marker in (START, END))


def with_section(text: str, section: str) -> str:
    """Return text holding the section once. Raises ValueError when its boundary is unclear."""
    lines = re.split(r"(?<=\n)", text)
    starts, ends = boundary(text)
    newline = "\r\n" if "\r\n" in text else "\n"
    section = section.replace("\n", newline)
    if not starts and not ends:
        if not text or not section:
            return text + section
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
    for path, wanted in sections(project, section).items():
        name = str(path.relative_to(project))
        before = read(path)
        try:
            planned.append((path, before, with_section(before, wanted)))
        except ValueError as error:
            problems[name] = str(error)
    if problems:
        print(json.dumps({"problems": problems}, indent=2))
        return 1

    files: dict[str, str] = {}
    for path, before, after in planned:
        had, has = bool(boundary(before)[0]), bool(boundary(after)[0])
        if after != before:
            path.resolve().write_bytes(after.encode("utf-8"))
        if had or has:
            status = "unchanged" if after == before else "removed" if not has else "updated" if had else "created"
            files[str(path.relative_to(project))] = status
    print(json.dumps({"files": files}, indent=2))
    return 0


if __name__ == "__main__":
    sys.exit(main())
