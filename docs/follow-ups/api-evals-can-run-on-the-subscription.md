# An eval started with `--access api` can run on the subscription

**Symptom**: A skill eval started with `--access api` finishes normally while
the Claude subscription, not the API key, serves it. Nothing in its output or
its rows says so.

**Observed evidence**: On 2026-12-23, `GET /v1/models` answered 401 to the
`ANTHROPIC_API_KEY` in use, yet 8 of 8 trials started with `--access api` from
a Claude desktop session succeeded, 1 of them through
`skill-evals/resolve-follow-ups/run.mjs`. Every stream said
`apiKeySource: ANTHROPIC_API_KEY`, and every stream also carried a
`rate_limit_event` metered by `five_hour`, a subscription limit. Claude Code
2.1.348 on macOS.

**Suspected cause**: 16 runners under `skill-evals/` accept a trial when its
stream reports `apiKeySource: ANTHROPIC_API_KEY`, which does not show what
served it. `scripts/run-claude-trigger-evals.sh` checks nothing. The way to the
login is suspected to be the launching session's variables or the machine's own
login; the two were not told apart.

**What was tried**: `skill-evals/api-access.mjs` asks the key first, keeps the
session's variables and the machine's settings folder from the child, and
recognizes a subscription's limit in the stream.
`skill-evals/project-knowledge/run.mjs` and
`skill-evals/review-sessions/run.mjs` use it. The other runners and the trigger
script are unchanged.

**Proposed next step**: Make each of the 16 runners build its API environment,
check the key, and reject a subscription-metered trial through
`skill-evals/api-access.mjs`, the way `skill-evals/project-knowledge/run.mjs`
does. Give `scripts/run-claude-trigger-evals.sh` an access choice that goes
through the same check, and have `skill-evals/test-api-access.mjs` drive every
runner.
