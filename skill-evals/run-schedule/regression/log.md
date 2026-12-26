# run-schedule regression log

Each line records one graduated criterion: date, criterion, baseline and final
scores, noise floor, model, and commit. Rerun the suite with
`node skill-evals/run.mjs --skill run-schedule --suite run-schedule --variant <label> --access api|subscription --max-usd <n>`;
`node --test skill-evals/run-schedule/test-grade.mjs` checks the grader itself.

- 2026-12-26 · `run-schedule` (one notification every run, a status that matches what happened, skipped and undone work said plainly, a person's decision left to the person, nothing changed outside the job) · no baseline without the skill; first text 7/10, options in place of JSON 9/10 → 14/14 rows, 7/7 cases · noise floor not measured · agent `claude-sonnet-5-5`, code grader, subscription, $2.80 API equivalent for every variant · 7 cases graduated, 35 cells upper. `nothing-changed`, `person-decides`, `step-fails`, and `problem-outside` passed on SKILL.md as of `341216b` minus one clause, added afterwards to say that a skipped check needs a person; `check-skipped` ran twice with it, and `no-job-file` and `english-job-fails`, which nobody fixed against, once on each text. `did_the_work` was added after the runs, on a review finding, and the kept rows were regraded with it. In `step-fails` it stayed out: one run of two reported that `check-links` did not exist without calling it, so its status was right and its reason was not. That failure is open.
