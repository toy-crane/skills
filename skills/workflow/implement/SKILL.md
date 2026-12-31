---
name: implement
description: Implement or resume settled work from one selected spec folder as one handoff bundle. Use when the user provides a `docs/specs/SLUG/` folder and wants its settled spec completed in the current checkout with verification, one completed and triaged automated code review, a ready-for-review pull request brought through CI and review bots, and a runnable product handoff when the repository exposes one through a local server.
---

# Implement

Carry the maker's point of view through to the result. A result without one is
slop. A point of view has two parts:

- **Direction**: what this is for and what it gives up for that, in
  `PRODUCT.md`.
- **Taste**: what pulls the maker and what grates, which only shows when they
  react to a real result, in `DESIGN.md`.

Build what one settled spec says, show that it holds, and say where the result
departs from the direction and what you chose yourself.

This skill requires `shape-idea`, `tdd`, `llm-evals`, `prove-it-works`,
`project-knowledge`, `pr`, and `babysit-pr`. Before doing any work, confirm
each one is installed. When one is missing, stop and report it with its install
command, `npx skills@latest add toy-crane/skills --skill <name>`, using the
project's package manager runner where it pins one.

## Take one spec folder

Each run builds one `docs/specs/<slug>/` folder. When several are named, ask
which one. When its `spec.md` has a `Blocked by: docs/specs/<other>/` line and
that folder is still there, stop and report it: the folders were divided because
this work rests on the other one, and a folder is deleted when its work ships.

When the repository's `AGENTS.md` or `CLAUDE.md` has an `## Issue tracker`
section, read it and the document it links, and claim this folder's issue the
way they say before you write anything else. The `Issue: <tracker>:<id>` line
in `spec.md` names the issue; fetch it by that ID and never search by title.
Stop and report, without changing source, when the issue has an open blocker,
when the tracker or its convention cannot be read, or when the issue is already
in progress, even under the current account, unless the user asked to resume
it. A folder without the line goes ahead unclaimed, and `pr` creates its issue.

End every commit message with a `Spec-Folder: docs/specs/<slug>/` line, with or
without a tracker. `pr` and `merge` find the folder and its issue by it.

## Read what was settled

Before deciding how to build it, read:

- `spec.md` and every decision contract that it links or the change touches;
- `## Direction` in `PRODUCT.md`, and the look, rules, and reactions in
  `DESIGN.md`;
- every prototype or screen the spec names as approved. Open it and look at
  each state: a session that only listed the file shipped screens with approved
  parts missing.

A line marked `(agent's choice)` guides the work, but nobody has confirmed it,
so never report it as settled.

Where the spec goes against the direction or a rule in `DESIGN.md`, build the
spec, because it was approved for this work, and report the departure. When the
spec and an approved screen disagree, leave that part unbuilt, name both and
the exact point where they differ, and ask the user which one holds.

## Check before changing source

Compare the spec's assumptions, constraints, and acceptance criteria with the
current code and with the Git history since the spec folder's last commit, and
again when the checkout gains commits this run did not make. A stale spec found
halfway has cost all the work built on it.

When the difference would change an approved outcome, criterion, constraint, or
off-limits area, change no source. Invoke `shape-idea` with this one folder, the
stale point, and its evidence. It hands back the revised `spec.md`; read it
again before you go on.

When the spec lists items under `## Setup before implementation`, do what you
can of each, then check every done condition yourself, also when the user says
it is done. If any item is left, report all of them at once, each with what the
user has to do and the condition that shows it is done, and stop before
changing source. Never ask for, accept in chat, or print a secret value: the
user puts it where the product reads it, and you check its effect.

## Build and prove each outcome

Every acceptance criterion needs evidence that you saw after the code it speaks
of was written.

- Hand `tdd` the outcome, the criteria automated tests can prove, the approved
  references, and `spec.md`. It hands back the code, each new test with the
  failure it was seen to give, and the criteria no test could prove.
- Hand `llm-evals` every criterion about the quality of LLM output, and every
  change to a model call, a prompt, or a skill's or agent's instructions even
  when no criterion mentions quality, because a test with a mocked model proves
  only the code around it. Include `spec.md`. It hands back the scores and where
  the eval lives; an unmet criterion stays open. When the change touches
  behavior that the project's regression suite guards, run that suite too.
- Invoke `prove-it-works` with the criteria, the approved screens and states,
  and every platform the result claims. It hands back what it saw for each
  criterion, what it tried in order to break the behavior next to the change,
  and what it could not check. Each approved screen is compared with the
  running one in the same state and at the same size.

A criterion without that evidence keeps the work incomplete: say where checking
stopped and what it needs. A criterion the spec marks for a person to judge is
not yours to pass: show its screen or result, and let it hold up nothing else.

When you learn that an approved outcome, criterion, constraint, or off-limits
area cannot be kept, do not lower it or put something else in its place. Stop
that part and what depends on it, and put the decision to the user with the
evidence.

Look, wording, and states that nothing settled are yours to choose, in keeping
with the direction and `DESIGN.md`. Note each one as you choose it, because the
report names them.

## Change an end-to-end test only for a journey the spec changes

The spec's `## Journey changes` section lists the journeys that are added,
changed, or removed. A spec without the section changes none.

- Write an end-to-end test for each added journey and see it fail without the
  feature.
- Edit or delete an existing journey's test only when the section names that
  journey as changed or removed. When any other existing test fails, fix the
  implementation.
- When the approved behavior and such a test cannot both hold, leave the test
  as it is, stop, and show the user the two that conflict.
- An approved change to something a test looks for, such as a button's name,
  may change how the test finds it, never its steps or expected results.

## Record what the next session would meet again

Each time you get past an obstacle, such as a command that fails until
something is done by hand, ask whether its cause is still in the repository:
the next session would stop at the same place. Remove the cause when the spec's
scope allows it. Route one that stays, a workaround whose root cause remains
open, or an out-of-scope defect you have evidence for through
`project-knowledge` when you find it, with the symptom, the evidence, the
suspected cause, what you tried, and the next step. It hands back the path of
the follow-up file.

## Review the whole diff once

When every outcome is proven and the repository's full checks pass, get one
automated code review of the whole diff against the spec. Name the reviewer's
mode, because one given no mode may reuse the last: `code-review medium` in
Claude Code, or a deeper mode you can invoke when the change carries more risk
than the checks cover. Give it the spec, the linked decisions, and the evidence
so far.

The review counts only when it finished on this diff and returned findings or
said there are none. Findings about files this change does not have mean it
read something else; point it at the right diff and run it again. Only the user
can waive the review. Until it has finished or been waived, the work is not
complete: report what is proven, what blocked the review, and what it needs.

Then settle each finding, and each problem `prove-it-works` hands back, the
same way:

- Repair it only when it breaks an acceptance criterion or you reproduced it on
  a path ordinary use reaches. Repair the case you reproduced and no more.
  Prefer deleting code or narrowing a condition; add a helper, option, cache,
  or lock only when nothing smaller fixes that case.
- Leave the rest unrepaired and account for it in the report: other paths it
  might reach, rare inputs, small performance differences, and style. When the
  spec or a decision already rules a finding out, name the line.
- Where you disagree, show what settles it: the file and line, a test, or the
  output of running the case.
- A real consequence the spec leaves open, such as a security trade-off, is the
  user's decision. Report it as one.

After the repairs, read the whole diff of the work against the spec again, not
only the repairs, remove code that no criterion or named reason needs, whoever
added it, and rerun the checks these changes affect. Do not send the diff
through the reviewer again, even for the repairs: repeated reviews kept raising
settled points and never reached zero.

## Prove the revision you hand over

After the review and its repairs, invoke `prove-it-works` once more on the final
revision with the changed flow, every platform the result claims, and a journey
from `PRODUCT.md`: each listed key journey the change touches, or the one
closest to the core loop when it touches none, because this check also catches
what the change was not supposed to affect. Without a list, derive one journey
from the core loop. With neither, report the missing coverage instead of
inventing a journey. A repair made after this, by you or by `babysit-pr`, needs
this check again but no second review.

## Report the result

The user judges the work from the report and the pull request body, without
running the product. Give each acceptance criterion with its evidence, what you
tried in order to break the change, the review's result or its waiver, what is
still open, and the path of every follow-up.

For a screen change, hand `pr` the captures you made while proving it, at every
size and platform the change affects, and send them into the conversation too
when the session can send files; otherwise point to the body. A local path or a
`localhost` address shows nothing on another device.

Near the top of the body goes what only a person can settle: the screen or
result of every criterion marked for a person, and, for each existing
end-to-end test you edited or deleted, the journey, its expected result before
and after, and the sentence of the spec that allows it.

End both the report and the body with these two points, briefly, and write
"none" where there is none:

- **Departs from the direction**: where the result goes against the direction
  in `PRODUCT.md` or a rule in `DESIGN.md`, and why.
- **Chosen by the agent**: the look, wording, and states a user will meet that
  nothing settled and you decided, with the wording quoted.

## Open the pull request and hand over

When all of the above holds, invoke `pr` with the evidence and the report for
its body; it hands back the pull request's URL. Then invoke `babysit-pr` with
that pull request; it answers CI and review bots and hands back ready or needs a
person, with what it fixed, declined, and left. Never open a draft and never
merge.

Open no pull request when the work is incomplete or blocked, when the user asked
for none, or when the repository has no GitHub remote, and say which it was.

When the repository can serve the result locally, run it, check the changed
routes, and leave it running without disturbing the servers of other checkouts.
The final message leads with the evidence and what needs the user's judgment,
then gives the pull request with its state and the address as an optional way
to click through, and ends with the two points above.

## When no person is present

When the invoking skill says that no person is present, skip the local server.
Ask the user anything through the harness's question tool, not as chat text, and
pass the same signal to `babysit-pr`. A run that opens no pull request for its
work still publishes the follow-up files it wrote, in a pull request that holds
only them and stays unmerged.
