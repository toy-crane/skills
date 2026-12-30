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
- 2026-12-25 · `means-of-checking` (every app gets static checks, tests, and a run with test data, and a verify file that a new session can work from; an app that did not start gets none) · runs with `node skill-evals/run.mjs --skill setup-project --suite means-of-checking --variant <label> --model claude-sonnet-5-6 --access subscription --trial-usd 10 --timeout-s 2400 --max-usd <n>` · 2/8 rows with the earlier text → 8/8, 4/4 cases · noise floor ±35 points · agent `claude-sonnet-5-6`, judge `claude-opus-5-5`, 2 reps, subscription · 4 cases graduated. A first wording left a verify file for an app that never started, 2 of 2 runs.
- 2026-12-25 · regression run before and after `prove-it-works` took over using the running app: every app now gets three means of checking · `setup-project` 17/18 → 18/18 rows · agent `claude-opus-5-5`, judge `claude-sonnet-5-5` · upper tier, subscription; only the after runs are in the cell history.
- 2026-12-30 · `named-look` (a look the user names, the tool's own included, is recorded in `DESIGN.md`; without one the report says that the tool's default was chosen by nobody, and no question about it is asked) · 8/8 rows, 4 runs per case · no baseline: the earlier text had none of this · agent `claude-sonnet-5-6`, judge `claude-opus-5-5`, subscription, $6.01 API equivalent · SKILL.md sha `f98211da858a` · 2 cases graduated, 4 cells, all upper. Runs with the `means-of-checking` command and `--suite named-look`. An earlier wording recorded a named look in 2 of 3 runs, before the report had to name the line of `DESIGN.md`. That the report also calls a named look the user's choice held in 3 of 4 runs and stayed out.
- 2026-12-30 · `setup-project` and `means-of-checking` rerun after the skill began to require `project-knowledge` · 17/18 and 6/6 rows, upper tier · subscription, `setup-project` on `claude-opus-5-5` with judge `claude-sonnet-5-5` before the last change to the report line, `means-of-checking` on `claude-sonnet-5-6` with judge `claude-opus-5-5`. The miss is `rust-cli`, a command line tool without a look: one report gave no agent-context outcome for one of its libraries.
