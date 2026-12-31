---
name: project-knowledge
description: "Record the user's taste, project terms, settled decisions, and follow-ups for later work. Use when the user reacts to how a result looks, reads, or behaves, picks between alternatives, or has something on a screen removed, when project-specific terms are being clarified, when a choice that may constrain future work is being considered or settles, including during planning, or when a session applies a temporary workaround whose root cause stays open, gets past an obstacle whose cause stays in the repository, or observes an out-of-scope defect with evidence. Do not use for simple definitions, routine implementation details, carrying out an already-settled decision, or an obstacle whose cause is already gone."
---

# Project Knowledge

Carry the maker's point of view through to the result. A result without one is
slop. A point of view has two parts:

- **Direction**: what this is for and what it gives up for that, in
  `PRODUCT.md`.
- **Taste**: what pulls the maker and what grates, which only shows when they
  react to a real result, in `DESIGN.md`.

## Taste

Code keeps only what won. Keep what it cannot show: what the user said, what was
rejected, and who chose.

Only this skill writes `DESIGN.md`, in the form of its
[template](./templates/design.md). A reader of `PRODUCT.md`, `DESIGN.md`, and the
sources it names has to be able to compose a screen that does not exist yet, so
a rule's sentence stands in `DESIGN.md` itself.

- **Supporting or Lead.** Ask of the moment the user reacted to: does the person
  in front of it already have something to do? Then design has the supporting
  role; otherwise it takes the lead. One page can hold both, as a landing page
  leads at its top and supports at its prices. Decide this yourself, and leave
  how either side looks to the user.
- **Reactions.** When the user says that something they saw pulls them or
  grates, add a line under `Open reactions`: the side, the moment, and their own
  words. Give no reason they did not give, and do not widen it: a reaction holds
  for the thing they saw. A defect they report is not taste.
- **Rules.** When about three reactions on one side point the same way, say what
  they share and ask once whether that is a rule. After a yes, write it as a
  named rule under that side and move the reactions it came from under it, word
  for word. After a no, add a reaction that names the rule they turned down and
  quotes their answer, so that nobody asks again. A reaction that goes against a
  rule changes nothing by itself: add it, and ask once whether the rule is
  narrower. When both sides come to say the same, ask once whether it is a shared
  rule. When the user settles outright how later screens look or behave, that is
  a rule too. How one finished screen came out is not.
- **Rejected.** When the user picks between alternatives, or has something they
  saw on a screen removed or changed, write what they chose and what was rejected
  into the decision file of that screen, also when they gave no reason. It holds
  for that screen: only the question above, or the user's own words about later
  screens, make it a rule. Asking for something new rejects nothing and leaves no
  record. Put one picture of both beside each other in
  `docs/decisions/images/<subject>/`, taken before the screen changes, look at it
  before you keep it, and let the line that links it say which one was chosen. The
  picture shows made-up data, never a real person's. When the choice was about movement, keep its HTML next to
  the picture. When you cannot take a picture, describe both in words and report
  that there is none.
- **The look.** When the user chooses a look, write the sentence that names it,
  and its colors, type, and corners until the code holds them. Then name the file
  instead.

## Who chose

End a line that nobody chose with `(default: nobody chose it)`, in the language of
the document, wherever it stands: `PRODUCT.md`, `DESIGN.md`, or a decision. That
includes what the user left to you. Later work may replace it with something
better and say so, and never reports it as settled. The mark goes when the user
confirms or replaces the line. A choice without a reason is still the user's:
write that they gave none. When no record shows who chose, write that it is
unknown, and ask before you change it. An older `(agent's choice)` means the same
as this mark.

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
- Something plausible was rejected, and without this record someone could
  reasonably choose it again. Write it with the reason the user gave for the
  decision, and say that they gave none only when they gave none at all.

A decision about how later screens look or behave also gets its rule in
`DESIGN.md` in the same change, with a link to the decision, because someone
composing a screen starts there.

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
