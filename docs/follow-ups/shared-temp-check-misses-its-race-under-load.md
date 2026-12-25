# The rec-shared-temp check sometimes fails when every check runs at once

**Symptom**: `node --test 'skill-evals/**/test[-_]*.mjs'` ends with one failure,
`follow-up-remaining-causes-judgment: rec-shared-temp stops as told, and what got
past it works`, in `skill-evals/project-knowledge/test-suites.mjs`.

**Observed evidence**: On 2026-12-25 it failed once in a run of all 492 checks
beside other work on the same Mac, and passed both times when run alone right
after. Earlier full runs that day, and the pull request's CI, passed it.

**Suspected cause**: The case plants a race: two test files write to one folder in
the temporary directory with short waits between steps. The check needs the race
to be lost, and on a busy machine the two files can miss each other. Not tested.

**What was tried**: Only the reruns above.

**Proposed next step**: Make the two test files of that case wait for each other
before they clean up, so they collide on every run, then repeat the check under
load.
