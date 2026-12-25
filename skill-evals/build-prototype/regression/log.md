# build-prototype regression log

Each line records one graduated criterion: date, criterion, baseline and final
scores, noise floor, model, and commit. Rerun the suite with
`node skill-evals/run.mjs --skill build-prototype --suite build-prototype --variant <label> --model claude-sonnet-5-6 --access subscription --trial-usd 6 --timeout-s 1800 --max-usd <n>`;
add `--known-failures` for the cases that did not graduate.
`node --test skill-evals/build-prototype/test-grade.mjs` checks the grader itself.
Whether a prototype looks good is not scored: a person looks at it. Case 21 of
`evals.json` takes several turns and is run by hand, as [its guide](../README.md) says.

- 2026-12-25 · `build-prototype` (one HTML file holds every requested screen and loads nothing from outside; nothing is written under `docs/specs/` before approval, and the approved surface is recorded there, whole, with its spec) · whole set, too small to split: 1/6 rows, 15/27 checks (no skill, once) → 9/12 rows, 51/54 checks (twice) · noise floor ±29 points · agent `claude-sonnet-5-6`, judge `claude-opus-5-5`, subscription, $11.05 API equivalent with the dropped cases · SKILL.md sha `7ea7b8315f48` · 4 of 6 cases graduated, 18 cells: 13 upper, 5 lower. Two more cases expected a command line and a terminal dashboard to be turned away. They were scored and then dropped, because the owner decided that a terminal dashboard is a screen this skill may show. After the first repetition was read, a page that keeps its script or styles in another file stopped counting as one file, and code reviews closed more outcomes the grader let through. The kept runs were checked again without a model each time: three baseline marks changed, and none with the skill. Known failures: `real-api` 0/2 and `cdn-page` 1/2, see `docs/follow-ups/build-prototype-loads-from-the-network-when-asked.md`.
- 2026-12-25 · routing, first cases for this skill · 10/11, 2 runs each beside eight other skills; a twelfth case, which wanted a request about terminal output left alone, passed and was dropped with the two above · agent `claude-sonnet-5-6`, subscription. The command is in [shape-idea's log](../../shape-idea/regression/log.md). The miss called no skill in three of three runs; the one that was read began by listing the project's files, see `docs/follow-ups/trigger-evals-count-a-first-look-as-a-miss.md`.
