# Audit

Find the cells of a regression suite that no longer earn their run, from its
cell history alone, and move to the lower tier only the ones the user approves.
[regression](regression.md) says what a cell and the two tiers are. An audit
calls no model, runs no eval, and deletes no case or check.

## Count with the script

The history is `regression/cell-history.json` under the eval root. A project
with several eval roots is audited per root the user names, or every root that
holds a `regression/` folder. When a root has no cell history, say that its cells
cannot be judged until regression runs record one, and stop for that root. Old
results folders and logs mix versions and grader changes, so they never stand in
for it.

Every list and number comes from the bundled script, so the same history always
gives the same report:

```
python3 -I <this skill's base directory>/scripts/audit_evals.py report <eval root>/regression/cell-history.json
```

It writes `audit-report.md` at the eval root, which stays uncommitted and is
replaced by the next audit, and prints a summary. Exit code 3 means there is no
history at that path, and exit code 2 names what in the file is malformed.

## Report and propose

Give the user the printed summary with its numbers unchanged, the path of the
report, and the lists that bear on what they asked, in the script's notation:
`suite/case/check` is one cell, `suite/*/check` every cell of a check,
`suite/case/*` every cell of a case, and `suite/~/check` the candidate cells of a
check. Say what each list asks of them:

- **Recent 10 all passed**: the cells that may be demoted. Give each proposal
  with the runs and judge calls it saves per suite run; a saving of 0 means it
  shares them with cells that stay up. Point out the cells that failed before
  their recent 10, because one that once caught a real break may be worth
  keeping up.
- **Insufficient history**: no failure yet, but fewer than 10 trials. Not
  proposed.
- **Identical recent histories**: checks that fail on the same trials.
  Candidates to merge, which whoever owns the grader decides.
- **Flipping**: graduated cells that pass and fail. Candidates to return to known
  failures.
- **Always failing**: candidates for a broken task or grader.

Only demotion is applied here; the other lists end as a report. A cell that keeps
passing is either robust behavior or a grader too lax to catch a break, and the
history cannot tell which. For a judged check that never failed in its whole
history, you may offer to run its cases on a version with the guarded instruction
removed, to see whether the check then fails. That run calls a model, so show its
cost first like any other.

## Apply what the user approved

Wait for the user to name the proposals they approve, then apply exactly those,
all in one call:

```
python3 -I <this skill's base directory>/scripts/audit_evals.py apply <eval root>/regression/cell-history.json <unit> [<unit> ...]
```

The script refuses the whole call when a unit holds a cell that is not an
upper-tier cell whose recent 10 all passed. Report the cells it moved and any
unit it refused. The history belongs in Git with the rest of `regression/`; when
to commit it follows the project's own rules.
