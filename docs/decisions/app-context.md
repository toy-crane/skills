# App context

## Decisions

- `PRODUCT.md` at the repository root is the single canonical app-level
  context file. It is written for AI: it carries the product meaning an agent
  cannot read from code, so the agent fills gaps with the user's intent
  instead of a plausible average. The user confirms its meaning in
  conversation rather than by reviewing the document.
- The app-level context is a concise, product-only account of the application.
  It carries:
  - a one-sentence definition of the app
  - primary users and the situations in which they use it
  - the problem and current alternatives
  - the user change the app promises
  - the app's recurring core loop
  - the key journeys, one line each
  - app-wide capabilities and product boundaries
  - user-experience principles
  - success signals
  - material assumptions and unknowns
- A journey belongs in `PRODUCT.md` when breaking it would keep the user from
  receiving the promised change. Each line says who accomplishes what, without
  screens, steps, accounts, or test paths. A journey that must work but does
  not carry the promise, such as deleting an account in a product that promises
  nothing about it, is left to the project's end-to-end tests. Those tests, one
  per journey, are the complete list; no separate list document exists.
- Keep the document current as the product premise changes. Record unsupported
  beliefs only as user-accepted assumptions or intentional unknowns instead of
  turning them into product facts.
- The user remains the authority for product meaning. A rough direction starts
  the `define-product` interview but does not authorize the AI to infer an
  unstated user, situation, problem, current alternative, promised change, core
  loop, boundary, experience principle, or success signal. Product meaning is
  settled through the user's direct confirmation or explicit delegation for a
  clearly scoped choice.
- The document fields are a check on the completed definition, not a
  questionnaire. `define-product` starts from a concrete use scene, asks only
  questions whose answers could change the product, and uses the user's natural
  answers to draft the fields.
- The first use scene is asked openly, without candidates, because only the
  user knows it. Once it is known, `define-product` shows a few distinct
  candidates for one unsettled meaning at a time, marks them as AI proposals,
  says what each gives up, and leaves room to reject them all. A candidate
  enters `PRODUCT.md` only after the user confirms it.
- `PRODUCT.md` is reopened when its meaning changes, not on a schedule. One
  line in the project's shared section ([skill-design](skill-design.md)) makes
  any session that settles such a change propose the sentence to revise, and
  `triage-issues` does the same when a post-release result contradicts or
  answers a sentence. The user confirms before `define-product` revises the
  file.
- `define-product` owns deliberate product-definition work: it creates the file
  and revises its product meaning with the user. It writes only after the user
  confirms the full direction; a complete initial direction plus an explicit
  request to write may serve as that confirmation when no material meaning has
  to be guessed. `maintain-project-context` may periodically remove duplication,
  reconcile wording with already-settled product decisions, and surface stale
  or conflicting claims, but it must not infer new product intent from code,
  shipped work, or silence.
- `shape-idea` reads `PRODUCT.md` when it exists but does not create or edit it.

## Boundaries

- Exclude technology stacks, architecture, database or file structure,
  repository mechanics, implementation plans, individual screens, detailed
  feature requirements, and work-unit acceptance criteria.
- Experience principles describe how using the product should feel or what the
  experience should protect. Concrete visual systems, component rules, and
  screen designs belong in their existing project or work-unit artifacts.
- App-wide capabilities describe stable product boundaries rather than a
  catalog of planned features.
- Missing information does not become an assumption or unknown through silence.
  When a request complete enough to write left a less central section
  unaddressed, that section says `Not covered yet.` rather than `None
  identified.`, so no later reader takes the gap for a decision.
  Record it in that state only after the user accepts the assumption or chooses
  to leave the point unknown. If the central user, situation, problem, current
  alternative, promised change, or core loop remains a guess, continue the
  interview instead of creating `PRODUCT.md`.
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
  meaning the user recognizes and cannot state. The confirmation boundary
  already keeps invented meaning out of the file.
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
  justifies an explicit interview and confirmation boundary. The harm was
  invented meaning treated as settled, not the act of proposing.
- [Kiro steering](https://kiro.dev/docs/steering/) separates `product.md` from
  `tech.md` and `structure.md`, while loading all three as persistent project
  context.
- [Replit custom templates](https://docs.replit.com/teams/custom-templates)
  document a mutable `replit.md` as living project context, and
  [Lovable project knowledge](https://docs.lovable.dev/features/knowledge)
  recommends keeping persistent project knowledge concise and current.
