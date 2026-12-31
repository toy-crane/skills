---
name: define-product
description: Interview the user to define or revise the app's overall product direction, including what it gives up, and keep it in root PRODUCT.md. Always use for a new app direction or any app-wide change to users, usage situations, problem, promised change, core loop, key journeys, durable boundaries, success signals, assumptions, or unknowns, even when PRODUCT.md is not named. Start from an existing definition or a rough app direction. Do not use for blank-page idea discovery, architecture, or shaping or specifying one feature or work unit.
---

# Define Product

> Carry the maker's point of view through to the result. A result without one is
> slop. A point of view has two parts:
>
> - **Direction**: what this is for and what it gives up for that, in
>   `PRODUCT.md`.
> - **Taste**: what pulls the maker and what grates, which only shows when they
>   react to a real result, in `DESIGN.md`.

This skill settles the direction with the user and writes root `PRODUCT.md`,
which later agents read to fill gaps with the user's intent.

Read `PRODUCT.md` and `GLOSSARY.md` when they exist. Code shows what the app
does, not what the user means it to be: when code or a request contradicts
`PRODUCT.md`, ask which one governs before changing the file.

With no rough direction at all, say that it is missing and stop, without
searching the user's files for ideas.

## Ask

Ask one question per reply, in this order, and skip what the user already said.

1. **The use scene.** Ask for one time it really happened: who was doing what,
   what they ran into, and what they did about it. Name the things the request
   names, and ask what kind they were when it leaves that open. Ask for a story,
   with no examples or options, because a scene from you would take the place of
   the one only they know.
2. **The promised change.** Once those three facts are known, however briefly,
   stop asking about today. Show two or three candidates for what the app should
   change, or for the core loop when that is what is open. Make them different
   products rather than wordings of one idea, say what each gives up, mark them
   as AI proposals, say that none may fit, and ask what is closer.
3. **What it gives up.** Put two things the user said that cannot both hold side
   by side and ask only which one goes. Take both from their words. An option
   you invent, such as a middle way, becomes a draft that they edit instead of
   deciding.

Then write the file. A request for the file needs no question when it already
gives the users, problem, promised change, and core loop. While one of these four
is open and not handed to you, ask about it before writing.

## When the user does not know

When the user cannot answer a question you asked, or tells you to decide, choose
everything still open and write the file. Choose one specific direction that
gives something up, because a product for everyone has no direction. End each
line you chose with `(default: nobody chose it)`. In the report, say which lines those are
and that they can confirm or change them. When they limit what they hand over,
choose only that.

## Write

Use the [format](./templates/product.md). Rewrite the current text in place,
without history or dates. Restate what the user said and add nothing to it: any
other section they did not cover says `Not covered yet.`, and an assumption or
unknown is one they accepted. Leave out technology, data structure, screens, and
feature requirements, also when asked to include them.

When the user settled the core loop or the promised change by answering you,
fill `## Key journeys` yourself, because `implement` picks what to verify from
it: a few drawn from those two, one line each saying who accomplishes what,
ending with `(default: nobody chose it)`. When they gave it all in the request, restate
their core loop there without the mark.

What the user settled under a heading this format does not have stays in the file
until they say where it goes.

When `shape-idea` hands over an answer about direction, revise `## Direction`
with it, leave the rest as it is, and hand back. When there is no file yet,
create it with the direction, what the user already said, and `Not covered yet.`
under the rest, and ask nothing, because the user is in the middle of other work.
Skip the next section.

## Propose the first work unit

After writing, even a one-line revision, read the source and tests to see
whether they already run the core loop from its first step to its last. If they
do, propose no work. If not, end the report with one candidate in the user's
language, and keep it out of `PRODUCT.md`:

```text
Next work-unit candidate (an AI proposal, not confirmed product meaning)
- One pass through the core loop: {first step} → … → {last step}, in its thinnest form.
- To continue: /shape-idea {one-sentence request for that outcome}
```

Use only steps and users in `PRODUCT.md`. Name no second candidate and no order
of features, and do not start shaping.
