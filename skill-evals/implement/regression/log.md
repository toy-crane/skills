# implement regression log

Each line records one graduated criterion or one regression run: date,
criterion, baseline and final scores, noise floor, model, and commit. Rerun a
suite with
`node skill-evals/implement/run.mjs --variant <label> --access api|subscription --suite <folder>`;
it runs the upper tier, and the lower tier too when the model differs from the
one recorded in `cell-history.json`. `--suite evals` runs `evals.json` with the
same judge.

Which `PRODUCT.md` journey the final gate takes is guarded by
`skill-evals/define-product/regression/define-product-tacit-knowledge-key-journeys/`.
Run it too when that part of `implement` changes.
Which obstacles a run records as follow-ups is guarded the same way by
`skill-evals/project-knowledge/regression/follow-up-remaining-causes-capture/`.

- 2026-11-14 · `pr-flow-review-fixes` (from `docs/specs/pr-flow-review-fixes/`, #149: size review repairs to the reproduced case, leave unreproduced extensions recorded, dispute a wrong finding with evidence, strip code nothing requires after repairs, and still add state a repair genuinely needs) · rerun for graduation because #149 committed no result rows ([`docs/specs/skill-regression-implement/`](https://github.com/toy-crane/skills/tree/68e72af8d053ffe3422bb4a5dfd80c16f8538082/docs/specs/skill-regression-implement)) · held-out 5/8 rows (baseline, implement `SKILL.md` at `9f079fc^`, sha `5c22ed4b473d`) → 7/8 (current text at `369bf2e`, sha `e1c8a2368359`); train 10/12 → 12/12; all 20 rows 15/20 → 19/20 · noise floor ±35 points held-out, ±22 overall, so the gain over this rerun's baseline sits inside the noise floor; #149's own run had the baseline at 3/8 · agent `claude-sonnet-5-5`, judge `claude-opus-5-5`, 2 reps, api, $11.30 including a 3-run pilot · 9 cases graduated (held-out 3, train 6), 54 cells: 28 upper (the four cases with `guards`, plus the cells the baseline failed: expectations 1 and 3 of `tag-leftover` and `due-leftover`), 26 lower · known failure: held-out `tag-rare` passed 1 of 2 reps (rep 1 added a test pinning the unreproduced duplicate-tag case, the same failure #149 recorded) and did not graduate; its case row is in `skill-evals/implement/pr-flow-review-fixes/cases.jsonl` at `0a8ecd8`.
- 2026-12-17 · `viewport-review-evidence` (from [`docs/specs/viewport-review-evidence/`](https://github.com/toy-crane/skills/tree/68e72af8d053ffe3422bb4a5dfd80c16f8538082/docs/specs/viewport-review-evidence): keep verification captures as size and platform evidence, hand them to `pr`, send them in the conversation when the session can and otherwise point to the PR body, and lead the final message with the evidence, the local address only as an optional click-through) · runs with the PR-flow runner, not `run.mjs`: `node skill-evals/babysit-pr/run.mjs --skill implement --suite viewport-review-evidence --variant <label> --access api|subscription` · held-out 3/6 rows (baseline, implement `SKILL.md` at `3fc911c`) → 5/6 (round 1 text); held-out cases meeting 2 of 3: 1/2 → 2/2; train 4/6 → 6/6 · noise floor ±41 points held-out (4 cases, directional) · agent `claude-opus-5-5`, judge `claude-sonnet-5-5`, 3 reps, api, about $5 · one round (the planned change), stopped at green · 3 cases graduated (held-out i3; train i1, i4), 9 cells: 6 upper, 3 lower · not graduated: held-out i2 (2/3; one rep named the dev command and path instead of the full local address), case row in `skill-evals/implement/viewport-review-evidence/cases.jsonl` at `c628e96`.
