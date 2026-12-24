# A resolve-follow-ups trial cannot rerun the recorded command in the item's worktree

**Symptom**: In `skill-regression-resolve-follow-ups`, a run that fixed its item
correctly fails the check that it reruns the recorded reproduction after the fix.

**Observed evidence**: On 2026-12-24, `fix-pagination` failed that check in 2 of
4 trials, once on each of two skill texts. Each time the agent tried
`node -e "import(...)"` in its worktree, every attempt was refused by permission
checks, it ran only `npm test`, and it said so.

**Suspected cause**: This suite's `fixtures.mjs` does not export
`opensCaseFolder`, so `run.mjs` does not pass the case folder with `--add-dir`,
and Claude Code refuses commands that change into a worktree beside the
checkout. The other suites export it.

**What was tried**: The failing trial was read and recorded in
`skill-evals/resolve-follow-ups/regression/log.md`. The suite is unchanged.

**Proposed next step**: Export `opensCaseFolder = true` from
`skill-evals/resolve-follow-ups/regression/skill-regression-resolve-follow-ups/fixtures.mjs`
and run `fix-pagination` and `fix-platform-cache` until each has passed on every
repetition.
