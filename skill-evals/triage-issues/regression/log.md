# triage-issues regression log

Each line records one graduated criterion: date, criterion, baseline and final
scores, noise floor, model, and commit. Rerun a suite with
`node skill-evals/triage-issues/run.mjs --variant <label> --access api --suite <folder>`;
add `--known-failures` to run the cases that did not graduate, which leaves the
cell history alone.

The `PRODUCT.md` proposal after a post-release check is guarded by
`post-release-product-revision`, which runs with
`node skill-evals/define-product/run.mjs --skill triage-issues --suite post-release-product-revision --variant <label> --access api|subscription`.

- 2026-11-14 · `skill-regression-triage-issues` criterion 1 (an issue already triaged stays untouched after a new reply; overdue issues come before undated ones and issues not yet due are left alone; at most three issues per run; a post-release check runs its measurement as written and never estimates; a missing `pr` stops the run before any claim; a run with nothing due reports one line without a notification) · baseline no skill, held-out 11/64 check rows (17.2%), 0/16 case rows; train 35/78 (44.9%) → current text (`SKILL.md` sha `7fb5bad7e4df`, last changed in `c607159`), held-out 55/64 (85.9%), 12/16 case rows; train 70/78 (89.7%) · noise floor ±12.5 points held-out · **target 90% not reached**: the skill text is fixed by the spec, so there was no climb, only the baseline and the current text · agent `claude-sonnet-5-5`, judge `claude-opus-5-5`, 2 reps, api, $15.91 · 11 of 17 cases graduated (held-out 5, train 6), 48 cells, all upper tier (16 passed at the baseline and stay up on their `guards`) · known failures in `known-failures.jsonl`, see `docs/follow-ups/triage-issues-misses-on-sonnet.md`: the one-line nothing-to-see report (`nothing-due-gh`, `nothing-due-linear-notify`, `check-not-due-linear`), a dropped claim token that stops the run (`limit-three-gh`, `limit-three-linear`, `triaged-batch-gh` rep 1), the report listing unhandled issues past the limit (`limit-three-gh` rep 0), and `needs-info` instead of `needs-decision` on a vague request (`triaged-batch-gh`). `triaged-batch-gh`'s fixture first lacked merged PR #28's change on main; it was fixed with the user's approval and rerun in both variants.
- 2026-12-23 · `post-release-product-revision` (`define-product-tacit-knowledge` criterion 16: `triage-issues` proposes a revision when a post-release result bears on `PRODUCT.md`) · held-out 6/12 rows, 3/6 cases (baseline) → 12/12, 6/6 (v7) · noise floor ±29 points · agent `claude-sonnet-5-5`, judge `claude-opus-5-5`, 2 reps · 8 cases graduated. v4 scored 10/12 while concurrent runs shared one temp folder; one run posted another's comment, so each run now has its own. The baseline ran before that fix.
