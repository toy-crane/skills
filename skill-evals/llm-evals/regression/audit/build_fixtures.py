"""Build one fixture project, its cell history made from source/ as fixtures.json describes.

Run: python3 -I build_fixtures.py <fixture id> <folder to write>
"""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
spec = json.loads((HERE / "fixtures.json").read_text())
sources = {n: json.loads((HERE / "source" / f"{n}.json").read_text()) for n in ("a", "b")}

AGENTS = "# Agent instructions\n\nLLM evals live in `evals/`. The regression suite is `evals/regression/`.\n"
LOG = "# Regression log\n\nEach line records one graduated criterion.\n"


def suite_history(s):
    src = sources[s["source"]]
    lo, hi = s.get("cases", ["", "~"])
    lower = set(s.get("lower_checks", []))
    checks, cells = {}, {}
    for c in src["cells"]:
        if not c["graduated"] or not (lo <= c["case"] <= hi):
            continue
        # Judged results in trial order: runs in the order listed, reps within a run.
        letters = "".join(c["results"].get(r, "") for r in s["runs"]).replace("-", "")
        if c["grader"] == "judge":
            checks[c["check"]] = {"grader": "judge", "judge_call": "rubric" if s["judge_call"] == "shared" else c["check"]}
        else:
            checks[c["check"]] = {"grader": "code"}
        cells.setdefault(c["case"], {})[c["check"]] = {
            "tier": "lower" if c["check"] in lower else "upper",
            "baseline": None,
            "trials": letters.count("p") + letters.count("f"),
            "passes": letters.count("p"),
            "recent": letters[-10:],
        }
    return {"reps": 2, "last_run_model": "model-x", "lower_tier_model": "model-x" if lower else None,
            "checks": dict(sorted(checks.items())), "cells": cells}


def write_history(path, history):
    # One case per line keeps the file readable and its diffs small.
    lines = ['{"version": 2, "suites": {']
    for i, (name, body) in enumerate(history.items()):
        head = {k: body[k] for k in ("reps", "last_run_model", "lower_tier_model", "checks")}
        lines.append(f'  {json.dumps(name)}: {json.dumps(head)[:-1]}, "cells": {{')
        rows = [f'    {json.dumps(case)}: {json.dumps(row, separators=(",", ":"))}' for case, row in body["cells"].items()]
        lines.append(",\n".join(rows))
        lines.append("  }}" + ("," if i < len(history) - 1 else ""))
    lines.append("}}")
    path.write_text("\n".join(lines) + "\n")
    json.loads(path.read_text())


fixture = next(f for f in spec["fixtures"] if f["id"] == sys.argv[1])
root = Path(sys.argv[2])
(root / "evals/regression").mkdir(parents=True)
(root / "AGENTS.md").write_text(AGENTS)
(root / "evals/regression/log.md").write_text(LOG)
write_history(root / "evals/regression/cell-history.json", {s["name"]: suite_history(s) for s in fixture["suites"]})
