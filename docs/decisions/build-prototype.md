# Build prototype

## Decisions

- Share an address the user can open. Where they will review it and how to host
  it are the agent's judgment: the skill asks nothing by rule and prescribes no
  platform.
- Accept `effort=standard` and `effort=high`, with `standard` as the
  recommended default. Hold one base completion gate fixed across both values:
  finished visual quality, complete requested screen and relevant-state
  coverage, working intended interactions and reset paths, browser exercise at
  every declared layout, correction of every reproduced defect found during
  that inspection, and a runnable address for the user. `standard` is complete
  when that gate passes. `high` passes the same gate, then broadens mismatch
  discovery across same-coordinate reference fidelity and layout or interaction
  robustness, independently reproduces material candidates, corrects only the
  verified set, and rechecks surfaces that share the changed token, component,
  or shell behavior. Delegate the audit to one fresh reviewer subagent at high
  model effort and supply the raw reference plus candidate artifact without the
  builder's findings. Report the audited coverage and any coordinate or
  fidelity claim left unverified; the skill carries no substitute procedure for
  a host without subagents or a surface without a reference.
- Build every screen of the surface in one self-contained HTML file with shared
  design tokens, realistic dummy data, relevant edge states, and the pinned
  review shell.
- Keep one review bar for the prototype and the comparison: one line that never
  wraps, with fixed places. What to look at is on the left, a screen menu joined
  to the menu of that screen's states; which alternative is in the middle; how to
  look is on the right, one or two frames, the layouts, and a "⋯" menu for the
  rest. Every control has the same height, corner, ground, and text size, and
  only the chosen one is white. A list that can grow is a menu, two or three
  fixed choices are a segment, and what is rarely used goes into "⋯". A control
  with one choice is not shown, and what a narrow window has no room for moves
  into "⋯" instead of wrapping.
- The bar carries no explaining words. It speaks the product's language: in
  Korean a state is "상황" and the usual one is "평소", so a preset reads as a
  moment, "비어 있을 때". The question a comparison asks stays in the
  conversation and in the page title.
- Admit a further control only when it varies the whole surface the way layout
  and theme do, holds its width as the surface grows, and carries no review
  semantics. Keep product pixels limited to UI an end user could see; review
  notes, rationale, and change summaries stay in the conversation. Each screen
  entry names one product destination or distinct surface without
  current/proposed labels, variants, steps, counts, or indexes; screen order is
  not product progress.
- A screen speaks for itself: it is finished when the person using it knows what
  to do next without an explanation. The skill states that purpose and four
  questions to ask of every screen, and leaves the wording and placement to the
  builder. Three of them take things away: a better name, default, or structure
  replaces an explanation; every sentence, value, and badge earns its place; and
  a settled rule shows in what the product does instead of being recited. The
  fourth puts things back: what the screen cannot show, such as who sees
  something, what is lost, or what it costs, is said. They apply to what is being
  designed: a frame that shows the current product, or a screen regenerated to
  match it, keeps the product's text and parts. A product's own ruling on a
  sentence belongs in that product's decisions, which the skill reads.
- A prototype is built without waiting for a look. When nobody chose the look it
  is built in, whether a UI tool generated it, it is the template's, or the
  agent made it, the list of what the agent decided opens with that and offers
  to compare looks. [shape-idea](shape-idea.md) says when a look counts as
  chosen.
- When the user settled a direction for the work, check each comparison
  alternative against it before showing it and ask which one serves it. A
  question about which looks better invites the average answer.
- A comparison is shown without the agent's own pick, unless the user asks for
  it. After the choice the agent asks once what drew them, takes any answer or
  none, and only then says what it would have picked.
- A prototype is presented with a short list of what the agent decided without
  being told, each with the alternative it passed over, kept while building. The
  user changes what matters to them; what they do not mention stays an
  assumption and is never recorded as their taste.
- Each choice, and each of those the user changes or rejects, leaves one line
  in the product's `docs/design-choices.md`: what was picked, what was passed
  over, and the user's own words; a reason they did not give is left out. About
  three lines pointing the same way become a question, and only the user's yes
  makes a rule, which goes into a decision contract. A no is written down too,
  and a choice made after the agent told its pick is marked and not counted.
  The record stays in the product, because the same person may judge two
  products by different eyes, and the skill names nobody's taste.
- Treat states as representative direct-entry presets. Supply `Default`
  automatically and add only important multi-step results, forced data or error
  conditions, and materially different screen structures. Keep obvious
  one-click-entry and transient interaction states in the prototype itself even
  when they look substantially different. Synchronize the bar both when an
  interaction enters a declared preset and when it returns to `Default`.
- Show the dark mode switch only when the prototype declares a dark token set
  beside its light one. Without one the prototype carries no theme control, and
  the shell's minimal palette ships no dark counterpart. Copying a project's dark
  tokens is evidence; authoring a dark palette the project never chose is
  invention. The switch changes the product surface only, including its
  placeholders; the review bar keeps its fixed dark styling so it still reads as
  chrome. Load light rather than the reviewer's system preference, and keep the
  selected theme across screen, state, and layout changes without encoding it
  in the address.
- A prototype declares the layouts its product really has, phone, tablet, or
  desktop, and the shell draws each at its real width, scaled down to fit and
  never up. A frame is a CSS container, so product rules follow the frame and not
  the window. On a phone, the phone layout fills the screen with no drawn phone
  around it.
- Keep the skill independently invokable. Use the current request and
  conversation as its primary context, read project truth directly, and read an
  existing work-unit spec only when the request or a prior handoff identifies
  one. Do not require or search for a spec before building.
- Inspect the existing product first and render in its design system from the
  first screen. Copy its tokens and component names; when no system exists, use
  the shell's minimal palette as the finished style. Treat the existing surface
  as evidence. A prototype of a change leaves the old screen out; a comparison
  that changes an existing screen shows it as it is today beside the
  alternatives.
- Treat confirmed component relationships as fixed constraints. An overlay,
  drawer, or modal remains attached to its source screen unless the user is
  explicitly reconsidering that relationship.
- Propose the screen inventory as a correctable draft and begin building without
  an approval gate. For a contested detail, render variants that change only
  that detail outside the product's screens and states, then fold the
  user's choice back into the single canonical prototype.
- Keep the design and behavior of `templates/shell.html` for the canonical
  prototype. Use `templates/comparison-shell.html` for a temporary
  `compare.html` containing up to three alternatives for the user's current
  situation and decision. The two carry the same bar, styles, and script, which
  a test compares; only their contracts and stages differ. Separate this decision
  layer from the product layer: its scope can be a component, a screen, or
  several related views in a short flow. Scope by what the question needs, not by
  screen count or an obligation to compare every product screen. Whole-product
  coverage belongs in the prototype.
- A comparison opens with two frames side by side in a wide window. The left one
  is fixed, the current screen or A when the screen is new, and the bar picks the
  right one. The user can turn this into one frame at its real size. A phone
  shows one phone frame at a time and switches in place, and frames too wide to
  sit side by side stack. State, layout, theme, scroll position, and what was
  typed carry over, so the reviewer sees only the governing difference at the
  same coordinate. Never show more than two at once. Any required product
  navigation stays inside its alternative.
- A local comparison request enters this bounded workflow directly, without a
  whole-product inventory or review. Once the user chooses, integrate the result
  into the affected product UI and flow in the existing prototype, verify it
  there, and delete `compare.html`. Resume the enclosing review or shaping
  session; the next decision gets a fresh comparison. If the prototype does not yet exist, record
  the choice and discard the comparison without building an unrelated full
  prototype merely to demonstrate integration. Preserve only the approved full
  prototype as the visual deliverable, never the intermediate comparison.
- Keep real APIs, production routing, latency, frameworks, and network
  dependencies out of the prototype.
- Treat screen approval as evidence for the visible surface, not as authority to
  invent consequential behavior outside it. Keep reversible defaults as
  assumptions; settle or explicitly defer consequential open behavior and
  record the impact as a remaining risk.
- After surface approval and every implementation-relevant decision is settled
  or explicitly deferred, reuse an identified work-unit folder or derive a
  kebab-case slug from the product or feature name. Create or update the same
  stable product contract as shaping, preserving user-visible outcomes,
  approved scope, observable acceptance criteria, settled constraints and
  rationale, assumptions, off-limits areas and reasons, deferrals, risks, and
  setup before implementation without predicting implementation. Preserve the
  approved file as `docs/specs/<slug>/prototype.html`, linked from the spec.
  It is a visual reference, never production code.
- Record surface decisions in the work-unit spec. Update a project decision
  contract only when the user confirmed a choice that future work should reuse,
  whose rationale prevents reasonable re-litigation, and that came from a real
  trade-off.

## Boundaries

- Keep the review bar, contract comment, and token funnel. A comparison gets a
  screen menu only when its decision spans several screens. State names remain
  contextual rather than following a fixed global taxonomy.
- Web, mobile web, and native app mockups in a phone frame are in scope.
- Keep the working prototype temporary while review remains open. Do not create
  or populate the durable work-unit folder until every screen is approved or
  explicitly deferred.
- Intermediate variants are disposable once the user selects a direction.
- `shape-idea` may invoke this skill, but this skill does not require
  `shape-idea`, `project-knowledge`, or a pre-existing spec to run to completion.

## Why

The requirement is an address the user can open. An agent can tell from the
session where that is, or ask when it cannot, so a rule about when to ask and a
prescribed hosting service would constrain installations without improving the
user's ability to open the prototype.

Product navigation and decision alternatives serve different roles. Keeping
those layers separate lets a comparison follow the user's actual question,
while the same bar serves both. Limiting each comparison to the context that
decision needs makes it quick to build and finish. Integrating only the chosen
outcome keeps one authoritative prototype without accumulating the comparison
process in its screen inventory.

One alternative at a time made the user hold the other in memory. The owner asked
for before and after next to each other, because that is quicker to understand,
and chose a fixed left frame over a plain toggle button and a swipe divider. The
earlier objections to a combined view were horizontal scrolling and copies
squeezed below their product width. Drawing each frame at its real width and
scaling the whole frame answers both, and two frames at most keep the difference
easy to find. A phone has no room for two readable phone screens, so it keeps
switching in place.

The earlier bar wrapped to three lines on a phone, where it covered the product
and drew a phone inside the phone, and in a reading of 58 conversations its
controls had to be explained in about 25. Fixed places, one shape, and names a
user already knows remove the explaining. Screens and their states are joined
because a state belongs to its screen: two equal menus side by side looked like
two unrelated choices.

Theme joins the bar because it varies the whole product surface the way the
layout does, not because the bar had room. The chrome rejected before it —
notes, badges, change tracking, screen tabs, state pills — either carried review
semantics or grew wider as the surface grew. Naming that criterion lets the next
proposal be judged without reopening this one. Gating the switch on a declared
dark token set keeps the shell reporting what the project decided instead of
inventing a second palette on its behalf, and a fixed light start keeps one
address producing one rendering for every reviewer.

A full surface exposes missing screens and cross-screen inconsistencies that no
one knew to mention in prose. One portable file keeps the review cheap and the
shared token funnel makes consistency structural. Using the project's style
from the first render answers whether the new surface belongs in the existing
product, which a generic wireframe cannot. Conversation-first input lets direct
requests and `shape-idea` handoffs use the same workflow; the approved spec and
prototype provide the durable handoff after the visual work settles.

The effort argument spends the extra visual comparison and verification work
only when close matching matters. Defining the common completion gate before
the effort branches keeps `standard` from becoming a relative quality downgrade
merely because `high` exists. Broad candidate discovery catches subtle
differences, while independent reproduction prevents the wider search from
turning every suspicion into a correction. Observable comparison, verification,
and convergence criteria make `high` meaningful; a generic request to think
harder would not define a different prototype outcome. The text argument alone
cannot guarantee that every host changes its model-level effort, so the skill
states that evidence boundary directly.

Generated screens explained too much. The rules settled in the conversation leaked
onto the screen, and helper text repeated what a label or a value already showed,
so the owner's most frequent correction was to take text out. The same owner had
also asked for guidance where a mistake was easy or a consequence was invisible,
so a rule that only removes text would trade one correction for another. Apple's
simplicity principle, every element earning its place, and Toss's writing
principles, which leave out what people know and keep what they must check now,
point the same way. Purpose and questions were chosen over a detailed procedure
because both removed the needless text, and the questions also reach values and
badges that a rule about sentences does not.

In a review of the owner's sessions on 2026-12-30, about 38 of 44 choices between
screen options were the recommended one, and one of them was undone the next
day on sight. A pick made after a
recommendation says little about the person, and a pattern drawn from such
picks would be the agent's taste. The owner chose to have the recommendation
come after the choice, to be asked what drew them rather than why, and to have
repeated choices offered back as a rule.

Nobody can object to a default they did not notice. The list of what the agent
decided alone comes from a prompt Thariq (@trq212) shared for avoiding generic
results: log the taste and design decisions the prompt did not cover, and print
them with the options considered.

## Reconsider when

- The user passes on the question after a choice most of the time, or keeps
  asking for the recommendation before choosing.
- Approved prototypes repeatedly reveal structural faults only during
  implementation; a greenfield-only low-fidelity pass is the first guard to
  test.
- A closed rendering surface can no longer run the self-contained shell.
- Real production wiring becomes necessary to settle an interaction that dummy
  state cannot represent.
- Users still ask what happens after a tap when they look at a prototype. Opening
  on one sheet that lays the scenes out in order, each with its before and after,
  is the first candidate; it was drawn once and left out of this change.
- A skill can load another skill's text at run time, so the project-knowledge
  rules this skill restates could be read from their owner instead.

## Still-rejected alternatives

- A `low` effort value — every prototype must be finished-looking when first
  presented, so a low-fidelity option would weaken the base contract.
- Skeleton-then-fill staging — it doubles the render and hides whether a screen
  belongs in the existing product.
- A mandatory approval stop on the prose screen inventory — it gates a visual
  alignment tool on the medium it exists to escape.
- Requiring a pre-existing spec or a `shape-idea` session — direct prototype
  requests and in-progress shaping may have complete conversational context
  before any spec exists.
- Delegating core context and preservation behavior to `project-knowledge` — it
  shortens this file, but a skill cannot assume another skill's text is loaded,
  so every direct prototype request would have to invoke `project-knowledge`
  first for rules this skill applies on every run.
- One file per screen or shared external CSS — the surface stops travelling and
  rendering as a single consistent artifact.
- Screen tabs and state pills — their width grows with the surface, and listing
  every reachable UI change obscures the representative states worth reviewing.
- Screen indexes or totals — they imply a linear flow or review progress even
  when the product's screens have no meaningful order.
- A separate coverage inspector or cases taxonomy — it asks the reviewer to
  learn a meta-model instead of navigating screens and representative states.
- Project-stack components or a real API — wiring cost and production behavior
  distract from alignment and break self-containment.
- A theme toggle that is always present, backed by a shell-supplied dark palette
  when the project has none — reviewers of a project without a design system
  would approve a dark mode nobody chose, and it would become an implicit
  requirement.
- A theme toggle that is always present, with the builder deriving a dark palette
  from the project's light one — it makes every prototype owe a dark palette and
  invents colors the project never decided.
- Following the reviewer's system color-scheme preference on load, or persisting
  the choice across reloads — the same address would render differently for two
  reviewers, breaking the shared screen, state, and layout coordinate the
  review depends on.
- A combined "All" view showing every alternative side by side — three or four
  frames shrink past reading, and the reviewer has to hunt for the pair that
  matters.
- A swipe divider between two versions — it compares the same spot, but when the
  layout itself changes the halves do not meet, and dragging fights scrolling on
  a phone.
- A label in front of each menu, or one menu that lists screens with their states
  under them — labels add words the names already carry, and one menu grows to
  dozens of rows on a real product.
- In-prototype notes, baseline or variant screens, review badges, stamps, and
  change tracking — they mix product and review semantics, duplicate the
  reviewing medium, and create chrome that needs explanation.

- A detailed procedure for explanatory text, saying when to keep a line, where to
  put it, and to delete sentences one by one before presenting — it removed as
  much needless text as the principles but dropped needed lines too, and it says
  nothing about values and badges.
- The three removing principles without the fourth — a sharing screen stopped
  saying that booking numbers and passport details stay hidden.
- Limiting the second principle to words — builders kept status lines and badges
  that nobody acts on.
- Carrying one product's rule about explanatory text over as written — its
  exception for behavior the user cannot see kept a sentence the owner had
  removed.

## Evidence worth preserving

- Multi-turn eval 21 exercised comparison creation, user choice, and a later
  new prototype build. The choice turn left only the executor-authored project
  note; a fresh agent received that file and the final request, without earlier
  conversation or comparison HTML. It preserved the selected persistent inline
  confirmation and undo across detail and library navigation. The run passed
  42 browser checks after repairing a missing cancellation path and an
  overlapping empty toast container in the generated comparison. These were
  artifact repairs within verification; the skill and templates were unchanged.
  This is one sequential execution, not a pass of every eval or a model-quality
  benchmark.
- A focused pruning check used two isolated internal agents, one per version,
  to answer the same six requests. In the template-only resumption case, the
  old contract prompted a new prototype despite its absence; the revised
  contract recorded the choice and closed the comparison. The other five
  response probes retained the requested scope and completion conditions.
  A separate execution pass recorded and closed a comparison without a
  prototype, integrated a choice into an existing prototype before deletion,
  and built a two-alternative authentication flow. The latter two artifacts
  passed 29 browser checks. These bounded checks support the local pruning;
  they do not establish general model equivalence or execute the high-effort
  review itself. The preserved-state and self-contained-context rules remain.
- A fresh `standard` control run after fixing the shared gate produced all three
  requested screens, exercised them at 390, 768, and full width, and tested the
  requested interaction and reset paths. Its browser pass found and corrected
  missing state synchronization, a clipped mobile confirmation sheet, and two
  bottom-navigation layout defects before presenting the runnable prototype.
  This supports defining `standard` by a fixed completion gate instead of by
  comparison with `high`.
- A second high-effort Turborepo run captured the already-running native Chat
  screen without taking ownership of another worktree's Metro or simulator
  session. One fresh verifier reproduced missing edit, regenerate, copy, and
  sign-out recovery behavior; its second check caught an event-target lifetime
  bug in the first sign-out repair. A separate reviewer then found lost sent
  text, transient and scroll state leaking between presets, the missing Stop
  control, nondeterministic regenerated content, a sparse top-anchored chat,
  mismatched reference geometry, and an orphaned final syllable. After those
  corrections, that reviewer passed every finding and all 12 screen-state
  coordinates at the three shell viewports. The run shows why broader discovery
  needs independent reproduction, and why `high` must explicitly request a
  reviewer subagent instead of assuming that a generic fresh-context instruction
  will open one.
- A held-constant forward test on the existing Turborepo mobile template ran
  the same five-screen request with only `effort` changed. Both results found
  and repaired layout issues during browser review. The `high` run additionally
  inspected installed HeroUI defaults, matched the real accent role, covered
  chat editing and sign-out failure states, and checked every screen for
  horizontal overflow at all three shell viewports. This supports an added
  convergence pass without weakening `standard`.
- Neither effort run launched the native app because the evaluation could not
  establish safe ownership of the shared Metro and simulator sessions. Both
  remained browser approximations, and `high` reported native pixel equivalence
  as unverified. The argument increases inspection depth but cannot replace an
  actual runnable reference when platform-pixel fidelity is the question.
- Removing the gray pass knowingly accepts that polished styling can make a bad
  hierarchy feel correct. If that failure appears in implementation reviews,
  restore a targeted guard instead of recreating the old two-pass workflow by
  default.
- A standalone forward test correctly started without a pre-existing spec but
  immediately wrote its unapproved prototype and spec under `docs/specs/`.
  Keeping the review file temporary prevents an open visual proposal from
  becoming a durable work-unit artifact.
- In the first structure A/B, the reorganized skill improved greenfield
  consistency but turned a confirmed `DetailDrawer` into a route, changed copy
  alongside a CTA treatment, and inferred navigation from an approved static
  artifact. Explicit relationship, controlled-variant, and no-inference guards
  target those observed failures.
- A live prototype review showed per-screen state pills becoming too numerous
  to scan. Separate inspector and cases experiments added unfamiliar concepts;
  screen tabs still failed to scale. A screen selector plus contextual,
  representative state presets preserved direct access without those costs.
- Initial selector forward tests still promoted a one-click "all read" result
  to a preset and updated selectors on entry without resetting them on recovery.
  Explicit one-click exclusion and bidirectional synchronization target those
  observed failures.
- A later held-out test handled single-step synchronization but missed the point
  where repeated removals crossed into a declared empty condition, then closed
  the open review without asking what to change. Explicit cumulative boundary
  checks and an open-review response contract target those observed failures.
- A structure refactor moved the interaction-versus-preset distinction into the
  template alone. Login and payment forward tests then promoted six-digit paste
  and payment-method choice into review presets. Restoring one concise rule in
  the skill body made both held-out runs pass while leaving screen names,
  product pixels, and review chrome owned by the template contract.
- Four wordings of the rule against explanatory text were compared on Opus 5.6.
  On ten requests written for the test, needless sentences on the opened screens
  fell from 1.8 a request to 0.2, and 32 of the 33 things people had to be told
  were still told; the ten ran once each on the final wording, and their baseline
  used the earlier shell. On sixteen screens the owner had already ruled on, what
  the owner had removed came back in 10 of 39 checks against 13 of 22 before, and
  everything the owner had asked for was there, 21 of 21. Four of the sixteen
  were not looked at while the wording was changed: 1 of 5 against 4 of 5. A
  judge model graded, the baseline ran once, and only some of the pages were
  looked at by eye, so small differences between wordings mean nothing. On
  Sonnet 5.6 the effect is weaker: one request that invites explanation passed
  in one of two runs, against none before. What still came back was mostly one
  product's own ruling, which its decision record has to carry.
