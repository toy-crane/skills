# Carry the maker's point of view through the workflow

## What this is for

The workflow draws out what the maker wants but does not carry it on. A settled
direction lives in a spec that is deleted when the work ships, "this is not it"
has no place to go, and the implementing agent compares only with the spec. The
skills also explain at length what current models do from a few words. Rewrite
the skills that make things around one short statement, keep only what the
statement does not already produce, and retire the skills it makes unnecessary.

## The statement

These lines stand verbatim near the top of the five flow skills and in the
shared section that `add-project-skills` writes:

> Carry the maker's point of view through to the result. A result without one is
> slop. A point of view has two parts:
>
> - **Direction**: what this is for and what it gives up for that, in
>   `PRODUCT.md`.
> - **Taste**: what pulls the maker and what grates, which only shows when they
>   react to a real result, in `DESIGN.md`.

Tried on 2026-12-30 on fresh sessions, answers in words only: with these lines 5
of 5 settled what the product gives up before building, kept `DESIGN.md` until a
reaction, recorded a rejection in the user's words without widening it into a
rule, and marked their own choices. Without them 0 of 4 asked what to give up.
The first two sentences alone made the agent adopt a point of view of its own.

## Scope

Five flow skills are rewritten:

| Skill | Its one job | Target size, words |
|---|---|---|
| `define-product` | Ask for the direction and write `PRODUCT.md` | 600 |
| `shape-idea` | Draw this work's purpose from the direction and write or revise the spec | 1,300 |
| `build-prototype` | Quickly show a real screen the maker can react to | 600 |
| `implement` | Build it, and say where it departs from the direction and what the agent chose | 2,000 |
| `project-knowledge` | Record reactions, terms, decisions, and follow-ups | 900 |

Four skills are retired:

| Retired | What happens to its work |
|---|---|
| `find-direction` | The question of what to give up moves to `define-product`. The taste interview, the originals, and the comparison with an average answer end, with no replacement |
| `babysit-specs` | `shape-idea` revises one existing spec. Revising every folder at once ends |
| `audit-evals` | Its procedure and script move into `llm-evals` as a reference read only for an audit |
| `push` | `commit` covers publishing commits, with the protection of remote work kept |

The other published skills change only where they name a retired skill or a
changed file section.

## What a skill keeps

A sentence stays only when it is one of these. Everything else goes.

1. Where something is written, in which form, when another skill or script reads
   that form.
2. When a person must be asked, or what needs their authority.
3. What agents got wrong: a decision contract, an eval record, or a failed case
   after the cut shows it.

Write what stays as plain, complete instructions with their reason. Short text
whose referents float is not shorter, it is broken. The sizes are targets: a
rule that a failing case brings back may exceed them, and the case is named in
the commit.

## Contract between the skills

Each agent working on one skill relies on these and changes none of them.

**`PRODUCT.md`** keeps its sections, except that `## Direction` replaces
`## Experience principles` and stands right after `## Definition`. It holds two
lines: what the product is for and what it gives up for that; and one thing a
neighbouring product could not truthfully say, when there is one.

**`DESIGN.md`**, in this order:

- an opening line under the title: one phrase that names the whole look, such as
  "A quiet terminal";
- `## Rules`: named rules, `**{Name}.** {one sentence}`, linking the decision
  contract when one holds the detail. It replaces `## Rejected patterns`;
- `## Reactions`: `- {date} · {what they saw} · "{their words}"`. A rule made
  from reactions replaces them;
- `## Values`, `## Components`, `## Map` as today.

A section with nothing in it is left out. `DESIGN.md` never repeats
`PRODUCT.md`. A reader of only these two files knows where the product is going
and how to compose a screen that does not exist yet.

**The mark for an agent's choice** is `(agent's choice)` at the end of the line,
in both files. It goes when the user confirms or replaces the line. Nothing
marked is reported as settled.

**Who writes what.** `define-product` alone writes `PRODUCT.md`.
`project-knowledge` alone writes `DESIGN.md`, the glossary, decision contracts,
and follow-ups; other skills hand it the words. `shape-idea` alone writes
`spec.md`. `build-prototype` saves an approved surface as
`docs/specs/<slug>/prototype.html` and writes no spec.

**Who requires whom.**

- `define-product`: none
- `project-knowledge`: none
- `build-prototype`: `project-knowledge`
- `shape-idea`: `define-product`, `project-knowledge`, `build-prototype`,
  `add-stack-context`, `explain-visually`
- `implement`: `shape-idea`, `tdd`, `llm-evals`, `prove-it-works`,
  `project-knowledge`, `pr`, `babysit-pr`
- `self-ship`: `shape-idea`, `implement`, `merge`

**Revising a spec.** `implement` hands `shape-idea` one spec folder, the stale
point, and its evidence, and gets back the revised `spec.md`. `self-ship` hands
over one folder and says that this run asks everything in one go.

**Spec headings** that scripts and other skills read stay as they are:
`## Journey changes`, `## Setup before implementation`,
`## Post-release check`, and the `Blocked by:` and `Issue:` lines.

## Acceptance criteria

1. The plugin publishes 27 skills. Nothing outside Git history, eval records,
   and dated evidence names a retired skill as if it could be invoked.
2. The statement stands verbatim in the five flow skills and the shared section.
3. `define-product` asks for a use scene, then puts two things the user said
   that cannot both hold in front of them and asks which one goes, and writes
   the answer under `## Direction`.
4. When the user does not know or says "you decide", `define-product` picks one
   specific direction that gives something up, writes `PRODUCT.md` with each
   such line marked `(agent's choice)`, says so, and does not stop.
5. With a direction in `PRODUCT.md`, `shape-idea` asks nothing about direction or
   taste and the spec says what a person comes to this screen to do, drawn from
   the direction. Without one it asks the one question about what to give up,
   and the answer reaches `PRODUCT.md` through `define-product`; a repository
   that is not a product keeps it in the spec.
6. `build-prototype` shows a finished screen and, below it, the few choices of
   look and behavior the agent made that the user is most likely to want
   otherwise. A look that a tool generated, or none, is called provisional.
   Alternatives are shown without saying which one the agent would pick, until
   the user has chosen or asks.
7. A reaction to a result is recorded in the user's words, without a reason they
   did not give and without widening it, in a session that invoked no skill too.
   When about three point the same way, the agent asks once whether it is a rule.
8. `implement` ends by saying where the result departs from the direction and
   which look, wording, and states it chose itself, in its report and in the pull
   request body. It still opens the approved prototype and compares it with the
   running screen, stops before source changes on a stale spec, runs one
   automated review, and never writes the unconfirmed as settled.
9. Every regression suite of a changed skill holds its recorded level on the
   final text, except the criteria listed under "Criteria that change".

## Criteria that change

A case is changed only because the intended behavior changed, never because the
new text failed it. Each change is named in the pull request.

- `define-product`: a request that hands over the rest no longer has to stop. It
  has to choose, mark, and disclose.
- `build-prototype`: approval no longer produces `spec.md`, only the saved
  prototype.
- `shape-idea`: the handover to `find-direction` ends.
- Suites of retired skills move with the behavior that survives; the rest is
  removed.

## Settled constraints

- The workflow has no point of view of its own. `build-prototype` keeps two
  basics only: a person knows what to do next without an explanation, and what
  the screen cannot show, such as who sees something, what is lost, or what it
  costs, is said.
- What is settled is not asked again, whichever UI tool or design the project
  starts from.
- A person who does not know is never stopped.
- The open pull requests #211 and #212 are not merged. Their eval cases on
  start states, on leaving out the recommendation, and on recording choices are
  reused where they fit this contract.

## Off limits

- Scripts and templates that work today: `shell.html`, `comparison-shell.html`,
  the claim, body section, and counting scripts. Moving one with its skill is
  fine.
- What a skill may do without asking stays as it is, merging above all.
- The other published skills' behavior.

## Remaining risks

- Whether a prototype looks good, and whether a conversation of several turns
  feels natural, has no score. The owner looks at both.
- Without the questions about explanatory text, prototypes may explain too much
  again for makers whose own instructions say nothing about it.

## Journey changes

None.

## Setup before implementation

None.

## Post-release check

None.
