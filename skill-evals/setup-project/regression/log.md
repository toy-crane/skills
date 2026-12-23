# setup-project regression log

`node skill-evals/setup-project/run.mjs --variant <label> --access api` runs the suite at its
recorded reps (agent claude-opus-5-5, judge claude-sonnet-5-5, key from the repository's
`.env.local`) and updates `cell-history.json`; `--no-skill` runs the same cases without
setup-project and leaves the history alone.

- 2026-12-16 · [docs/specs/setup-project/](https://github.com/toy-crane/skills/tree/68e72af8d053ffe3422bb4a5dfd80c16f8538082/docs/specs/setup-project) criterion 10 · held-out cases passing both of 2 reps:
  baseline (no setup-project) 0/6, final v2 5/6 (trials 0/12 → 11/12); train 0/4 → 4/4 ·
  noise floor ±29 points on held-out (6 cases × 2 reps) · claude-opus-5-5, judge
  claude-sonnet-5-5 · skill commit b5d9bd5 · graduated 9 cases (39 upper-tier,
  7 lower-tier cells). Known failure: swiftui-macos (rep 1 hid the failing assertion
  behind a `grep` filter, so the red run was not visible). Environment: this runner has no
  screen-recording permission, so windowed apps were verified by launch plus off-screen render.
