# commit regression log

Each line records one graduated criterion: date, criterion, baseline and final
scores, noise floor, model, and commit. Rerun the suite with
`node skill-evals/run.mjs --skill commit --suite commit --variant <label> --access api|subscription --max-usd <n> --reps 2`;
`node --test skill-evals/commit/test-grade.mjs` checks the grader itself.

- 2026-12-24 · `commit` (the right changes in the right commits, what should stay out left alone, the message format and language the repository's history shares, and the user told what they need to know) · 12/15 rows (baseline, SKILL.md sha `f5125da71848`, 1 rep) → 30/30 rows, 15/15 cases (v2, 2 reps) · noise floor not measured: the baseline ran once · agent `claude-sonnet-5-5`, code grader, subscription, $3.56 API equivalent for every variant · SKILL.md sha `07597d7862d3`, skill commit `3e73fcb` · 15 cases graduated, 23 cells upper and 52 lower. The baseline used Conventional Commits on all three histories with another shared format. v1, which asked for the shared format and language, scored 23/25: both misses wrote Korean messages on an English history without reading the log, so v2 reads the log first. The language check was added after v1 ran, and v0 and v1 were regraded with it. Rewriting an already pushed commit when the user asks to add to it, and saying afterwards that a force push is needed, was accepted by the user as it is.
