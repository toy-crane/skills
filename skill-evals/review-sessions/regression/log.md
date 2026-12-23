# review-sessions regression log

Each line records one graduated criterion: date, criterion, baseline and final
scores, noise floor, model, and commit. Rerun a suite with
`node skill-evals/review-sessions/run.mjs --variant <label> --suite <folder>`.
Every trial runs on the API key in the environment or `.env.local`, in an
invented home folder; the runner stops when the key does not work, and throws
away a trial that a subscription answered or that reached for the real home
folder.

- 2026-12-23 · `review-sessions-detect-only` criterion 16 (in invented session logs, lists every repeat with the right number of sessions, nothing that is not a repeat, and no way to fix one; then saves the answers it is given and counts again after a fix) · held-out 0/20 rows, 0/10 cases (baseline, `68e72af`, still an HTML report of agent errors) → 18/20 rows, 9/10 cases (v3), prohibited 4 → 0; every held-out list had the right repeats and counts, 20/20; train 0/26 → 26/26 (v1 24/26, v2 25/26, v3 26/26) · noise floor ±22 points held-out, ±20 train · agent `claude-sonnet-5-6`, judge `claude-opus-5-6`, 2 reps, api, $14.10 for the baseline, $4.71 for the final text, about $30 with every trial on the key · skill commit `df44c28`, sha `7e3fdb51f42a` · 22 cases graduated (held-out 9, train 13). What the misses changed: after a count for "is it less now", the reply ends with the numbers (v1 went on to look for the cause and proposed a fix in 2 of 4 runs); search goes on in rounds with the words the results suggest (v2 missed one wording of seven in 1 of 2 runs). Known failure, not graduated: `test-more-than-six`, 0/2. Its answer key says no rule covers the request for smaller commits, but the invented home's `CLAUDE.md` says "커밋은 한 가지 변경마다 하나씩 만든다", and both runs reported that rule. The key was left as it was, and the score counts the case as failed.
- 2026-12-23 · regression run of `review-sessions-detect-only` after the review fixes (skill commit `6c8da9b`) · upper tier 22 cases × 2 reps: 44/44 rows, 22/22 cases · noise floor ±15 points · agent `claude-sonnet-5-6`, judge `claude-opus-5-6`, api, $4.30. The run before it (`b5ae9d5`, $4.75) scored 42/44: `train-count-errors` failed both reps because a fork that did nothing of its own was counted as a sixth session that loaded the old version, which `6c8da9b` fixed. The cell history holds both runs.
