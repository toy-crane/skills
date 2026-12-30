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
- Every spec says what a person comes to this screen or piece of work to do:
  decide, get something done, understand, or enjoy. `shape-idea` draws it from
  the direction in `PRODUCT.md` and asks only when it cannot. Without a
  direction it asks what to give up, when the work makes something new for people
  to look at, read, or use, and hands the answer to `define-product`. It never
  asks about look, tone, or taste ([point-of-view](point-of-view.md)).
- `shape-idea` alone writes `spec.md`, both a new one and the revision of one
  that later work made stale. The form is in the skill's `templates/spec.md`,
  read when a spec is written or revised. It holds behavior and decisions, not
  predicted files, functions, code structure, or steps, and keeps the headings
  and lines that scripts and other skills read in exact English.
- A revision takes one folder, named by the user or handed over by `implement`
  or `self-ship`, and compares it with what changed since its last commit. What
  decides is whether the approved meaning survives, not how cheap the edit is: a
  correction that keeps it is made in place as an assumption the user can
  override, and one that would change it is left as approved and asked about.
  A caller that asks everything in one go gets all the questions together.
  Product source stays as it is even when the same request asks to change it.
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
- Close by telling the user what will change for the people who use it, as
  something decided and not yet built, with the setup items, the post-release
  checks, and the deferred points that need an issue.
- Link from `spec.md` the approved `prototype.html` when one exists and each
  decision contract the work depends on, because `implement` loads what the
  handoff explicitly links and does not read a sibling file merely because it is
  present. `build-prototype` saves the approved file and writes no spec. Linked
  sources are pointed at rather than restated.
- When the work depends on another spec folder finishing first, write a
  `Blocked by: docs/specs/<other>/` line beside those links, one per folder,
  with that exact English label in a spec of any language. It is repository
  information that `merge` mirrors into tracker blocking edges when a tracker is
  set up.
- When a tracker is set up and the user names the existing issue the work
  comes from, write an `Issue: <tracker>:<id>` line beside the same links in
  the convention's ID form. Shaping never searches the tracker by title and
  never creates an issue; the PR that first carries the folder creates one.
- Treat low-risk, reversible choices made by the AI as assumptions. A choice is
  settled when the user confirms it or it is made under explicitly delegated
  authority. Only a settled outcome that meets the reusable project-decision
  gate enters a decision contract; feature-local choices remain in the spec.
- Ask one consequential question at a time with a recommended answer and concise
  reason when a branch is expensive to get wrong.
- Settle a choice the user has to see or try through `build-prototype`, which
  renders the alternatives and hands back what the user chose. Between screen
  alternatives the recommended answer waits until the user has chosen or asks.
  Never treat a partial render as approval of the whole surface. When the user
  asks for an explanation, invoke `explain-visually`.
- The skill itself writes only spec folders; the skills it invokes write the
  files they own. Product source, configuration, and dependencies do not change
  during shaping, including edits meant to be reverted. Experiments, dependency
  checks, and previews run in a scratch directory outside the working tree.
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
scope but not for what the work gives up or how it should look.
The settlement boundary prevents the same mechanism from silently turning an AI
default into a reusable project decision. Visual reactions expose experiential
misalignment that prose cannot settle, while the write boundary prevents a
shaping session from sliding into implementation.

## Reconsider when

- Explicitly delegated decision classes repeatedly produce project decisions
  the user later overturns.
- Product-code edits during shaping stop recurring, allowing the explicit write
  boundary to be pruned.
- Deferred branches stop appearing in approved scope and acceptance criteria
  without the instruction.

## Still-rejected alternatives

- Asking the user every small question — it spends attention on reversible
  defaults that a stated assumption can safely expose.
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

- 2026-12-30, the text cut from 2,951 to 1,403 words while it took over revising
  a stale spec (Sonnet 5.6, 2 runs per case). Cutting too far showed in three
  places, and each got its sentence back. Without a line that keeps the
  untouched parts of a revised spec closed, runs reworded an approved criterion
  and raised a second question about an old ambiguity. Without a line that says
  what setup is not, a spec listed the app and a device as setup. Without the
  exception for work the user calls settled, one run chose a direction and
  created `PRODUCT.md` for a CSV export whose every decision was given.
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
