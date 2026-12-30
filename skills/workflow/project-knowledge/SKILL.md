---
name: project-knowledge
description: "Record the user's taste, project terms, settled decisions, and follow-ups for later work. Use when the user reacts to how a result looks, reads, or behaves, or picks a look, when project-specific terms are being clarified, when a choice that may constrain future work is being considered or settles, including during planning, or when a session applies a temporary workaround whose root cause stays open, gets past an obstacle whose cause stays in the repository, or observes an out-of-scope defect with evidence. Do not use for simple definitions, routine implementation details, carrying out an already-settled decision, or an obstacle whose cause is already gone."
---

# Project Knowledge

Carry the maker's point of view through to the result. A result without one is
slop. A point of view has two parts:

- **Direction**: what this is for and what it gives up for that, in
  `PRODUCT.md`.
- **Taste**: what pulls the maker and what grates, which only shows when they
  react to a real result, in `DESIGN.md`.

## Taste

Only this skill writes `DESIGN.md`. A reader of `PRODUCT.md` and `DESIGN.md`
alone has to be able to compose a screen that does not exist yet, so a rule's
sentence stands in `DESIGN.md` itself. Follow the
[template](./templates/design.md).

- **Reactions.** When the user says that something they saw pulls them or
  grates, add one line in their own words. Give no reason they did not give, and
  do not widen it: a reaction holds for the thing they saw. A defect they
  report is not taste.
- **Rules.** When about three reactions point the same way, say what they share
  and ask once whether that is a rule. After a yes, write it as a named rule and
  delete the reactions it came from. After a no, add a reaction that names the
  rule they turned down and quotes their answer, so that nobody asks again. When
  the user settles outright how later screens look or behave, that is a rule too.
  How one finished screen came out is not.
- **The look.** When the user chooses a look, write the phrase that names it and
  its colors, type, and corners, because the page that showed it is deleted
  later. Write a look that an agent chose the same way, and end each of its
  lines with `(agent's choice)` until the user confirms or replaces that line.
  Never report a marked line as settled.

## Terms

When a project word is vague or carries two meanings, settle it with the user
and write it to `GLOSSARY.md` right away with the
[template](./templates/glossary.md).

## Decisions

Write a decision into the one file of its subject in `docs/decisions/` with the
[template](./templates/decision-contract.md) when all of these hold:

- The user confirmed it, or explicitly left this kind of choice to you. Your own
  recommendation, existing code, or a missing objection settles nothing.
- Later work will meet the same question.
- A plausible alternative was rejected, and without the reason someone could
  reasonably choose it again.

A decision about how screens look or behave also gets its rule and its map line in
`DESIGN.md` in the same change, because someone composing a screen reads only
that.

When the user's words, the code, the glossary, and a decision disagree, show the
conflict and change nothing until the user says which one is meant. A request to
make a document match the code does not confirm what the code implies.

## Follow-ups

Write a follow-up, so that a later session can act without this conversation, as
soon as:

- a workaround you applied is temporary and its cause stays open,
- you saw a defect outside the scope of this work, with evidence, or
- you got past an obstacle whose cause is still in the repository, so the next
  session stops at the same place.

While the work that met an obstacle is still open and its scope covers the
cause, as when it already edits that file, remove the cause and record nothing,
even when the cause is older than this work. Otherwise change nothing but the
record, because a fix slipped in here reaches no review. Once the change has
corrected what stopped the session, nothing is left to record, even when a later
change could make a similar mistake unnoticed. A slip such as a mistyped command,
a guess, and a trouble that left no evidence and does not come back leave nothing
either.

For an obstacle, the next step names one change to this repository after which
no later session stops there. Take the first of these that can work: remove the
cause, block the mistake, say it where the mistake happens, write guidance.
Guidance is enough only when the item can say why none of the others works. Name
one change even when someone else owns the files, because they decide when they
review its pull request, and even when the cause is in a library or nobody has
looked into it yet. When no change here could help, as after an outage
elsewhere, only mention the obstacle in your report.

Where the item goes depends on who acts next:

- An open item already describes the symptom: add this session's evidence to it.
- An agent can fix it alone, because the right behavior is settled: write
  `docs/follow-ups/<slug>.md` with the [template](./templates/follow-up.md),
  the slug naming the symptom.
- It needs a person's decision, or time has to pass first: create an issue as the
  `## Issue tracker` section of `AGENTS.md` or `CLAUDE.md` describes, with the
  template's five facts and the decision to make or the moment to act. Set a date
  through its `Due date` method, and report the issue's ID. Without that section,
  or when its tool fails, write the file and say so in your report.

When nobody is present to read your report, publish the file in a pull request
before you end: the one this work opens, or else one that holds only the record.
Never merge it. When you cannot write or publish, put the five facts in your
report and say that the item was not saved.

Delete the file when the fix ships or the item moves into a spec folder.
