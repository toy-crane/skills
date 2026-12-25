# Ten skills have behavior eval cases that no graded suite holds

**Symptom**: A change to one of these skills has no regression suite to run, so
nothing reports a behavior it broke. Their cases in `skill-evals/<name>/evals.json`
are read by hand or run once.

**Observed evidence**: On 2026-12-25, these skills had an `evals.json` and no
`regression/` folder, 103 cases in all: `add-stack-context` (7), `babysit-specs`
(10), `build-prototype` (22), `expo-dev-loop` (3), `expo-smoke-test` (4),
`maintain-project-context` (14), `setup-issue-tracker` (4), `shape-idea` (28),
`tdd` (5), and `update-project-skills` (6). `shape-idea/division/run.mjs` and
`tdd/compare/run.mjs` measure one behavior each and do not read `evals.json`.
The other skills with an `evals.json` have a graded suite.

**Suspected cause**: The cases came before any runner did, as a written
specification of expected behavior. Suites were then added one skill at a time,
when a skill changed.

**What was tried**: `claude plugin eval` scored one converted case on 2026-11-09,
but it compares with no plugin instead of the previous skill text and takes no
fixture folders. `skill-evals/run.mjs` now runs a suite for any skill, with the
companion skills, fake commands, and judge the suite asks for, so a new suite
needs no runner of its own.

**Proposed next step**: Build the suites that `docs/specs/skill-evals-missing-suites/`
lists on `skill-evals/run.mjs`, then list here only the skills it leaves out.
