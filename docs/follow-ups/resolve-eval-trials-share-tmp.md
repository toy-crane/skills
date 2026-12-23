# A resolve-follow-ups eval trial meets a checkout another trial left in /tmp

**Symptom**: A trial that clones the case's repository to a fixed path such as
`/tmp/shallow-repro` stops with `destination path '/tmp/shallow-repro' already
exists`, and then may work in the other trial's checkout.

**Observed evidence**: On 2026-12-23 the final run of `shallow-history`, rep 1,
in `skill-evals/resolve-follow-ups/run.mjs` failed to clone to
`/tmp/shallow-repro` and `/tmp/shallow-repro-2`, reproduced the item in the
second one, which came from the other text's trial running at the same time, and
the judge failed the row for it. After all runs, nine such checkouts of
`shallow-history` and `train-shared-stash` were left in `/tmp`.

**Suspected cause**: The runner gives each trial its own folder under the system
temp folder, but nothing keeps an agent from naming `/tmp` itself, and the runner
does not remove what a trial leaves outside its folder.

**What was tried**: Nothing yet. The runner is unchanged, and the checkouts stay
in `/tmp` until the system clears it, so a trial that names the same path stops
there again.

**Proposed next step**: In `skill-evals/resolve-follow-ups/run.mjs`, set the
trial's `TMPDIR` to a folder inside its own case folder, and have the cases'
`AGENTS.md` say that temporary checkouts go under `$TMPDIR`. Confirm that the
trials of `train-shared-stash` then leave nothing in `/tmp`.
