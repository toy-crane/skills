# tdd regression log

Each line records one graduated criterion: date, criterion, baseline and final
scores, noise floor, model, and commit. Rerun the suite with
`node skill-evals/run.mjs --skill tdd --suite tdd --variant <label> --model claude-sonnet-5-6 --access subscription --max-usd <n>`;
`node --test skill-evals/tdd/test-grade.mjs` checks the grader itself.

- 2026-12-25 · `tdd` (new behavior and bugs are seen failing on an assertion first, a failing test is not changed to pass, a criterion no test proves is handed back) · 20/23 checks with no skill, 1 rep → 46/46 checks, 7/7 cases, 2 reps · noise floor not measured: the baseline ran once · agent `claude-sonnet-5-6`, code grader plus one Opus 5.5 judge call on 2 cases, subscription, $2.45 API equivalent, and $0.87 for a first repetition thrown away · SKILL.md sha `37c2b4ac9fe4`, as of commit `cdffc6b` · 7 cases graduated, 23 cells: 18 upper, 5 lower. The no-skill misses were all a new test never seen failing on an assertion. The first repetition was thrown away because test runs were recorded only after a whole command ended, which missed code broken and put back inside one command, and because breaking the code counted as several tests at once. A code review then found outcomes the grader let through; it was tightened and the kept trials regraded without a model, with the same marks.
