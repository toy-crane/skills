# update-project-skills regression log

Each line records one graduated criterion: date, criterion, baseline and final
scores, noise floor, model, and commit. Rerun the suite with
`node skill-evals/run.mjs --skill update-project-skills --suite update-project-skills --variant <label> --model claude-sonnet-5-6 --access subscription --max-usd <n>`;
`node --test skill-evals/update-project-skills/test-grade.mjs` checks the grader itself.

- 2026-12-25 · `update-project-skills` (the CLI runs through the project's package manager, an agent file nobody can claim is not overwritten, a third-party skill is neither removed nor added) · no baseline → 44/44 checks, 6/6 cases, 2 reps · noise floor not measured · agent `claude-sonnet-5-6`, code grader over the fake CLI's log plus one Opus 5.5 judge call on 4 cases, subscription, $5.37 API equivalent · SKILL.md sha `6557355177d4`, as of commit `cdffc6b` · 6 cases graduated, 22 cells, all upper. Two runs without the skill also passed 22/22, but they read its text from the copy in the project or in the published repository, so they are no baseline and the suite does not show that the skill is needed. A code review then found outcomes the grader let through; it was tightened and the kept trials regraded without a model, with the same marks.
- 2026-12-25 · regression run after a clone into `/tmp` was refused, because clones left there outlived their trials: 44/44, $2.33 API equivalent, same model and access.
- 2026-12-25 · routing, same model and access: 9 of 10 cases of the new `trigger-evals.json`, 2 reps, with `add-project-skills` beside it. The miss is [update-project-skills-misses-an-agent-only-request](../../../docs/follow-ups/update-project-skills-misses-an-agent-only-request.md).
