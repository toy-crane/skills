# Design Format

`DESIGN.md` lives at the repository root. Write it in the user's language and keep
the headings below. Leave out a section that has nothing in it, and never repeat
`PRODUCT.md`.

## Template

````md
# Design

{A name of a few words for the whole look, such as "A quiet terminal".}

## Rules

**{Name}.** {One sentence that says what every screen does.} → [{subject}](docs/decisions/{subject}.md)

## Reactions

- {YYYY-MM-DD} · {what they saw} · "{their words}"

## Values

Source: `{token source path}`. Update this section when that source changes.

| Token | Light | Dark |
| --- | --- | --- |
| `{semantic color token}` | `{value}` | `{value}` |

Text roles: {role and size, one per role}.
Radius and spacing: {token and value}.

## Components

Source: `{shared component directory}`. Update this section when it changes.

- `{Component}`

## Map

- {Visible element, such as button loading state or toast placement} → [{subject}](docs/decisions/{subject}.md)
````

- **Rules**: link a decision contract only when one holds the reason and the
  detail, which stay there.
- **Reactions**: a rule the user turned down is a line too, with that rule in the
  place of what they saw.
- **Values**: write a look that no code holds yet without a source path. Use
  theme columns only for themes the project ships.
- **Map**: one line for each element whose look or behavior on screen a decision
  contract settles. Contracts about data, the repository, or how work is
  reviewed have none.
- An agent's own choice ends its line with `(agent's choice)`.

## When you create the file

Write the rules and map lines of every decision contract about screens that
already exists, and copy values and components once from their sources. After
that, the work that changes a source updates its section.

## Whenever you write the file

What the user settled under a heading this format does not have stays until it
stands as a rule, a reaction, or a value.

Codex reads `AGENTS.md` and Claude Code reads `CLAUDE.md`, so both have to carry
the line below, unless they already say so. Create `AGENTS.md` when only
`CLAUDE.md` exists. A `CLAUDE.md` that loads `AGENTS.md` needs no line of its own.

```md
- Work that builds or reviews screens reads `DESIGN.md` first.
```
