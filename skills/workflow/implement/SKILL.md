---
name: implement
description: Implement or resume settled work from one selected spec folder as one handoff bundle. Use when the user provides a `docs/specs/SLUG/` folder and wants its settled spec completed in the current checkout with verification, one completed and triaged automated code review, a ready-for-review pull request brought through CI and review bots, and a runnable product handoff when the repository exposes one through a local server.
---

# Implement

This skill requires `tdd`, `llm-evals`, `prove-it-works`, `babysit-specs`,
`project-knowledge`, `pr`, and `babysit-pr`. Before
doing any work, confirm each one is installed. When one is missing, stop and
report it with its install command,
`npx skills@latest add toy-crane/skills --skill <name>`, using the project's
package manager runner where it pins one.

## Claim the folder when a tracker coordinates it

The input is always one spec folder. When the repository's `AGENTS.md` or
`CLAUDE.md` carries an `## Issue tracker` section, read and follow it and the
document it links before finding this folder's issue. An
`Issue: <tracker>:<id>` line in `spec.md` names the folder's one issue; fetch
it by that ID and never search the tracker by title. Claiming is the first
write of the run, ahead of source or spec edits. Check the convention's
active-work signal before claiming: an issue already in progress requires the
user's explicit request to resume, even when its assignee is the current
account. Assign eligible work to the current tracker account and apply the
convention's active state. Stop without changing source and report another
account's claim, open blockers, an unreadable linked convention, or an
unavailable tracker tool; continue unclaimed only on explicit user instruction.
A folder without an `Issue:` line proceeds unclaimed; the PR that carries it
creates its issue. Without the section, nothing here applies.

End every commit's message with a `Spec-Folder: docs/specs/<slug>/` trailer so
the pull request that follows can find the folder and close its issue; this trailer is
repository information and is written whether or not a tracker exists.

## Load the current handoff

Treat the selected spec folder as one handoff bundle anchored by `spec.md`.
Each run takes exactly one folder; when several are named, ask which one to
run, because the order of folders belongs to whoever starts each run. Before
deriving an implementation approach or changing source, identify and load its
current required sources: the spec; project decision contracts it explicitly
links, plus any other current decision contract implicated by repository
evidence; and every prototype, screen, state, or other reference artifact that
the spec identifies as an approved or selected implementation reference. Read
textual sources and render or otherwise inspect visual artifacts so their operative
content is available before work starts. Presence in the folder alone does not
establish approval. An approved visual reference is a required, complementary
contract for the concrete screens and states it covers; explicit product
contracts retain their stated meaning. If required sources disagree, preserve
them, record the exact sources and affected behavior or screen-state coordinate,
and keep that outcome and its dependents blocked for shaping instead of choosing
a winner.

Before selecting or starting each outcome, and again after an interruption,
reconstruct current truth from the required handoff sources, code, Git state and
current diff, and verification evidence. Repository evidence outranks
remembered conversation; rerun verification that predates the relevant code.
Preserve completed outcomes whose current evidence still passes, and confirm
ownership before absorbing ambiguous dirty changes. Then implement `spec.md`
directly, one outcome at a time.

Before the first source change, check the spec against what the repository
has done since. Compare its assumptions, settled constraints, and acceptance
criteria with the current code and the Git history since the spec folder's
last commit. Check again before the next outcome only when the checkout has
gained commits this run did not make, such as after a resume, pull, or rebase.
A mismatch that would change an approved outcome, acceptance criterion,
off-limits area, or other product constraint stops that outcome before any
source change: name the stale point and its evidence, then route it to
`babysit-specs` for this spec folder alone, handing it the stale point and its
evidence; it hands back the revised `spec.md`, which this run reloads before
continuing. Naming the folder keeps the revision on the selected work unit;
you still
never read a sibling spec folder. A stale spec caught here
costs nothing, while the same discovery made mid-implementation discards work
already done.

Derive only the active outcome's technical approach just in time. An outcome
boundary requires this reload; it does not by itself require a new session,
worker, or reviewer. Keep the spec folder as the single handoff instead of
adding a roadmap, execution ledger, durable implementation plan, or run-state
file.

## Finish outside setup before changing source

When `spec.md` lists items under `## Setup before implementation`, finish them
after any claim and before the first source change. Do what you can of each
item yourself within your current tools and authority, then check every done
condition. If any item remains, report every remaining item at once, with what
is left for the user and its done condition, and stop without changing source.
Resume when the user says they are done and every condition passes; ask the
user to confirm a condition only when you cannot observe it yourself. Never ask
for, accept in chat, or print a secret value: the user places it where the
product reads it, and you check the condition through its observable effect or
the user's confirmation. A `None.` section or a spec without the section needs
nothing here.

## Implement and reconcile one outcome

Map every acceptance criterion of the active outcome to at least one check: an
automated test, an eval, runtime evidence, or a combination. A criterion about
the quality of LLM output that varies run to run, including a skill's or
agent's behavior, maps to an eval: a mocked model call proves only the code
around it. An outcome that adds or changes a model call, a prompt, or a skill's
or agent's instructions owes an eval even when no criterion names the quality of
its output. Hand `llm-evals` the criterion with its case source, and its metric
and held-out target when the spec has them, or the changed behavior when no
criterion covers it, with the active outcome and `spec.md` as design context. It
hands back the behavior change, the criteria the user agreed to, what was seen
against them, any baseline and final scores with their noise floor, and where
the eval lives; an unmet criterion or unreached target comes back with its
failures, and stays incomplete. Report that result as the criterion's
evidence. When the project holds a regression suite and this change
touches the behavior it guards, run that suite's upper tier, and its lower
tier too when the model the product runs on differs from the one that tier
last ran on, and report the result as evidence beside the criterion's own
checks; the eval root named in the
project's agent instructions says where it lives, or the folder its existing
evals sit in when the instructions name none, and a project holding no suite
needs nothing here. Behavior in the running product
still owes runtime evidence when a test also proves it. Hand the `tdd` skill
the active outcome, the criteria to prove by automated tests, the approved
references that apply to it, and `spec.md` as design context; the handoff does
not authorize later outcomes. `tdd` selects the
public test seams and hands back the code change, each new test tied to its
criterion or named reason with the failing assertion it was seen to produce,
and any handed criterion it could not prove automatically with the reason.
Cover those through runtime evidence or keep them incomplete. A criterion the
spec marks for a person to judge is not yours to pass: bring its screen or
result to the point where a person can judge it, and let that open judgment
hold up nothing else.
Resolve technical uncertainty through repository evidence;
ask the user only when expected behavior remains unclear or proceeding would
change the agreed product contract.

Then invoke `prove-it-works` with what this outcome changed: its acceptance
criteria, the approved screens and states that apply, within their stated
limits, and every platform the result claims. It uses the running product and
hands back the evidence for each criterion, each thing it did to break the
behavior next to the change with what happened, and what it could not check.
Triage what it finds by the same rules as whole-diff review findings below,
report any behavior the spec leaves open as a decision the user owns, and
invoke it again after a repair. A criterion it could not check keeps the
outcome incomplete, with the exact point where it stopped and what it needs;
builds, type checks, tests, and code inspection do not replace that evidence.

Complete the outcome and its acceptance criteria with focused verification.
Before marking it complete or starting dependent work, reconcile the observed
behavior with every required handoff source and applicable acceptance or
reference criterion.

For a verified discovery that preserves the product contract, correct the
active outcome's disposable technical approach and any recorded technical
assumption, and let it inform the approach of later outcomes when you derive
them. Where commits are expected, commit each verified outcome's code and tests
together. Reconciliation adds no review pass.

## Change end-to-end tests only where the spec changes a journey

The spec's `## Journey changes` section says which of the things a user can do
are added, changed, or removed; a spec without the section changes none.

- Write an end-to-end test for each added journey and see it fail while the
  feature is missing. When the behavior already exists, break it to see the
  test fail.
- Edit or delete an existing journey's test only when the section names that
  journey as changed or removed.
- When any other existing end-to-end test fails, fix the implementation. When
  the approved behavior and that test cannot both hold, leave the test as it
  is, stop, and show the user the two that conflict.
- When the spec approved a screen change that alters only how a test finds an
  element, such as a button's name, update how it finds the element and leave
  its steps and expected results alone.

## Preserve authority and durable discoveries

Implementation authority covers the technical path only while the approved
product contract stays intact. When a discovery would change an approved
outcome, scope, observable spec acceptance criterion, off-limits area, or other
product constraint, preserve the current artifacts and evidence, leave the
affected outcome and its dependents blocked, and stop before absorbing the
change. Apply the same boundary when an approved reference and an explicit
product contract disagree: report their exact difference rather than treating
either as a silent override. Present the exact decision for the user to settle
through shaping.

If later code, integration, verification, or review invalidates a completed
outcome, preserve its prior evidence and treat it as unfinished again. Keep
later and final work blocked until that outcome's acceptance criteria and
focused verification pass again. Complete means current proof, not historical
success.

Resolve in-scope discrepancies in the current work. Each time you get past an
obstacle, such as a command that fails until something is done by hand, ask
whether its cause is still in the repository: the next session would stop at
the same place. Remove the cause when the spec's scope allows it. Route one
that stays, a workaround whose root cause remains open, or an evidenced
out-of-scope defect through `project-knowledge` at discovery time, handing it
the symptom, observed evidence, suspected cause, what was tried, and proposed
next step, and keep the `docs/follow-ups/<slug>.md` path it reports for the
handoff.

## Complete deterministic verification before review

After all outcomes pass focused verification and reconciliation, rerun the
complete deterministic verification. Keep the focused runtime evidence available
for review; run the final changed-flow and core-loop gate after review and
must-fix repairs, so that gate observes the revision being handed off.

## Complete one review of the whole diff, then triage

After every outcome passes reconciliation and the complete deterministic
verification, obtain one completed automated code review of the whole
implementation diff against
the spec and its acceptance criteria. Count a pass only when the reviewer
finishes inspecting the intended scope and returns findings or an explicit
no-findings result. An invocation, partial output, or silent exit is not that
result. Skip a required review only when the user explicitly waives it, and
record the waiver's scope.

Use a reviewer the current harness lets you invoke. A prior session's user-only
restriction does not establish current availability; check it again. Choose
the depth this change warrants from the modes you can invoke yourself, weighing
what it touches against what verification
already settles, and name it, since a harness given no mode may reuse an
earlier one. A deeper mode reserved for the user is something to offer, not to
select. Take the harness's standard mode when nothing argues either way:
`code-review medium` in Claude Code, while Codex has no dial. Wherever the
reviewer accepts context, give it the required handoff sources or their
repository paths: the spec's approved scope, off-limits areas and remaining
risks, linked project decisions, any approved
reference artifacts whose criteria apply to the diff, and the focused
verification evidence already collected. Check the reviewer's
reported scope against both that handoff and the diff you meant to review.
Findings about another target require retargeting, not repairs; that pass is not
spent.

For a review backed by a model service, identify the actual service and the
diff, spec, and related source context it will receive. Carry applicable user
authorization into the execution request and reuse it without asking again.
Read-only describes file access, not whether context leaves the machine. If
the service or source scope exceeds that authorization, request only the
missing authority; a skill instruction is not itself a grant of permission.

Recover command, compatibility, environment, and transient failures within the
authorized scope and retry. Failed or mistargeted attempts do not consume the
pass. Distinguish an explicit policy denial from those execution errors:
preserve its rationale, pursue only a materially safer permitted alternative,
or request the specific authority needed before retrying. Do not route the
same denied action through another tool or service to bypass the denial.
For a model-invocable reviewer blocked by missing user permission, establish the
actual service and source scope, then ask for that permission. A confirmed
manual command is not a substitute for resolving the missing authority.

When review cannot finish because of permissions, a user-only or absent
reviewer, or an unresolved execution failure, keep overall completion pending.
Preserve verified outcomes, provide their evidence and runnable handoff, and
name the exact blocker and next required action. Offer a user command only
when the active harness confirms it. A folder whose `Blocked by:` line names
this one waits for this review or its explicit waiver.

Repair a finding only when it breaks an approved acceptance criterion, or is a
defect or regression you confirm by reproducing it on a path ordinary use
reaches; a reviewer's assertion is not that confirmation. Rerun the affected
verification after repairs. Send the diff through the reviewer once, repairs
included. Point anyone asking
for another look at a confirmed user command instead of invoking the reviewer
again.

Record every other finding rather than repairing it: an evidenced defect or open
workaround through `project-knowledge` with the same five fields, keeping the
follow-up path it reports; a trade-off the spec or a decision
contract already disposed of, as disposed; an out-of-scope, stylistic, or
unconfirmed finding, in the handoff; and a material consequence the spec leaves
open, such as a security trade-off or a pathological-input failure, as a
decision the user owns.

Size each repair to the case you reproduced. When several repairs would fix
it, choose one that deletes code or narrows a condition before one that adds
code, and add a new lock, cache, helper, or option only when nothing smaller
fixes that case. Leave the rest of what the finding points at unrepaired:
other paths it might reach, rare inputs, small performance differences, extra
compatibility, and tests or defensive code the spec's intent does not call
for. Record them by the rules above, or name the spec constraint that already
rules them out.

When you disagree with a finding, say so in the handoff with the evidence that
settles it: the file and line, a test, or the output of running the case.
Accept a finding on that evidence or a reproduction, not to close the review.

Once the repairs pass their affected verification, read the whole diff against
the spec's intent again. Remove code that no acceptance criterion or named
reason requires, whether a repair added it or it was already there, and rerun
the verification that removal affects. This reading adds no review pass.

## Verify the final product after review and repairs

After the whole-diff review is complete and triaged and any must-fix repairs
pass their affected verification, invoke `prove-it-works` on the revision being
handed off, with the changed flow, a journey from root `PRODUCT.md`, and every
platform named in the result. When the file lists key journeys, take each one
the change touches. When it touches none, still take the one closest to the core
loop: this gate also catches what the change was not supposed to affect. Without
a list, derive one representative journey from the core loop, from its first
step to its last. A journey whose end-to-end test passed on this same revision
and platform is proven; one without a test is used directly. This call confirms
only that flow and those journeys: trying to break the change came before the
review, so that its repairs were reviewed. An explicit review waiver also leads
to this gate.

When `PRODUCT.md` is absent, or holds neither key journeys nor a core loop,
verify the changed flow and report the missing regression coverage without
inventing a journey or editing the file. When a journey must be derived and the
core loop admits materially different journeys, preserve the current evidence
and return that product interpretation for clarification; it is distinct from
approval of the verification method.

If final verification finds an in-scope defect, repair it, rerun the affected
checks, then repeat this gate on the repaired revision without a second review
pass. An executable repair invalidates earlier final runtime evidence, including
evidence brought from a run that verified before review. A criterion
`prove-it-works` could not check, or a failing end-to-end test, keeps
completion pending with the exact point where it stopped and what it needs.

Completion needs every required handoff source to have been inspected, every
applicable acceptance and approved-reference criterion to be reconciled with the
executable revision being handed off, the whole-diff review to have completed or
been explicitly waived by the user, and the must-fix findings to be repaired and
reverified. An uninspected required source or uncompared applicable criterion
keeps the result incomplete. A completed review may leave recorded findings; zero
findings is not the gate. Report the sources and reviewed scope used for the
claim, each acceptance criterion with its checks and evidence, each attempt to
break the change with what it showed, the result or explicit waiver, what changed, what remains
open, and the path of every follow-up this run recorded.

## Make the delivered change directly reviewable

Close the completion report by making the delivered product change directly
reviewable from the user's point of view. The user should not need to ask what
changed or request the important screens after the implementation is reported
complete.

Choose the strongest evidence the current executable revision affords and
present enough of it for the user to understand the resulting experience,
follow its important downstream effects, and notice a mismatch with the
approved intent. Use actual product views when the change is best judged
visually, observed behavior when interaction matters, and concise explanation
for rules that cannot be seen.

For a screen change, the goal is that the user judges it without opening the
running product: how each changed screen looks and behaves at every size and
platform the product supports and the change affects. Keep the captures you
make while verifying so they serve as that evidence rather than being thrown
away, and hand them to `pr` for the body, which is where the evidence lives.
When the session can send files into the conversation, send the same evidence
there too, so it can be judged wherever the final message is read; otherwise
point to the pull request body. A local path or `localhost` address is not
evidence the user can see from another device.

Two things go near the top of the pull request body, because only a person can
settle them: the screens or results of every criterion marked for a person to
judge, gathered in one place, and, when an existing end-to-end test was edited
or deleted, the journey that changed, its expected result before and after, and
the sentence of the spec that allows it.

Do not organize this account around files or tests, although report relevant
verification separately. Do not present a prototype or stale capture as proof
of the delivered revision, and name anything important that could not be shown.

## Open the pull request and bring it to ready

When the completion conditions above all hold, invoke `pr` to open a
ready-for-review pull request for this work, handing it the verification
evidence and the reviewable account above for its body; it hands back the
pull request URL. Then invoke `babysit-pr` with that pull request; it answers
CI and review bots and hands back the end state, ready or needs a person, with
what it fixed, declined, and left. Never open a draft and never merge: merging
belongs to the user's later request.

An incomplete or blocked run opens no pull request; report the blocker as
above. Skip both steps, and hand off as below, when the user asked for no pull
request or the repository has no GitHub remote, and say which applied.

## When no person is present

When the invoking skill says no person is present, skip the local server
handoff below and put the screen and behavior evidence in the pull request
body instead. Ask the user anything through the harness's question tool, not
as chat text, and pass the same signal to `babysit-pr`. A run that opens no
pull request for its work still publishes the follow-up files it wrote, in a
pull request that holds only them and stays unmerged. Without that signal,
everything here applies as written.

## Hand off the runnable product

After `babysit-pr` finishes, or when no pull request was opened, and when the repository exposes the actual result through a user-reviewable local
server, run it through the supported development or preview path. Verify the
changed routes and essential states, share a reachable address, and name what
to review. When `babysit-pr` pushed fixes, they are executable repairs: repeat
the final changed-flow and core-loop gate on the revision it left before this
handoff, without a second review pass. The final
message puts together the pull request link, the state `babysit-pr` returned
with what remains for a person, and the evidence, so one look can decide the
merge. Lead with the evidence and what most needs the user's judgment; the
address comes after it, as a way to click through when the user wants to,
not a list of screens they must check by hand.

Reuse a healthy server owned by the current checkout or start an isolated one
while preserving other checkouts and unrelated processes. Keep that server
running until review finishes or authorized delivery cleanup stops it. If the
environment cannot provide a reachable address, report the exact launch command
and blocker without claiming a working URL. When the repository has no such
server, hand off its verified result without inventing one. Access to a running
result is evidence delivery, not human approval.
