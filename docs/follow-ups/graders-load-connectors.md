# A grader loads the machine's connectors and one call draws dollars

**Symptom**: A judge call that normally draws about $0.13 of API-equivalent
usage draws over $6, with roughly 770,000 cache-creation tokens in its second
request.

**Observed evidence**: On 2026-12-24, 2 of 20 judge calls through
`skill-evals/llm-evals/judge.mjs` (`claude-opus-5-5`, Claude Code 2.1.353, a
signed-in account with connectors) recorded 781,364 and 788,716 cache-creation
tokens and $6.29 and $6.34. In both session files the first structured answer was
rejected for holding one verdict instead of four, and the retry carried a
2 MB `deferred_tools_delta` attachment naming the account's connector tools.

**Cause**: The call passed `--tools ""` and `--setting-sources project` but not
`--strict-mcp-config`. Connectors finish loading after the first request, so
only a call that makes a second one pays for them. Bounding the verdict array,
which `judge-leaves-out-verdicts.md` proposes for every judge, causes such a
second request whenever the first answer is short.

**What was tried**: `skill-evals/llm-evals/judge.mjs` now passes `--safe-mode`
and `--strict-mcp-config` and runs in an empty folder, and
`skill-evals/llm-evals/run.mjs` passes `--strict-mcp-config`, as do
`skill-evals/implement/run.mjs` and its `pr-flow-review-fixes` grader. The other
runners and graders are unchanged.

**Proposed next step**: Pass `--strict-mcp-config` in every other `claude -p`
call under `skill-evals/`; on 2026-12-24, 21 files still passed
`--setting-sources` without it. Do `skill-evals/project-knowledge/grade.mjs` and
`skill-evals/resolve-follow-ups/regression/skill-regression-resolve-follow-ups/grade.mjs`
first, because they already bound the array.
