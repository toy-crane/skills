---
name: build-prototype
description: Build a complete dummy-data HTML prototype or a temporary comparison of up to three alternatives for a specific user situation. Use to settle a screen-based product before implementation or resolve a visual or interaction decision during shaping or prototype review. Do not use for production implementation.
---

# Build Prototype

Carry the maker's point of view through to the result. A result without one is
slop. A point of view has two parts:

- **Direction**: what this is for and what it gives up for that, in
  `PRODUCT.md`.
- **Taste**: what pulls the maker and what grates, which only shows when they
  react to a real result, in `DESIGN.md`.

Your job here is to show the user a real, finished-looking screen soon, so they
have something to react to.

This skill requires `project-knowledge`. Before doing any work, confirm it is
installed. When it is missing, stop and report it with its install command,
`npx skills@latest add toy-crane/skills --skill project-knowledge`, using the
project's package manager runner where it pins one.

## Build the screens

Follow the direction in `PRODUCT.md`, the look, rules, and reactions in
`DESIGN.md`, the terms in `GLOSSARY.md`, and the decisions that
`docs/decisions/README.md` sends you to. When the README, tokens, or existing
screens settle any part of the look, such as one brand color, use that part.
Where all of these leave something open, choose, keep going, and remember what
you chose and what you passed over.

Copy [templates/shell.html](./templates/shell.html) into one temporary HTML file
and build every screen in it, with working controls and realistic content. The
comment at its top says how screens, states, layouts, and tokens are declared;
follow it and leave it in the file.

Two things hold on every screen:

- A person knows what to do next without an explanation. Where one seems needed,
  change the name, the default, or the layout instead of adding a sentence.
- What the screen cannot show, such as who sees something, what is lost, or what
  it costs, is said.

Open the file in a browser, go through every screen, state, and layout, and fix
what is broken. Then serve it and give the user an address they can open.

## Show what you chose

Walk through the screens in the conversation, and say in one line which rules and
reactions in `DESIGN.md` they follow. Below that, list the few choices of look
and behavior you made that the user is most likely to want otherwise, each with
the alternative you passed over. A look that nobody chose, because
there was none or a UI tool generated it, is provisional. Put it first on the
list, say what the page uses for now, name one other look it could have, and
offer to compare two or three looks on this screen. End by asking what to
change.

## Compare alternatives

When one choice of look or behavior is open, copy
[templates/comparison-shell.html](./templates/comparison-shell.html) into a
temporary `compare.html` and follow the comment at its top. Show up to three
alternatives that differ only in that choice, in the situation it is about, and
build no other screens for it.

Until the user has chosen or asks, do not say which one you would pick, in the
message, the options, or the page. People tend to take the recommendation they
see first, and then the choice says nothing about their taste. Do not ask why
they chose.

Once the user has chosen, record the choice as below, build it into
`prototype.html`, and delete the comparison. When there is no prototype yet, the
recorded choice is enough: do not build a whole prototype for it.

## Keep what the user said

When the user picks, rejects, or corrects something on a screen you showed, hand
`project-knowledge` what they saw, what they chose and rejected, and their words
as they said them. Do it before you change the screen or delete the comparison,
because it keeps a picture of both. What the request itself asked for is not a
reaction yet, so record nothing before the user has seen a screen. What they did
not mention stays your choice and is not recorded as theirs.

## Save the approved surface

Write nothing under `docs/specs/` while the user is still reviewing. Once every
screen is approved or put off, save the file whole as
`docs/specs/<slug>/prototype.html`, in the work's own folder when it has one.
Write no `spec.md`: say in your report that `shape-idea` writes the spec from
this prototype, and name the behavior the screens leave open.
