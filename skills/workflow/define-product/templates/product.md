# Product Context Format

Write one current product definition at repository root as `PRODUCT.md`. Replace
the title with the product name when it is known; otherwise use `# Product`.

```md
# {Product name}

## Definition

{One sentence stating what the app is, for whom, and the change it enables.}

## Direction

{What the product is for, and what it gives up for that.}

{One thing a neighbouring product could not truthfully say, when there is one.}

## Users and situations

{Primary users and the concrete situations in which they reach for the app.}

## Problem and current alternatives

{The recurring problem and what users do instead today.}

## Promised change

{What should become meaningfully different for the user.}

## Core loop

{The recurring sequence through which the user receives that value.}

## Key journeys

- {Who accomplishes what, on a path that must hold for the promised change.}

## Capabilities and boundaries

- {Stable app-wide capability or product boundary.}

## Success signals

- {Observable evidence that the promised change is happening.}

## Assumptions and unknowns

- Assumption: {Important belief not yet supported as fact.}
- Unknown: {Question that matters later but need not block the current premise.}
```

Use compact prose and concrete statements. Remove placeholder lines and record
`None identified.` only when a required section genuinely has no current item,
and `Not covered yet.` when the user has not addressed it. A line the agent
chose ends with `(default: nobody chose it)`, and the mark goes when the user confirms or
replaces the line. Do not add status fields, update dates, history, a roadmap,
or implementation detail.
