# Find direction

## Decisions

- `find-direction` draws out what the user wants before any candidate exists,
  and ends with one sentence the user keeps: what the work is for, what it
  gives up for that, and who it does not have to satisfy.
- The agent leads the order of questions, brings material, and pushes back. It
  gives no answer, example answer, or option before the user has a direction,
  even when the user says they do not know. It shows candidates early only when
  the user asks for them.
- It stays apart from `shape-idea`, which puts a draft in front of the user to
  correct. That rule holds for everything that has a direction to be judged
  against. `shape-idea` requires this skill and hands over when the work makes
  something new for people to look at, read, or use, or remakes its character,
  and nothing confirmed settles that character. A change inside a surface that
  already runs inherits its character and is shaped as usual: with a broader
  condition, two of three trials asked about taste for one copy button.
- Known taste is delegated, and only a new or moving one is chosen by hand.
  The agent says why a choice deserves the user's own hand and the user may
  pass. Four things deserve it: nothing confirmed covers the choice, the user
  just rejected a result, the choice sets the character of the work, or the
  same choice has been repeated long enough to be habit.
- In a field the user does not know, material is originals made by people, far
  from each other and from the field's usual look, picked by a random draw from
  a longer list. The user answers only with pull, push, or "it stays with me".
- Before the user confirms the sentence, they see the direction a fresh agent
  gives for the same task without knowing them, and which words came from the
  agent.
- A taste record holds what the user would want in other works too. The user's
  own agent instructions say where it is; a skill never picks a place for it.
  Only confirmed lines enter.

## Boundaries

- It makes nothing. Candidates, prototypes, and specs belong to the skill that
  asked for the direction, or to a separate request.
- A direction for the whole product is kept in the product's `DESIGN.md`, written
  by `project-knowledge`, which `shape-idea` or a run of this skill on its own
  hands it to ([document-lifecycles](document-lifecycles.md)). It is not a taste record.
- A direction is not an acceptance criterion. `shape-idea` still settles how
  each criterion is checked.

## Why

People correct a draft more reliably than they answer a blank question, which
is why `shape-idea` works from drafts. For look, tone, and character the same
mechanism works against the user: once a draft is visible, "what do I want"
turns into "what do I change here", and the result stays near what the model
would have made for anyone. In a randomized experiment with 486 participants
([Maier et al.](https://arxiv.org/abs/2510.23324)), a model that rewrote
people's ideas raised quality but lowered diversity and the sense of ownership,
while a model that asked questions kept both. The study used written ideas, not
screens. In a study with 60 participants
([Wadinambiarachchi et al.](https://arxiv.org/abs/2403.11164)), people who
sketched beside AI images produced fewer, less varied, and less original ideas
than people with no tool.

Banning the usual look does not solve this, because the model settles on the
next most likely one. Something the user is willing to lose does, since a
direction that costs nothing excludes nothing.

## Reconsider when

- Users pass on the handover most of the time, or end sessions before a
  sentence stands.
- The sentences users keep regularly match the fresh agent's answer.
- Originals brought by the random draw are almost never followed.

## Still-rejected alternatives

- A step inside `shape-idea` — its draft-first rule and this skill's rule are
  opposites, and one text carrying both would blur each.
- A record of the user's taste alone — it repeats what the user already liked
  and cannot help in a field they do not know.
- Several very different variants from the model as the first step — the user
  still picks inside what the model thought of.
- A fixed list of references in the skill — every user would be led to the
  same places.

## Evidence worth preserving

- 2026-12-26, `skill-evals/find-direction/first-version`, one run per case on
  `claude-sonnet-5-6`, judge `claude-opus-5-5`: 8 of 8 cases with the skill, 1
  of 8 without it. Without it the agent offered styles, sample answers, or a
  finished design in the first reply. One run each only shows large
  differences, and every case is a single turn, so a whole session with a real
  person is still unproven.
- The same day, `skill-evals/shape-idea/direction-handover`, three runs per
  case: 15 of 15 on the final wording, including two situations first run after
  the wording was fixed. The earlier, broader condition asked about taste for
  a copy button in two of three runs.
