# Two skills have behavior eval cases that no graded suite holds

**Symptom**: A change to one of these skills has no regression suite to run, so
nothing reports a behavior it broke. Their cases in `skill-evals/<name>/evals.json`
are read by hand or run once.

**Observed evidence**: On 2026-12-25, these skills had an `evals.json` and no
`regression/` folder: `expo-dev-loop` and `expo-smoke-test`. The other skills with
an `evals.json` have a graded suite.

**Suspected cause**: The cases came before any runner did, as a written
specification of expected behavior. Suites were then added one skill at a time,
when a skill changed.

**What was tried**: Eight more skills got a suite on `skill-evals/run.mjs` on
2026-12-25. These two were left out because their texts may still change.

**Proposed next step**: Wait until it is settled whether they merge into
`prove-it-works`; if they stay, build a suite on a fake `agent-device` that covers
when to rebuild, resetting a device safely, and checking each platform.
