# Eval runners lose a trial in which the agent writes an app's verify file

**Symptom**: A trial of `resolve-follow-ups` ends unscored with `file writes
denied: .../.claude/skills/verify/SKILL.md`, and a rerun can end the same way.

**Observed evidence**: On 2026-12-25, nine trials ended this way in the
suites `skill-regression-resolve-follow-ups`,
`follow-up-remaining-causes-resolve`, `unattended-follow-ups-asking`, and
`unattended-follow-ups-delivery`. Reruns filled five; `month-typed-short` and
`unknown-command` each lost one repetition for good after two tries.

**Suspected cause**: The skill now calls `prove-it-works`, which writes the
`verify` file of an app that has none. The runner starts trials with
`--permission-mode acceptEdits`, which refuses every write under `.claude/`, and
`answerProblem` in `skill-evals/trial.mjs` treats a refused write as a harness
error. The runners of `implement`, `triage-issues`, `merge`, `babysit-pr`, and
`project-knowledge` start trials the same way.

**What was tried**: The suites that grade the verify file run on
`skill-evals/run.mjs` with `permission = 'auto'`, where each such write is
reviewed and goes through. The older runners were left as they are, so that their
scores before and after this change were taken under the same conditions.

**Proposed next step**: Start trials in auto mode in those runners too, and take
their next scores as a new starting point instead of comparing them with older
ones.
