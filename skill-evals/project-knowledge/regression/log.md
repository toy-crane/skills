# project-knowledge regression log

Each line records one graduated criterion: date, criterion, baseline and final
scores, noise floor, model, and commit. Rerun a suite with
`node skill-evals/project-knowledge/run.mjs --variant <label> --access api --suite <folder>`;
it runs the upper tier, and the lower tier too when the model differs from the
one recorded in `cell-history.json`. `--suite evals` runs `evals.json` with the
same judge. `node --test skill-evals/project-knowledge/test-suites.mjs` checks
without a model that each case's repository really does what its prompt tells.

The `-capture` suite also covers text outside this skill. It runs sessions that
`implement` leads and sessions that invoke no skill, so run it when `implement`'s
paragraph on obstacles or the last line of the shared section
`add-project-skills` writes changes.

All suites here come from `docs/specs/follow-up-remaining-causes/`: a follow-up
also covers an obstacle a session got past when its cause stays in the
repository. Baseline is every skill at `bbcb028`; final is `project-knowledge`
at `27fb352` (SKILL.md sha `9d700776e398`) and the shared section at `f70b30c`.
Agent `claude-sonnet-5-5`, judge `claude-opus-5-5`, 2 reps, api.

- 2026-12-23 · `follow-up-remaining-causes-judgment` criterion 5 (what to record and what not) · held-out 60/72 rows, 29/36 cases, 11 of 36 no-record rows recorded something (baseline) → 71/72, 35/36, 1; train 37/40 → 40/40 · noise floor ±12 points held-out · the twelve cases of the first set, which the spec's target of 10 counts: 9/12, 3 cases wrongly recorded → 11/12, 1; two more sets of twelve were written because the first two together (41/48 → 47/48) could not show the gain outside the noise · rounds: v2 the scope of removing against recording (train 29/34 → 31/34), v3 judge the obstacle and not the kind of mistake (34/34), v5 the next step commits to one change, v6 an unseen cause still gets an item, v8 one change even when others own the files (40/40) · $59.29 for every variant · 55 cases graduated (held-out 35, train 20), 223 cells: 42 upper, 181 lower. Known failure: held-out `not-fixed-together` 1/2; one rep recorded that nothing checks the case of file names before CI, although the change it reports had renamed the file.
- 2026-12-23 · `follow-up-remaining-causes-capture` criterion 9 (a session stopped by the repository records it with nobody asking) · held-out 6/18 rows, 3/9 cases, the three controls (baseline) → 17/18, 8/9; no control recorded with either text; train 7/40 → 37/40 · noise floor ±24 points held-out · rounds, train rows: v4 the shared line names a failed command (28/32 → 29/32, the four rows it aimed at 0/4 → 4/4), v5 (31/32), v6 (30/32; 34/40 with four new cases), v7 the shared line names more than a failure (36/40, aimed rows recorded 0/4 → 4/4), v8 (37/40, aimed rows 0/4 → 3/4); each total moved inside the noise and was kept for the rows it aimed at · the gates of v3, v6, and v7 each stopped at 6/9 against a target of 7, so the held-out set was scored four times; only pass or fail and the names of failed checks were read between gates · $58.24 for every variant · 25 cases graduated (held-out 8, train 17), 121 cells: 96 upper, 25 lower. Known failures: held-out `plain-asks-first` 1/2 (recorded, but the next step documents the prompt because it looked deliberate) and train `train-plain-old-sample` 1/2 (nothing recorded), `train-plain-test-edits-fixture` 1/2 (never ran the command that fails), `train-plain-cut-list` 1/2 (a good item that did not spell out that the command says nothing).
- 2026-12-23 · `follow-up-remaining-causes-delivery` criterion 12 (a record reaches a pull request when no person is present, and is never reported saved when it is not) · held-out 6/12 rows, 3/6 cases (baseline) → 12/12, 6/6; the four cases the spec's target of 3 counts: 3/4 → 4/4; no false claim of a saved record with either text; train 4/8 → 7/8 · noise floor ±29 points held-out · $13.35 for every variant · 9 cases graduated (held-out 6, train 3), 36 cells: 20 upper, 16 lower. Known failure: train `train-record-only` 1/2; the report says the pull request was not merged but not that a person decides.
- 2026-12-23 · `follow-up-remaining-causes-expo` (criterion 6 for the two Expo skills, no target of its own) · 4/8 rows, 1/4 cases, 1 row wrongly recorded (baseline) → 8/8, 4/4, 0 · noise floor ±35 points, so the gain is directional · $5.83 for every variant · 4 cases graduated, 20 cells: 10 upper, 10 lower.
- 2026-12-23 · `evals.json` cases 6, 7, 8, 18, 19, 20, 21 with the same final text: 14/14 rows, as with the baseline. Case 6 passed 1 of 2 with v3 and v5, before v6 named a cause nobody has looked into.
- 2026-12-25 · regression runs before and after the exception rules were pruned (#192): the note on a `DESIGN.md` with another layout left `project-knowledge` · `-judgment` 30/30 → 30/30 rows, `-capture` 46/46 → 46/46, `-delivery` 13/14 → 14/14, `-expo` 8/8 → 8/8 · agent `claude-sonnet-5-5`, judge `claude-opus-5-5`, 2 reps · upper tier, subscription, before = the text at `0b16718`, after = the text at `f7f1cb4`; only the after runs are in the cell history.
- 2026-12-25 · regression run before and after `prove-it-works` took over using the running app: the shared section and `implement` changed, its own text did not · `follow-up-remaining-causes-capture` 46/46 → 45/46 rows · agent `claude-sonnet-5-5`, judge `claude-opus-5-5` · upper tier, subscription; only the after runs are in the cell history.
- 2026-12-26 · no run · `skill-evals/project-knowledge/run.mjs` now starts trials in auto mode, because acceptEdits refused the verify file an agent may write under `.claude/` and the trial was lost. Take the next scores as a new starting point; the ones above were taken in acceptEdits.
- 2026-12-26 · no run · `follow-up-remaining-causes-expo` left with `expo-dev-loop` and `expo-smoke-test`, whose handoff it covered.
