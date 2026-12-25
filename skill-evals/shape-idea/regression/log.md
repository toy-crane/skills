# shape-idea regression log

Each line records one graduated criterion: date, criterion, baseline and final
scores, noise floor, model, and commit. Rerun the suite with
`node skill-evals/run.mjs --skill shape-idea --suite journeys-and-checks --variant <label> --model claude-sonnet-5-6 --access subscription --trial-usd 4 --timeout-s 1200 --max-usd <n>`;
`skill-evals/prove-it-works/test-suites.mjs` checks its grader. How a change is
divided into folders is scored in `skill-evals/shape-idea/division/`.

- 2026-12-25 · `journeys-and-checks` (journey changes are settled with the user and written in every spec; a missing means of checking is prepared or built; what only a person can judge is marked) · 2/12 rows with the earlier text → 11/12, 5/6 cases · noise floor ±29 points · agent `claude-sonnet-5-6`, judge `claude-opus-5-5`, 2 reps, subscription · SKILL.md sha `dd53f4f9ece8` · 5 cases graduated. Known failure the user accepted: `agent-can-check` 1/2, where a spec also moved the shown order dates to another time zone unasked, in `docs/follow-ups/shape-idea-changes-shown-dates-unasked.md`. Its text changed twice after failures were read, so the score on that case is not held out.
- 2026-12-25 · `division` rerun, because the text it measures changed · held-out and regression sets together 24/26 → 26/26 · agent `claude-opus-5-5`, judge `claude-sonnet-5-5`, subscription.
