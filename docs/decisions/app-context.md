# App context

## Decisions

- `PRODUCT.md` at the repository root is the single canonical app-level
  context file. It is written for AI: it carries the product meaning an agent
  cannot read from code, so the agent fills gaps with the user's intent
  instead of a plausible average. The user settles its meaning in
  conversation rather than by reviewing the document.
- The app-level context is a concise, product-only account of the application.
  It carries:
  - a one-sentence definition of the app
  - the direction: what the product is for and what it gives up for that, and
    one thing a neighbouring product could not truthfully say, when there is one
  - primary users and the situations in which they use it
  - the problem and current alternatives
  - the user change the app promises
  - the app's recurring core loop
  - the key journeys, one line each
  - app-wide capabilities and product boundaries
  - success signals
  - material assumptions and unknowns
- A journey belongs in `PRODUCT.md` when breaking it would keep the user from
  receiving the promised change. Each line says who accomplishes what, without
  screens, steps, accounts, or test paths. A journey that must work but does
  not carry the promise, such as deleting an account in a product that promises
  nothing about it, is left to the project's end-to-end tests. Those tests, one
  per journey, are the complete list; no separate list document exists.
  After an interview `define-product` draws the journeys from the settled core
  loop and promised change and marks them as its choice, because `implement`
  picks what to verify from them. A file written straight from a complete
  request holds only what the user said.
- Keep the document current as the product premise changes. Record a belief as
  an assumption or an unknown only when the user accepted it as one.
- `define-product` asks three things, one per reply, and skips what the user
  already said. It asks for one real use scene, openly and without examples,
  because only the user knows it. Then it shows a few distinct candidates for
  the promised change, or for the core loop when that is what is open, marks
  them as AI proposals, and says what each gives up. Then it puts two things the
  user said that cannot both hold side by side and asks which one goes.
- That last pair comes from the user's own words. Options the agent invents
  become a draft that people edit instead of a choice they make.
- The user remains the authority for product meaning. A line is theirs when they
  said it or picked it. When they cannot answer a question, or tell the agent to
  decide, the agent chooses one specific direction that gives something up,
  writes the file, ends each line it chose with `(default: nobody chose it)`, and says
  which lines those are. The mark goes when the user confirms or replaces the
  line, and nothing marked is reported as settled. When the user limits what they
  hand over, the agent chooses only that.
- `PRODUCT.md` is reopened when its meaning changes, not on a schedule. One
  line in the project's shared section ([skill-design](skill-design.md)) makes
  any session that settles such a change propose the sentence to revise, and
  `triage-issues` does the same when a post-release result contradicts or
  answers a sentence. The user confirms before `define-product` revises the
  file.
- `define-product` owns deliberate product-definition work: it alone creates the
  file and revises its product meaning. It writes once the three questions are
  answered, or at once when a request asks for the file and already gives the
  users, the problem, the promised change, and the core loop. It shows no full
  draft for approval first. `maintain-project-context` may periodically remove
  duplication, reconcile wording with already-settled product decisions, and
  surface stale or conflicting claims, but it must not infer new product intent
  from code, shipped work, or silence.
- `shape-idea` reads `PRODUCT.md` when it exists but does not create or edit it.
  When the file has no direction, it asks the one question about what to give up
  and hands the answer to `define-product`, which revises that section, leaves
  the rest as it is, and hands back.

## Boundaries

- Exclude technology stacks, architecture, database or file structure,
  repository mechanics, implementation plans, individual screens, detailed
  feature requirements, and work-unit acceptance criteria.
- What the product looks like and how it reacts belongs in `DESIGN.md`, which
  the user's reactions to real results fill. `PRODUCT.md` never repeats it.
- App-wide capabilities describe stable product boundaries rather than a
  catalog of planned features.
- Silence hands nothing over. While the users, the problem, the promised change,
  or the core loop is open and the user has not handed it over, `define-product`
  asks before writing. Any other section they did not address says `Not covered
  yet.` rather than `None identified.`, so no later reader takes the gap for a
  decision.
- A maintenance pass may edit the file without reopening product definition
  only when the resulting meaning is already explicit in authoritative project
  context. Ambiguous changes return to the user or `define-product`.

## Why

The context exists to preserve what the app is and why it matters across many
work units. Mixing technical and work-unit detail into the same always-relevant
surface makes it grow, stale, and compete with the specific context later work
needs. A product-only boundary gives shaping a stable premise without replacing
specs, project decisions, repository instructions, or stack documentation.

A root `PRODUCT.md` gives human collaborators and different agent harnesses one
predictable, vendor-neutral address without conflating product meaning with the
repository usage guide or a work-unit spec.

The interview protects a different boundary from work-unit shaping: much of the
product direction already exists in the user's head as tacit knowledge, so the
task is to draw it out without replacing it with a smooth AI completion.
Starting from an actual use scene reveals the user's situation and current
behavior without anchoring them to an invented audience or solution detail.
Tacit knowledge is easier to recognize than to state, so after that scene the
user reacts to candidates instead of answering open questions alone.

A direction is what decides a later choice, and it decides nothing until it
gives something up. Qualities such as "simple" or "trustworthy" fit every
product, which is why the direction replaced the section of experience
principles. Someone who does not know their direction still needs a result to
react to, and a marked line is easier to correct than a question they cannot
answer.

Code shows which journeys are possible, not which ones matter. Without the list,
each verification run derives its own representative journey from the core loop
and asks again when the loop allows several readings. Listing every journey that
must work would turn the product account into a checklist.

## Reconsider when

- Repeated shaping sessions cannot recover an app-wide product constraint from
  this content without reopening the same product question.
- The document routinely grows beyond a quickly reviewable product overview or
  duplicates another authoritative artifact.

## Still-rejected alternatives

- A broad project-knowledge file mixing product, stack, architecture, data, and
  visual rules — those subjects change at different rates and already have
  separate owners in the workflow.
- A marketing one-pager — persuasion, company background, and sales calls to
  action do not help an AI preserve the product premise for later work.
- Open questions only, with no candidates until the user asks for help — it
  blocked invented meaning, but it also blocked the easiest way to surface
  meaning the user recognizes and cannot state. A candidate enters the file
  only when the user picks it, or as a marked choice when they hand it over.
- Stopping until the user names a choice, its criteria, and its limits — a person
  who does not know cannot name them, so the skill ended with a question and no
  file for exactly the people who asked it to decide.
- One finished draft for approval — it invites approval without judgment;
  candidates with what each gives up make the user choose.
- A separate document that lists every journey — it drifts from the tests that
  check those journeys.
- A vendor-specific context path or `docs/product.md` — the canonical product
  premise becomes less predictable to find across repositories and harnesses.

## Evidence worth preserving

- Three fresh runs received only `/define-product 웹 페이지 URL을 Markdown으로
  변환해 LLM으로 바로 넘기는 서비스.` Two immediately wrote `PRODUCT.md` and
  invented users, current workarounds, boundaries, experience principles, and
  success signals. The third waited for one answer but first invented the same
  kinds of meaning and recommended a transfer method. This repeated failure
  justifies asking first. The harm was invented meaning treated as settled, not
  the act of proposing, so a choice the agent makes is marked.
- On 2026-12-30 two fresh runs of the earlier skill, asked to "decide something
  reasonable and write PRODUCT.md" by a user who did not know who uses the app
  or what the problem is, both stopped with a question and wrote no file.
- [Kiro steering](https://kiro.dev/docs/steering/) separates `product.md` from
  `tech.md` and `structure.md`, while loading all three as persistent project
  context.
- [Replit custom templates](https://docs.replit.com/teams/custom-templates)
  document a mutable `replit.md` as living project context, and
  [Lovable project knowledge](https://docs.lovable.dev/features/knowledge)
  recommends keeping persistent project knowledge concise and current.
