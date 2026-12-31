# Point of view

## Decisions

- The skills that make things are written around one statement, which stands
  verbatim near the top of `define-product`, `shape-idea`, `build-prototype`,
  `implement`, and `project-knowledge`, and in the shared section that
  `add-project-skills` writes:

  > Carry the maker's point of view through to the result. A result without one
  > is slop. A point of view has two parts:
  >
  > - **Direction**: what this is for and what it gives up for that, in
  >   `PRODUCT.md`.
  > - **Taste**: what pulls the maker and what grates, which only shows when they
  >   react to a real result, in `DESIGN.md`.

- Two root files hold it, because a spec folder is deleted when its work ships
  and a direction kept only there goes with it. A reader of only these two files
  knows where the product is going and how to compose a screen that does not
  exist yet.
- `define-product` alone writes `PRODUCT.md`, whose `## Direction` says what the
  product is for and what it gives up for that. `project-knowledge` alone writes
  `DESIGN.md`. Every other skill hands them the user's words.
- Direction is asked about first, with one question: which of two things the user
  wants goes, when both cannot hold. `shape-idea` asks it only when `PRODUCT.md`
  has no direction and the work makes something new for people to look at, read,
  or use. A change inside a surface that already runs takes its purpose from that
  surface. A repository that is not a product keeps the answer in the spec.
- Taste is never asked about in words. A look nobody chose is shown as
  provisional, and what the user says about a real result is recorded in their
  words, without a reason they did not give and without widening it to other
  screens. A rule comes from several reactions and only after the user agrees.
- What is recorded is what the code cannot show: what the user said, what they
  rejected or had taken out, and who chose. The code already shows what won. A
  choice is recorded without a reason too, and the record says that none was
  given.
- Design plays the supporting role while the person in front of it already has
  something to do, and takes the lead while they do not. Rules and reactions in
  `DESIGN.md` stand under one of the two, because a rule from one side misleads
  on the other. The unit is the moment, not the screen. The skills say neither
  how a side should look nor which one is the default: that is the maker's taste.
- A user who does not know, or who leaves the choice to the agent, is never
  stopped. The agent chooses, writes `(default: nobody chose it)` at the end of
  the line, says so, and goes on. The same mark stands in `PRODUCT.md`,
  `DESIGN.md`, and decisions, so that later work knows what it may replace. The mark goes when the user confirms or replaces the
  line, and nothing marked is reported as settled.
- Between screen alternatives the agent leaves out which one it would pick until
  the user has chosen or asks. For every other choice that is expensive to get
  wrong it recommends an answer.

## Boundaries

- The workflow has no point of view of its own. It draws out and carries the
  user's, and an agent that has none to carry says that the choice was its own.
- What is settled is not asked again, whichever UI tool or design the project
  starts from.
- A direction is not an acceptance criterion. `shape-idea` still settles how each
  criterion is checked.

## Why

Something the user is willing to lose decides later choices; a wish that costs
nothing excludes nothing. Only the user can say it, and they can say it before
anything exists, because it is about what the thing is for.

Taste works the other way round. People recognize what pulls or grates when they
meet it and seldom know it in advance, so an interview before any result asks for
something the user does not have yet. A first result shown as provisional gives
them something to react to without passing off the agent's pick as theirs.

A recommendation beside alternatives steers the choice it asks for. In a
randomized experiment with 486 participants
([Maier et al.](https://arxiv.org/abs/2510.23324)), a model that rewrote people's
ideas raised quality but lowered diversity and the sense of ownership, while a
model that asked questions kept both. The study used written ideas, not screens.

## What was given up

`find-direction` drew taste out before any candidate: an interview about what the
user loves and rejects, originals from distant fields picked by a random draw,
and a comparison with the direction a fresh agent gives for the same task. These
end with no replacement. A user who cannot yet tell what they like gets a
provisional screen to react to instead of material from other fields, and nobody
shows them how close their direction is to the average one. In a study with 60
participants ([Wadinambiarachchi et al.](https://arxiv.org/abs/2403.11164)),
people who sketched beside AI images produced fewer, less varied, and less
original ideas than people with no tool, so a first screen may narrow what the
user goes on to want.

## Reconsider when

- Users keep correcting the same kind of thing on every first screen, which would
  mean that a question before it was worth its cost.
- Directions that users settle read alike across products.
- Lines marked as a default stay unconfirmed and later work treats them as
  settled anyway.

## Still-rejected alternatives

- An interview about taste before the first result — it asks for what people
  rarely know before they see something, and it stands between them and the
  screen that would tell them.
- A step that settles every product's look at its start — it holds up someone who
  already chose a theme or has running screens.
- A branch for each UI tool — the tool does not say whether anyone chose its
  look, and each new tool would need another branch.
- A rule against the usual look — the model settles on the next most likely one.
- A point of view that the workflow supplies — with only the first two sentences
  of the statement the agent adopted one of its own.
- A separate file or folder of the user's choices between alternatives — a third
  place to look. `DESIGN.md` holds the reactions, and the decision of the screen
  holds what was rejected, with its picture.
- Rules grouped by what a screen is for, such as deciding, finishing a task,
  understanding, or enjoying — a landing page and choosing a group inside the app
  are both for deciding, and a small trial gave them opposite tones. What the
  person came to do stands beside each reaction instead.
- What the user wants and how it is done in two separate columns — with the
  decisions of a real product as they stood, Opus told the two apart in 30 of 30
  proposed changes and Sonnet in 26. What it needed was the wish itself: with the
  words that said what a margin was for taken out, Opus was wrong about that
  margin in 3 of 3.
- Words a person has to look up, such as precedent, negative space, and contact
  sheet — models acted on plain words as well.

## Evidence worth preserving

- 2026-12-30, fresh sessions, answers in words only. With the whole statement 5
  of 5 settled what the product gives up before building, kept `DESIGN.md` until a
  reaction, recorded a rejection in the user's words without widening it into a
  rule, and marked their own choices. Without it 0 of 4 asked what to give up.
