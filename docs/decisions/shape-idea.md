# Shape idea

## Decisions

- Start from a concrete problem and broad direction, investigate available
  evidence, and present a concrete draft for the user to correct.
- Shaping starts by itself, without the user naming it, when what to build is
  still unclear: more than one result could answer the request, which one it is
  changes what people see or use, and the user has not chosen. A request that
  already says its result is built without a spec, however large. The criterion
  sits in the skill's description, so one text serves every project; a project
  whose sessions do not list the skill points at that description.
- Look, tone, and character are the exception to drafting first. A change inside
  a surface that already runs takes them from it. When the work makes something
  new for people to look at, read, or use, or remakes its character, and nothing
  the user confirmed settles that character, hand over to `find-direction` before showing any candidate, unless the
  user passes, and check later candidates against the direction sentence it
  returns ([find-direction](find-direction.md)).
- What decides whether to ask is who chose the look, never which UI tool is
  installed, so one text serves a project with shadcn, Tailwind, plain CSS, or
  nothing. A look is chosen when the user, `DESIGN.md`,
  `docs/design-choices.md`, or a decision says so, the theme differs from what
  its tool generates, or the screens of the same kind already share one. The
  look a tool generates was chosen by nobody. A chosen look is followed and
  named in one line, a partly chosen one keeps its part, and only the rest is
  asked about.
- A direction settles the character, not the colors, type, and corners, and
  passing settles neither. Until the user picks those, candidates say theirs are
  provisional, and a comparison of two or three looks follows once the structure
  is chosen. A user who leaves the look to the agent gets it as an assumption,
  without that comparison.
- Close with `spec.md` as the stable product contract for implementation:
  user-visible outcomes, approved scope, observable acceptance criteria,
  settled constraints and rationale, assumptions, off-limits areas and
  reasons, deferred points, remaining risks, setup before implementation, and
  the post-release check.
  Record behavior rather than predicted files, functions, code structure,
  technical layers, or implementation steps.
- `spec.md` always carries a `## Post-release check` section under that exact
  English heading, `None.` when nothing waits on real use. Each check names the
  metric, the pass criterion, the period in days after release, a measurement
  file path inside the spec folder, and what to do when the criterion is not
  met. The measurement reports pass or fail itself, so the later session that
  runs it never copies or compares numbers. `merge` reads the section to open
  a check issue and `triage-issues` runs the measurement when it falls due;
  `shape-idea` only writes what those readers need.
- Every deferred point names what brings it back: a date, a condition on other
  work's result, or a tracker issue. A condition that is a post-release check
  falling short lives in that check's miss action instead. An issue the user
  has not given an ID for is listed at close-out as an issue to file, never
  created while shaping.
- Summarize that complete contract at close-out and make the approved change
  understandable and judgeable from the user's point of view. Choose the
  explanation and approved visual evidence that best reveal the intended
  experience and important downstream consequences, while keeping intended
  behavior distinct from implemented evidence. The presentation follows the
  shaped change rather than a fixed screen or report checklist.
- Link from `spec.md` the approved `prototype.html` when one exists and each
  decision contract the work depends on, because `implement` loads what the
  handoff explicitly links and does not read a sibling file merely because it is
  present. Preserve a link `build-prototype` wrote at its own close-out. Linked
  sources are pointed at rather than restated, and a link sits beside the
  product contract's fields rather than becoming one of them, so the enumeration
  above is unchanged.
- When the work depends on another spec folder finishing first, write a
  `Blocked by: docs/specs/<other>/` line beside those links, one per folder,
  with that exact English label in a spec of any language. It sits with the
  links, not in the contract's field list, and is repository information that
  `merge` mirrors into tracker blocking edges when a tracker is set up.
- When a tracker is set up and the user names the existing issue the work
  comes from, write an `Issue: <tracker>:<id>` line beside the same links in
  the convention's ID form. Shaping never searches the tracker by title and
  never creates an issue; the PR that first carries the folder creates one.
- Treat low-risk, reversible choices made by the AI as assumptions. A choice is
  settled when the user confirms it or it is made under explicitly delegated
  authority. Only a settled outcome that meets the reusable project-decision
  gate enters a decision contract; feature-local choices remain in the spec.
- Ask one consequential question at a time with a recommended answer and concise
  reason when a branch is expensive to get wrong. Between rendered variants the
  recommended answer waits until the user has chosen.
- Settle experiential questions through two or three rendered variants that
  differ only on the governing choice. Invoke `build-prototype` for a whole
  surface and for any choice between screen alternatives, because it also
  records what the user picked ([build-prototype](build-prototype.md)). Keep
  this decision layer separate from product screens: use only the component,
  screen, or related views needed to judge the question, integrate the user's
  choice into the existing prototype when present, discard the comparison, and
  resume shaping. Never treat a partial render as approval of the whole
  surface. When the user asks for explanation, invoke `explain-visually`.
- Mirror flows, state models, and relationships with one diagram when they have
  multiple branches, transitions, or links before moving to a downstream
  decision. Ask at most one question about an unresolved part of the diagram and
  wait for the response. Keep a linear structure that fits in one sentence in
  prose.
- When a proposed decision depends on information only the user can know, state
  that information and ask whether it applies. Check conditions the agent can
  verify instead of pushing them back to the user.
- Ground visible and interactive decisions in the current surface, treating it
  as evidence rather than an automatic comparison option. Show the baseline
  only when the unresolved choice depends on comparing it with the candidate.
  Use a runnable candidate when available; otherwise render a sufficient
  substitute. Verify only the states needed for a trustworthy comparison before
  the user judges one unresolved experiential decision.
- Writes are limited to the spec folder, glossary, current decision contracts,
  `docs/design-choices.md`, the root `DESIGN.md` and its read route that
  recording a direction or a screen decision updates, and current vendor agent
  context. Product source, configuration, and dependencies do not change
  during shaping, including edits meant to be reverted. Experiments,
  benchmarks, dependency checks, and previews run in a scratch directory
  outside the working tree; when none can answer a question, the choice is
  recorded as an assumption with its risk. The working tree is checked at the
  start and again before `spec.md` is written; only changes the session made
  outside the allowed paths are reverted, and uncommitted work that predates
  the session is left alone.
- When a framework or hosted service settles during shaping, establish its
  current agent context through `add-stack-context`, which owns discovery,
  source acceptance, live routes to vendor guidance, and the accounting for
  the technology before shaping continues.
- Ground any conclusion about a third-party package or tool in evidence of how
  it actually behaves — its own source, documentation, releases, and maintainer
  statements — and confirm it against this project's versions in a scratch copy
  before building on it or working around it. Record what was checked, what
  fell short, and the upstream change that would reopen the decision.

## Boundaries

- Keep technical experiments, benchmarks, variants, comparison renders, and
  component previews disposable. Preserve `prototype.html` only when it covers
  the whole surface and the user explicitly approved it as the prototype.
- Separate functional verification from the user's experiential judgment.
- Record unresolved product-change requests as deferred points and their
  possible impact as remaining risks. A deferred branch is never a settled
  constraint. Interim behavior the product needs while it stays open is written
  under the deferred point, naming the decision that replaces it, and marked
  interim wherever the contract restates it so it can be built and tested.
- Write the complete product contract to `docs/specs/<slug>/spec.md` and keep
  feature-local decisions there.
- If code contradicts a user statement or current decision contract, surface
  the conflict rather than treating code as the decision-maker.

## Why

People correct concrete drafts more reliably than they answer blank questions.
A draft also pulls the user toward itself, which is wanted for behavior and
scope but not for the character of a work.
The settlement boundary prevents the same mechanism from silently turning an AI
default into a reusable project decision. Visual reactions expose experiential
misalignment that prose cannot settle, while the write boundary prevents a
shaping session from sliding into implementation.

## Reconsider when

- Explicitly delegated decision classes repeatedly produce project decisions
  the user later overturns.
- Forward tests show models consistently surface human-known overturning
  conditions without the instruction.
- Product-code edits during shaping stop recurring, allowing the explicit write
  boundary to be pruned.
- Deferred branches stop appearing in approved scope and acceptance criteria
  without the instruction.

## Still-rejected alternatives

- Asking the user every small question — it spends attention on reversible
  defaults that a stated assumption can safely expose.
- Settling every product's look at its start, by picking among three screens —
  it adds a step for someone who already chose a theme or has running screens.
- A branch per UI tool — the tool does not say whether anyone chose its look,
  and each new tool would need another branch.
- Always shaping before a feature, or a list of kinds of work that need a spec
  — in 37 shaped sessions of 2026-12 small settled fixes were given a spec too,
  and size or kind does not tell whether the user has chosen.
- Treating silence or lack of correction as evidence that a choice settled — a
  well-written draft can hide its wrong part inside mostly correct content.
- Describing experiential alternatives only in prose — users must imagine the
  very difference the session needs them to judge.
- Editing product code while shaping — it mixes alignment and implementation
  and leaves unreviewed source changes behind.
- Enforcing the write boundary with a Claude Code hook — a mechanical block is
  the wrong axis as models improve, reaches only one client, misses writes made
  through the shell, and outlives the shaping turn for the rest of the session.
  The observed edits followed gaps in the instruction rather than ignoring it,
  so the instruction was the thing to fix.
- Building a custom workaround before establishing how the dependency behaves —
  it repeats solved work, loses the provenance of the answer, and defends the
  workaround with reasoning the evidence would have corrected.
- Naming a fixed lookup order or specific research tools — the observed failure
  is concluding without evidence, not consulting the wrong source, and a fixed
  order strands the session when the named source is unreachable.
- Treating community posts as a source tier — no session in the recorded set
  settled a dependency question from Stack Overflow, Reddit, or a forum.

## Evidence worth preserving

- 2026-12-30, `skill-evals/shape-idea/regression/design-starts`, two runs per
  case on `claude-sonnet-5-6`, judge `claude-opus-5-5`: the same request against
  products whose look is settled to different degrees, on shadcn, Tailwind,
  plain CSS, and nothing. 9 of 17 cases failed with the earlier text and none
  with the new one. The earlier text asked about taste over a theme the user had
  chosen, and after a pass it compared layouts only, so an installed default
  became the product's look without anyone being told. An automated review then
  found that the first new wording let a direction sentence settle the colors,
  and that an app's look settled its first landing page; both have cases now.
  Every case is a single turn.
- On 2026-12-28 the description was fitted to requests that only say to add or
  change something in a small app (Sonnet 5.6, 2 runs each). Naming the
  criterion alone, "if what to build is still unclear", left 3 of 5 such
  requests uncalled in every run, because the agent took its own pick for the
  user's. Naming what the request looks like, a wish or a problem that leaves
  the result open, called the skill on all of them, and on 12 of 12 held-out
  requests against 9 of 12 before.
- Forward runs on 2026-11-11 (Opus 5.5) checked the `Post-release check`
  section and deferred-point reopening. With the previous text, a caption
  feature whose user set a 14-day edit-rate target wrote that target under a
  free-form heading with no measurement file, and its deferred points named
  nothing that would reopen them. With the new text, 4 of 4 runs wrote the
  five fields with a spec-folder measurement that prints pass or fail, and
  folded the deferred model upgrade into the miss action or tied it to the
  check's result. One of two runs on a share-link change with no success
  measure invented a check (expired-link access count); after adding that a
  check needs a user-set measure or a decision waiting on real use, 3 of 3
  reruns and 3 of 3 runs on a held-out recent-searches control wrote `None.`,
  and every run with a deferred point lacking an issue ID listed it as an
  issue to file without creating one.
- A 32-run suite over 22 cases (24 runs on the revised wording, 8 of them
  repeated on the previous one) recorded no write outside the allowed paths in
  any run, including two cases whose fixtures are runnable apps: neither
  version touched product source or added a dependency, and both kept
  experiments outside the working tree. Two findings drove further changes. One
  run deferred an unsettled last-owner policy yet still wrote its interim guard
  into approved scope and two acceptance criteria, which the deferred-branch
  rule now forbids. Two attempts to fix this by placement failed: told to keep
  the branch out of scope and criteria, and then told to write interim behavior
  only under the deferred point, reruns both stated the interim guard in scope
  and criteria anyway, producing specs whose deferred section contradicted
  their own criteria list. The pressure is real, since an implementer needs the
  guard stated to build and test it, so the rule now governs labelling and the
  settled-constraint list rather than placement. The cases relying on a runnable surface and a component
  preview could not exercise those assertions against empty fixtures, so both
  now ship runnable apps.
- Product-code edits recurred with stronger models under the earlier wording,
  which limited only "durable" writes and asked to keep experiments
  "temporary". Read together, those two sentences permitted editing source with
  the intent to revert, and "confirm it in this project" invited installing a
  dependency into the project. The wording also gave no reason for the boundary
  and no alternative when an experiment seemed to need a code change. The
  revision names the reason, sends experiments to a scratch directory outside
  the working tree, falls back to a recorded assumption and risk, and adds a
  working-tree check before `spec.md`.
- Across fourteen recorded sessions, the decisive source was the installed
  package's own source or type definitions, confirmed by local reproduction;
  official docs and issue threads explained or corroborated. Maintainer
  statements in issues decided twice. No session settled a question from Stack
  Overflow or Reddit. Escalation past the agent's own guess was almost always
  user-prompted, and usually after a workaround had been started.
- A blind two-by-two forward run on one brief carrying two planted dependency
  questions found both control runs specifying a transport with no evidence
  that it existed, one defending it with reasoning that did not bear on the
  question. Neither revised run did. Both revised runs instead found another
  route once the obvious lookups failed — one by installing and measuring the
  dependency, one by reaching the vendor's own help documentation — and the
  measured run's numbers changed its acceptance criteria. Cost did not separate
  by condition; the cheapest and most expensive runs shared the same wording.
  Two runs per condition detect only large differences, and web search was
  unavailable throughout, so the comparison ran under harsher conditions than
  normal.
- Grading those four runs blind against the retained eval assertions split
  transport-without-evidence exactly along the wording boundary. A separate
  assertion caught a revised run asserting that vendor agent context existed
  after its only check returned an error, so the wording does not remove
  overclaiming on its own. Assertions about grounding the dependency and about
  finishing without a question passed everywhere and were kept or dropped on
  that basis rather than on the split they failed to produce.
- A non-interactive shaping run that settled an app-wide toast rule had
  `project-knowledge` create root `DESIGN.md` and its `AGENTS.md` read route.
  Under the earlier allowed-path list the pre-spec check deleted both, leaving
  the contract without its map line; with `DESIGN.md` and its read route
  allowed, the same run kept them.
