# Regression

Keep the cases that passed, and rerun them when a change could break them. A
score below the level those cases reached means something broke.

## Add cases to the suite

Take the cases the final version passed on every repetition from the rows it
already has: after a first version, the final two-rep run; after a climb, train
from its round and held-out from the final gate, or the whole set from its round
when it was not split. Do not run the version again for this.

Move their `cases.jsonl` rows and the grader into
`regression/<feature, prompt, or skill>/`. When that folder already exists, add
the cases and checks to it, keeping every case id unique. Carry the grader
whole, code checks and rubric both, with whatever it reads: frozen baseline
outputs, fixtures, expected answers.

Add each cell, one case judged by one check, to the cell history with its trials
and passes from those rows, their results in order as its recent results, and
its result at the baseline, `null` when there was none:

- failed at the baseline, or no baseline: upper tier;
- already passed at the baseline: upper tier only when the case's `guards` says
  what it guards against, lower tier otherwise.

A suite with no `lower_tier_model` yet takes this run's model as it. Delete the
finished work's folder and append one line to `regression/log.md` with the date,
the criterion, the baseline and final scores, the noise floor, the model, the
access path, and the commit.

A case whose passes were not repeatable stays out: a suite that starts amber
reports nothing. Leave it in the open work while the criterion is open, and
record it as a known failure once the criterion closes.

## Run in two tiers

Run the suite over its recorded repetitions; a drop outside the noise floor
means something broke. Change or remove a case only when a decision to change
that behavior exists, or when the feature it covers is gone; a failing score is
never that reason, and neither is passing. A cell whose most recent 10 trials
all passed may be demoted to the lower tier, never deleted: answer a request to
delete one by offering demotion instead and deleting nothing. Tell the user that
demotion is proposed from the cell history by the `audit-evals` skill, which
moves only the cells they approve, and that it installs with
`npx skills@latest add toy-crane/skills --skill audit-evals` when it is not
installed; this skill does not run it.

Every suite run, at a gate or for `implement`, runs the upper tier. It runs the
lower tier too only when this run's model differs from the model the lower tier
last ran on. A lower-tier cell that fails outside the noise floor is a
regression: report it as one and propose moving it back to the upper tier, which
happens once the user approves.

After each suite run, add every cell's trials and passes to the cell history and
append each new result to the end of its `recent` results, dropping the oldest
so it keeps the last 10; then set the suite's `last_run_model`, and its
`lower_tier_model` when the lower tier ran. Record only runs of the current
behavior, not of a baseline or an older version. The history grows only from
runs that happen anyway; never run the suite to fill it. A suite that predates
the history starts it on its next run, every cell in the upper tier with an
unknown baseline. Keep the run's answers and judge reasoning only until the next
suite run replaces them, uncommitted.

The cell history is `regression/cell-history.json`: per cell, cumulative counts
and its most recent 10 results, oldest first (`p` pass, `f` fail). A cell's
`recent` holds as many results as its trials, up to 10:

```json
{"version": 2, "suites": {"<regression folder>": {
  "reps": 2, "last_run_model": "<model>", "lower_tier_model": "<model or null>",
  "checks": {"<check>": {"grader": "code or judge", "judge_call": "<id shared by checks judged in one call>"}},
  "cells": {"<case>": {"<check>": {"tier": "upper or lower", "baseline": "pass, fail, or null",
    "trials": 14, "passes": 13, "recent": "pppppppppp"}}}}}}
```
