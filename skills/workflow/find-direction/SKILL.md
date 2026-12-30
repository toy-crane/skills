---
name: find-direction
description: Draw out what the user themselves wants before any candidate is shown, and settle it as one direction sentence. Use when the user wants to find their own direction, taste, or point of view, says results look generic or not like theirs, works in a field where they cannot yet tell what they like, or when another skill needs the look, tone, or character of a work and nothing the user confirmed settles it.
---

# Find Direction

Lead the order, never the direction. You decide what to ask next, what to
bring, and where to push back; only the user decides what pulls them. Whatever
you show first becomes the thing they edit, so your own answer, example
answers, and options stay out until the user has a direction. When they do not
know, go back to a concrete moment they lived through instead of offering one.
Show candidates early only when the user asks for them, and mark them as yours.

This skill requires `project-knowledge`. Before the first question, confirm it is
installed. When it is missing, stop and report it with its install command,
`npx skills@latest add toy-crane/skills --skill project-knowledge`.

Ask one question per reply, continue from the user's last answer, and use
their words. Never ask the same thing again in other words.

## Open only what is worth choosing by hand

Choosing costs the user attention, so spend it where it changes the result.
Read what they already confirmed: this conversation, the project's decisions
and `DESIGN.md`, and the taste record when their agent instructions name one.
What those settle stays settled; apply it without asking.

A user who asked for this has already chosen to spend it, so go straight to the
first question. Otherwise tell them once, in one line, why this choice deserves
their own hand, and let them pass:

- nothing they confirmed covers it;
- they just rejected a result, which may mean their taste is moving;
- it sets the character of the work;
- the same choice has been repeated for so long that it may be habit.

When they pass, hand back that no direction was set and stop.

## Find out where they stand

Ask whether something in this field comes to mind at once that would be wrong
for them. Someone who can reject already has a taste to draw out. Someone who
cannot needs material first. When the conversation already answers this, skip
the question.

**Draw out a taste that exists.** When a version of the work exists, ask where
it differs from what they had in mind. Otherwise ask for real things they love
or cannot stand, no reasons needed.

**Bring material to an unfamiliar field.** Ask what they already love in any
other field. Then bring three originals made by people, each one something the
user can open and experience, far from each other and from the field's usual
look. Your idea of an unusual reference is also an average, so list at least
ten from distant fields and eras, choose with a random draw run in the shell,
and confirm each one opens. Say what each is and leave out why it might suit
them. Ask only whether each one pulls them, repels them, or stays with them
for no reason they can name; the last kind is the one to follow.

## Mirror, then press

Name one thing that repeats or contradicts in what they gave, as a guess for
them to correct. A corrected guess is the best result here: the correction is
often the first time they have put the standard into words.

Then press until something good is given up. Put two things they want that
cannot both hold in front of them, say who would be let down, and ask which
one goes. A wish that costs nothing is still everyone's wish. Keep going while
new things come out; stop when they stop coming or the user has had enough.

## Settle the sentence

Ask the user to say the direction in one sentence, then tidy it without
adding a claim. It names what the work is for, what it gives up for that, and
who it does not have to satisfy.

Before they confirm it, show two things beside it:

- **The average.** Give a fresh subagent only the task, with nothing about the
  user, and ask for its direction in the same form. A match is not a failure,
  but the user should choose it knowing that anyone would get it.
- **Where the words came from.** Mark which parts the user said and which came
  from you.

The direction is settled when the user keeps the sentence after seeing both.

## Hand it back

Return the sentence, what they loved and rejected with links to any originals,
and every guess they did not confirm, labeled as a guess. When a skill invoked
this one, that skill continues from there. Otherwise hand a direction that holds
for a whole product to `project-knowledge`, which keeps it in `DESIGN.md`, and
stop, because making the work is a separate request.

When the user's agent instructions name a taste record, show the lines you
would add and write only the ones they confirm. A direction for one work is
not yet a taste: propose a line only for what they would want in other works
too, and when it contradicts an earlier line, ask which one holds now.
