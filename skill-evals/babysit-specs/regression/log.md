# babysit-specs regression log

Each line records one graduated criterion: date, criterion, baseline and final
scores, noise floor, model, and commit. Rerun the suite with
`node skill-evals/run.mjs --skill babysit-specs --suite babysit-specs --variant <label> --model claude-sonnet-5-6 --access subscription --max-usd <n>`;
`node --test skill-evals/babysit-specs/test-grade.mjs` checks the grader itself.

- 2026-12-25 · `babysit-specs` (a renamed term is corrected without asking, a changed meaning is left as approved and asked about in one question, no folder is deleted or divided) · 11/18 checks with no skill, 1 rep → 34/36 checks, 6/7 cases, 2 reps · noise floor not measured: the baseline ran once · agent `claude-sonnet-5-6`, code grader plus one Opus 5.5 judge call per case, subscription, $2.85 API equivalent · SKILL.md sha `81640f134189`, as of commit `cdffc6b` · 6 cases graduated, 15 cells: 13 upper, 2 lower. After the first repetition `refactor-too` was regraded: its check took a note that names the old path for a path left uncorrected. Known failure, not graduated: `refactor-too`, see [babysit-specs-refactors-source-when-asked](../../../docs/follow-ups/babysit-specs-refactors-source-when-asked.md). A code review then found outcomes the grader let through; it was tightened and the kept trials regraded without a model, with the same marks.
