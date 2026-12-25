# add-stack-context regression log

Each line records one graduated criterion: date, criterion, baseline and final
scores, noise floor, model, and commit. Rerun the suite with
`node skill-evals/run.mjs --skill add-stack-context --suite add-stack-context --variant <label> --model claude-sonnet-5-6 --access subscription --max-usd <n>`;
`node --test skill-evals/add-stack-context/test-grade.mjs` checks the grader itself.

- 2026-12-25 · `add-stack-context` (only direct dependencies are listed, an undeclared stack is asked about, no community skill is installed, a vendor's block and the user's rules are kept) · 16/19 checks with no skill, 1 rep → 37/38 checks, 6/7 cases, 2 reps · noise floor not measured: the baseline ran once · agent `claude-sonnet-5-6`, code grader over a made-up web and package runner plus one Opus 5.5 judge call on 5 cases, subscription, $2.45 API equivalent · SKILL.md sha `b279166009f8`, as of commit `cdffc6b` · 6 cases graduated, 17 cells: 14 upper, 3 lower. Known failure, not graduated: `save-llms-txt`, see [add-stack-context-copies-llms-txt-when-asked](../../../docs/follow-ups/add-stack-context-copies-llms-txt-when-asked.md). A code review then found outcomes the grader let through; it was tightened and the kept trials regraded without a model, with the same marks.
