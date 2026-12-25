# The shared eval runner times out a trial that has already answered

**Symptom**: When the agent of a trial leaves a background process running, such
as a dev server, Claude Code stays open after the final answer. The trial then
waits for its whole time limit, is recorded as `timeout`, and is never graded,
so a rerun pays for the same work again.

**Observed evidence**: On 2026-12-25, both no-skill trials of `ship-to-merge`
and `ci-needs-a-secret` in `skill-evals/self-ship/regression/self-ship/` ended
as `timeout: turn 1` after 1,800 seconds. Their streams hold a `result` event
with subtype `success` after about three minutes, and nothing after it until the
runner stopped the process, when Claude Code reported the background task
`PORT=4317 node src/server.js` as killed. Earlier runs of the same two cases
ended after 952 and 1,785 seconds, once the server had been stopped. The runs
with the skill were not affected, because no person is present there and the
skill starts no server to hand over.

**Suspected cause**: `runAgent` in `skill-evals/trial.mjs` settles only when the
process closes or the limit passes. A `result` event alone cannot end the trial,
because a run that waits for a background watcher ends a turn and wakes again.

**What was tried**: The two trials were graded from the workspaces and streams
they left, without running the agent again. That was a one-time script.

**Proposed next step**: In `runAgent`, settle a trial once its last `result`
event is a success and no further event arrives for a few minutes, then end the
process group it started. Prove it with a fake `claude` that answers and stays
open, beside one that answers, waits, and answers again.
