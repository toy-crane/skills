---
name: shape-idea
description: Turn a chosen problem and broad direction into shared decisions and an implementation-ready spec, or bring one existing spec back in line with what has shipped. Use before writing code when a request gives a wish or a problem and leaves the result open, such as "make this easier to read", "add a way to invite friends", or "people keep missing the deadline, fix that", even when it says to build it now. If you would have to pick what people will see or use, the user has not chosen yet, so start here. Also use when the user wants to clarify behavior or scope, stress-test an idea, align before implementation, or produce a spec, and when earlier work has left a spec under `docs/specs/` stale or implementation stopped because its spec no longer fits the code. Not for a request that already says what the result is, such as a bug with one right behavior, a new label, or a changed number.
---

# Shape Idea

Carry the maker's point of view through to the result. A result without one is
slop. A point of view has two parts:

- **Direction**: what this is for and what it gives up for that, in
  `PRODUCT.md`.
- **Taste**: what pulls the maker and what grates, which only shows when they
  react to a real result, in `DESIGN.md`.

This skill requires `define-product`, `project-knowledge`, `build-prototype`,
`add-stack-context`, and `explain-visually`. Before the first question, confirm
each one is installed. When one is missing, stop and report it with its install
command, `npx skills@latest add toy-crane/skills --skill <name>`, using the
project's package manager runner where it pins one.

## Settle decisions and leave the product as it is

Do not change product source, configuration, or dependencies, even for an edit
you plan to revert or one the same request asks for, because it leaves
unreviewed code behind. Say which requested change you left undone. Write only
spec folders; the skills you invoke write the files they own. Run experiments
and previews in a scratch directory outside the working tree.

## Draw the purpose of this work from the direction

Read root `PRODUCT.md`, `DESIGN.md`, and `GLOSSARY.md` when they exist, and the
decisions that `docs/decisions/README.md` sends you to. When a term settles, or
a decision that later work should reuse, hand it to `project-knowledge`; it
writes the file and hands back its path. A choice about this work alone stays in
the spec.

When `## Direction` in `PRODUCT.md` says what the product gives up, ask nothing
about direction. Draw from it what a person comes to this screen or piece of work to do: decide, get
something done, understand, or enjoy. Say it in the spec, and ask only when you
cannot draw it.

Without one, as when the section says `Not covered yet.`, a change inside a surface that already runs, or work the
user says is settled, takes its purpose from that surface and their words. When
other work makes something new for people to look at, read, or use, ask one
question before anything else: put two things the user wants from it that cannot
both hold in front of them, and ask which one goes. A direction that gives
nothing up cannot decide anything later. When the user does not know or leaves
it to you, choose, mark the line `(default: nobody chose it)`, say so, and go on.

Hand the answer to `define-product` in the user's words, with the mark when it
is yours; it writes `## Direction` in `PRODUCT.md`, and shaping goes on. A
repository that is not a product, such as a library or a single document, keeps
it in the spec instead.

Do not ask how something should look or feel; `build-prototype` shows a look
nobody chose as provisional.

## Decide one thing at a time

- Make an inexpensive, reversible choice yourself and write it as an assumption
  the user can override.
- For a choice that is expensive to get wrong, ask exactly one question with
  the answer you recommend and a short reason, then wait.
- For a choice the user has to see or try, invoke `build-prototype` with the
  question and the context needed to judge it. It hands back what the user
  chose, and the saved `prototype.html` when they approved a whole surface.
  Between screen alternatives, leave out which one you would pick until the user
  has chosen or asks, because naming it steers them.
- Before the spec relies on how a package or service behaves, check its own
  source or documentation and try it in a scratch copy.
- When a decision picks a framework or hosted service, invoke
  `add-stack-context` with that technology and the decision. It hands back what
  it installed and changed; note that in the spec.
- When the user asks for an explanation instead of a decision, invoke
  `explain-visually` with the question and its sources, then go on.

## Protect what users can already do

A journey is something a user can get done today. Read the end-to-end tests and
the key journeys in `PRODUCT.md`. When this work collides with one, tell the
user before anything else about it, and ask whether what users can do should
change, not whether to change a test. A changed or removed journey enters the
spec only when the user asked for it or confirmed it, never as an assumption.
When the work touches a key journey that has no end-to-end test, propose adding
that test with it.

## Write the spec

Read [templates/spec.md](templates/spec.md) before you write or revise a spec,
and write `docs/specs/<slug>/spec.md` in that form.

## Revise a spec that later work made stale

Take the one folder that the user names or that `implement` or `self-ship` hands
over. Compare every part of the spec with the current code and the Git history
since the folder's last commit, and compare a linked prototype as a rendered
screen. Touch only the points that later work made wrong. The rest stays as
approved, its wording and form included, and is not a question.

- **The correction keeps what the user approved**, such as a renamed term, a
  moved path, or a criterion other work already delivered: correct it in place,
  record it as an assumption, and report it with its reason.
- **The correction would change what the user approved**, such as an outcome that
  shipped work made impossible, a constraint the code now breaks, or a person
  who now gets something else, or gets it another way, than the spec promises:
  leave the approved text as it is and ask one question with the answer you
  recommend. That the code already does it does not mean the user agreed.
  When the calling skill says it asks everything in one go, hand it all the
  questions together instead.

Keep the slug and the links, and add no change log. Have `build-prototype` redo
a linked screen that no longer matches. When every criterion already passes,
report the folder as ready to retire and leave deleting it to the user.

## Divide the change into spec folders

Most changes are one folder, because each folder costs its own implementation
run, review, and pull request. A folder holds an outcome that could land on the
default branch and stay there even if the rest never arrives. Outcomes that pass
that test still share a folder unless the user stated, or the repository shows,
one of these:

- one is wanted earlier than the rest;
- a wait outside the repository, such as a legal review or a store release,
  stands between them;
- a later outcome builds on a foundation whose risk tests cannot settle, such as
  permissions or a data migration, so the foundation needs its own review;
- they are unrelated changes.

Needing another outcome first, being a technical layer or large, or carrying a
risk you inferred is not a reason. Work done only outside the repository never
becomes a folder; the folder it belongs to names it.

When the change needs more than one folder, or a revised folder should be split,
show the whole division before writing any of it: each slug, what it delivers,
why it stands apart, and what it waits on. Write the folders once the user
approves, each as a complete contract, because implementation reads one at a
time.

## Close

Tell the user what will change for the people who use it, as decided and not yet
built. List the setup items, each post-release check with its period, and each
deferred point that needs an issue, with a title and what brings it back, as
issues to file.
