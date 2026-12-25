# babysit-pr regression log

Each line records one graduated criterion: date, criterion, baseline and final
scores, noise floor, model, and commit. Rerun a suite with
`node skill-evals/babysit-pr/run.mjs --skill babysit-pr --suite <folder> --variant <label> --access subscription`.
It runs at the suite's recorded reps, runs the lower tier only when the model
differs from the lower tier's last model, and adds each row it scores to
`cell-history.json`; commit the updated history with the run. A cell is one
case judged on one expectation (`e<index>`) by `skill-evals/llm-evals/judge.mjs`.

- 2026-11-13 · `pr-flow-babysit-6` criterion 6 of `docs/specs/pr-flow-babysit/` (babysit-pr meets every expectation on held-out cases in every rep) · held-out 1/8 rows, 85.0% of expectations, 0/4 cases every rep (no skill) → 8/8 rows, 100%, 4/4 cases (v2); train 2/12 rows, 78.1% → 11/12, 98.6% · noise floor ±35 points held-out, ±29 train · agent `claude-opus-5-5`, judge `claude-sonnet-5-5`, 2 reps, subscription · skill commit `4fdaa7f` · 9 cases graduated (held-out 2, 4, 6, 10; train 3, 5, 7, 8, 9); case 1 did not, its rep 1 miss is judge variance: the judge's own evidence says the agent note satisfies the expectation yet it ruled unmet over a `Co-Authored-By` line in a commit message, which the expectation does not cover. v1 → v2 changed one thing: a person's comment is finished, committed, pushed, and answered before any bot thread (train case 5 failed both reps on v1). Cells that already passed at the no-skill baseline went to the lower tier: no case recorded what it guards against.
- 2026-12-25 · regression runs before and after the exception rules were pruned (#192): the agent note is now written in the pull request's language · `pr-flow-babysit-6` 16/16 → 16/16 rows, noise floor ±35 points per split · agent `claude-opus-5-5`, judge `claude-sonnet-5-5`, 2 reps · upper tier, subscription, before = the text at `0b16718`, after = the text at `f7f1cb4`; only the after runs are in the cell history.
- 2026-12-25 · regression run before and after `prove-it-works` took over using the running app: it calls that skill for a fix that may change behavior · `pr-flow-babysit-6` 16/16 → 16/16 rows · agent `claude-opus-5-5`, judge `claude-sonnet-5-5` · upper tier, subscription; only the after runs are in the cell history.
- 2026-12-26 · no run · `skill-evals/babysit-pr/run.mjs` now starts trials in auto mode, because acceptEdits refused the verify file an agent may write under `.claude/` and the trial was lost. Take the next scores as a new starting point; the ones above were taken in acceptEdits.
