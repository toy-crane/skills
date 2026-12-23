# A new commit on a pull request gets no Codex review gate check

**Symptom**: After a push, a pull request shows only `plugin-manifest` and
GitHub calls it clean, although Codex has not reviewed the new commit. The
`codex-review-gate` check appears only after Codex edits its summary comment.

**Observed evidence**: On 2026-12-23, `gh pr checks 180` listed only
`plugin-manifest` for commit `9d78974`, with the merge state `CLEAN`, while
Codex's summary still named the commit before it. All 25 runs that
`pull_request_target` started of `.github/workflows/codex-review-gate.yml` since
2026-12-03 ended in `startup_failure` without a job; the last one that worked
was on 2026-11-20. Their page says: "GitHub restricts `pull_request_target` on
public repositories by default. To allow the event trigger, configure an Actions
policy." Runs started by `issue_comment` still succeed.

**Suspected cause**: GitHub's default event policy for public repositories now
blocks the trigger that publishes the check when a pull request opens or gains a
commit. The workflow file has not changed since 2026-10-02.

**What was tried**: Nothing was changed. The gate was only read while another
pull request waited for its review.

**Proposed next step**: In `.github/workflows/codex-review-gate.yml`, replace
the `pull_request_target` trigger with `workflow_run` on the `Plugin manifest`
workflow, which also runs the default branch's copy of the file, and take the
pull request from that run's head commit. Confirm first that the default policy
lets `workflow_run` through and that the check lands on the current head.
