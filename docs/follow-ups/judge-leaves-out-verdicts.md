# A judge answers one expectation and the finished trial is thrown away

**Symptom**: A finished trial ends in `errors.jsonl` with
`judge gave no verdict for expectations 1, 2`, and the runner has to run the
whole trial again.

**Observed evidence**: On 2026-12-23, judged by `claude-opus-5-5` through
`claude -p --json-schema` (Claude Code 2.1.348), 2 of 118 finished trials lost
their row this way. For one hand-written run of the `bracket-path` case it
happened on 4 of 5 calls: the answer held a verdict for expectation 0 and
nothing for 1 and 2.

**Suspected cause**: The schema asks for an array of verdicts without saying how
many, so an answer that stops after the first one is valid.

**What was tried**: `skill-evals/project-knowledge/grade.mjs` and
`skill-evals/resolve-follow-ups/regression/skill-regression-resolve-follow-ups/grade.mjs`
now set `minItems` and `maxItems` to the number of expectations. The same
hand-written runs then got every verdict on 6 of 6 calls. On 2026-12-24 the
shared `skill-evals/llm-evals/judge.mjs` lost 1 of 16 trials the same way and got
the same bounds. The other graders are unchanged.

**Proposed next step**: Give the verdict array the same two bounds in every
other judge under `skill-evals/` that passes `--json-schema`.
