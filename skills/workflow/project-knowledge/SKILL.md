---
name: project-knowledge
description: "Maintain a project's canonical terms and settled decisions that future work should reuse, and record follow-ups a session discovers but does not resolve. Use when project-specific terms are being clarified, when a choice that may constrain future work is being considered or settles, including during planning, or when a session applies a temporary workaround whose root cause stays open, gets past an obstacle whose cause stays in the repository, or observes an out-of-scope defect with evidence. Do not use for simple definitions, routine implementation details, carrying out an already-settled decision, or an obstacle whose cause is already gone."
---

# Project Knowledge

Resolve unclear project terms and preserve settled decisions so future work uses
the same language and does not re-litigate the same trade-offs.

## Resolve terms

Read `GLOSSARY.md` when it exists.

- Resolve vague, overloaded, or conflicting project terms with the user.
- Stress-test unclear relationships between domain concepts with concrete
  edge-case scenarios.
- When a term is resolved, create `GLOSSARY.md` if needed and update it
  immediately using the [glossary template](./templates/glossary.md).
- Keep only project terms and their current definitions in `GLOSSARY.md`.

## Preserve decisions

When `docs/decisions/README.md` exists, read it and load only the subject files
relevant to the current work.

Record a project decision only when it is all of the following:

1. **Settled**: the choice is no longer a proposal. The user confirmed the
   outcome, or it was chosen under authority the user explicitly delegated for
   this class of decision.
2. **Reusable**: future work is likely to face the same question and should
   reuse this answer unless its reconsideration conditions are met.
3. **Non-obvious**: without its rationale, future work could reasonably reopen
   the question or choose differently.
4. **A real trade-off**: plausible alternatives existed, and preserving why
   they were rejected prevents the same evaluation from recurring.

Require evidence that a choice was intentional before treating it as settled.
Implementation or lack of objection alone is insufficient.

For each qualifying decision, use the
[decision contract template](./templates/decision-contract.md) to create or
update its single subject file in `docs/decisions/`. Preserve only the context
future work needs to apply the decision without repeating the original analysis.

## Keep the design entry current

Root `DESIGN.md` is where design work starts: the direction the user settled for
the whole product, the project's values, the shared components in use, rejected
UI patterns, and a map from each visible element to the decision contract that
owns it. Contracts stay the source of every rule;
`DESIGN.md` only points at them, so copy no rule text, rationale, or threshold
into it.

When the user settles a direction or a look for the whole product, write it under
`## Direction` in their words. The two stand side by side: a new direction
replaces only the earlier direction, and a new look only the earlier look. A
look goes in with its colors, type, and corners, because the page that showed it
is deleted. A direction for one screen or one piece of work stays with that work.

A screen contract decides how something looks or behaves on screen: color, text
role, spacing, icon, component, copy, loading, disabled, or error state, or
sheet, toast, or header behavior. Contracts about repository mechanics, data
ownership, review process, or deployment are not screen contracts and leave
`DESIGN.md` alone. A contract that sets UI review criteria may be a link target
for a rejected pattern but is not a map element.

When you create a screen contract, change which elements one covers, or add or
remove a UI pattern that a screen or UI review-criteria contract rejects, or
when a direction is written, update `DESIGN.md` in the same change using the
[design entry template](./templates/design.md):

- Add, correct, or remove one map line for each element the contract owns.
- Add or remove one rejected-pattern line for each pattern the contract rejects
  that an agent would otherwise write in UI code. Process alternatives, such as
  enforcing a rule through lint, stay only in the contract.
- Make sure both agent clients are told that work which builds or reviews
  screens reads `DESIGN.md` first. Put that line in `AGENTS.md`, creating the
  file when it is missing, and also in `CLAUDE.md` when it exists and does not
  already load `AGENTS.md`. Skip a file that already carries a line with that
  meaning.

When `DESIGN.md` does not exist yet, create it at that moment:

- Map every existing screen contract in the decision index, not only the
  current one, and list their rejected UI patterns.
- Copy values and shared components once from the project's token source and
  shared component directory, naming each source path in its section. Omit a
  section whose source does not exist or still holds only what a tool generated.

After creation, leave the values and components sections to the work that
changes their named sources, which also adds one left out here. A project with neither a settled direction nor a
screen contract has no `DESIGN.md`.

## Record follow-ups

Record a follow-up when one of these holds:

- A workaround applied in this session is temporary and its root cause stays
  open.
- An out-of-scope defect or suspected cause is observed with evidence.
- The session got past an obstacle whose cause is still in the repository, so
  the next session under the same conditions stops at the same place. The
  cause may sit in code, scripts, configuration, tests, skills, or agent
  instructions.

Getting past an obstacle does not close it; removing its cause does. While the
work that met it is still open and its scope covers the cause, remove the cause
now and record nothing. Otherwise the record is the only change you make: once
that work has merged, or when its scope leaves the cause out, a fix slipped in
here reaches no review. A cause already removed in the current change, a slip
that says nothing about the repository, such as a mistyped command, and a guess
without evidence do not qualify. Judge the obstacle itself, not the kind of
mistake behind it: once the change has corrected what stopped the session,
nothing stays, even when a later change could make a similar mistake unnoticed.

For an obstacle, the proposed next step is one change to the repository after
which no later session stops there. Take the first of these that can work:
remove the cause, block the mistake, say it where the mistake happens, write it
down in prose. Being careful, checking first, an option to remember, or a date
moved forward is none of these. Take prose only when the item can say why none
of the others works.

Name that one change even when someone else owns the files or may prefer
another. They decide when they review its pull request; a step that asks them
first, or offers a choice, leaves the next session stopping in the same place.

When the cause sits outside the project, such as in a library, name what the
project can change to avoid it, such as a pinned version, a setting, or a check.
When nobody has looked into the cause yet, name the change you expect to work
and what to confirm before making it; an unseen cause is no reason to settle for
prose or to record nothing. When there is still no change to the repository to
name, as after an outage elsewhere, record nothing and mention the obstacle only
in your report.

Record each qualifying item at the moment of discovery, and choose where by who
must move next. An item must let a later session act without this
conversation. Reporting the discovery in conversation does not preserve it.
When an open item already describes the symptom, add this session's evidence to
that item instead of writing another.

- An agent can reproduce and fix it alone because the correct behavior is
  already settled: write it to its own `docs/follow-ups/<slug>.md` using the
  [follow-up template](./templates/follow-up.md), naming the slug for the
  symptom.
- It needs a person's decision, or time must pass before anyone can act, such
  as a measurement that needs real use first: when `AGENTS.md` or `CLAUDE.md`
  carries an `## Issue tracker` section, create an issue through that section
  and its linked convention instead of a file. Give it the template's five
  facts plus the decision a person must make or the moment to act. When the
  item has a date, set it with the convention's `Due date` method, and report
  the issue's ID. A file
  would wait for an agent sweep that cannot settle it; an issue reaches the
  person who can.
- Without that section, or when its tool or its `Due date` method is
  unavailable, write the file as for the first case and say in your report
  that the item went to a file, or lacks its date, and why.

When no person is present, because a schedule or another program started the
session or the request says nobody can answer, the checkout may not outlive the
session. Before ending, publish the files you wrote or extended in a pull
request: the work's own when the session opens one, otherwise one that holds
only those files, which you never merge. When the session may not write files,
or publishing fails, put the five fields in your final report and say that the
item was not saved.

A follow-up records an open question, not a settled decision, so it does not
enter `GLOSSARY.md` or a decision contract until its outcome settles on its own
terms. Delete the file when the work ships or the item is promoted into a spec
folder.

## Protect project truth

- If code conflicts with the user's statement, `GLOSSARY.md`, or a relevant
  decision contract, surface the mismatch instead of choosing silently. Code
  shows current behavior, but not whether that behavior was intentional.
- A request to align documentation with code does not by itself confirm the
  decision the code implies.
- If relevant sources disagree about a settled decision, leave project
  knowledge unchanged until the intent is explicitly clarified.
- Treat a term or decision as preserved only after its target file is updated.
