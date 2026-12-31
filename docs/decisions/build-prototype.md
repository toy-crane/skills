# Build prototype

## Decisions

- Share an address the user can open. Where they will review it and how to host
  it are the agent's judgment: the skill asks nothing by rule and prescribes no
  platform.
- The job is a real, finished-looking screen soon, so the user has something to
  react to: what a maker likes and dislikes only shows in front of a result. A
  prototype is done when every requested screen is there with working controls,
  each screen, state, and layout was opened in a browser and what was broken is
  fixed, and the user has an address. There is no effort setting.
- The skill follows the direction in `PRODUCT.md` and the look and rules in
  `DESIGN.md`, and has no taste of its own. What these leave open the agent
  decides without stopping, and says so afterwards.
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
- Two basics hold on every screen, and no others: a person knows what to do next
  without an explanation, which a better name, default, or layout achieves and a
  sentence does not, and what the screen cannot show, such as who sees
  something, what is lost, or what it costs, is said. Everything else about how
  much a screen says is the maker's taste and lives in that product's
  `DESIGN.md`.
- A prototype is presented with a short list of the choices of look and behavior
  the agent made that the user is most likely to want otherwise, each with the
  alternative it passed over. A look nobody chose, whether there was none or a
  UI tool generated it, is provisional: it opens that list, with an offer to
  compare two or three looks.
- A comparison is shown without the agent's own pick, in the message, the
  options, or the page, until the user has chosen or asks for it. The agent does
  not ask why the user chose.
- What the user picks, rejects, or corrects goes to `project-knowledge` in their
  own words, before the screen changes or the comparison is deleted, because it
  keeps one picture of the chosen and the rejected. So the skill requires it. What
  they leave unmentioned stays a default and is never recorded as theirs.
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
- Start from the current request and conversation. Do not require or search for a
  spec before building.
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
  there, and delete `compare.html`; a comparison of movement keeps its HTML beside
  the picture. Resume the enclosing review or shaping
  session; the next decision gets a fresh comparison. If the prototype does not yet exist, record
  the choice and discard the comparison without building an unrelated full
  prototype merely to demonstrate integration. Preserve only the approved full
  prototype as the visual deliverable, never the intermediate comparison.
- Keep real APIs, production routing, latency, frameworks, and network
  dependencies out of the prototype.
- Treat screen approval as evidence for the visible surface, not as authority to
  invent behavior outside it: name what the screens leave open in the report.
- After approval, save the file whole as `docs/specs/<slug>/prototype.html`, in
  the work's own folder when it has one, and write no spec. `shape-idea` alone
  writes `spec.md`, from this prototype. The file is a visual reference, never
  production code.

## Boundaries

- Keep the review bar, contract comment, and token funnel. A comparison gets a
  screen menu only when its decision spans several screens. State names remain
  contextual rather than following a fixed global taxonomy.
- Web, mobile web, and native app mockups in a phone frame are in scope.
- Keep the working prototype temporary while review remains open. Do not create
  or populate the durable work-unit folder until every screen is approved or
  explicitly deferred.
- Intermediate variants are disposable once the user selects a direction and a
  picture of them is kept. A picture is enough: on six pairs of simple screens
  that differed in one thing, Opus named the difference in 18 of 18 runs from the
  picture and in 18 of 18 from the HTML.
- `shape-idea` may invoke this skill, but this skill does not require
  `shape-idea` or a pre-existing spec to run to completion.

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
requests and `shape-idea` handoffs use the same workflow; the approved prototype
and the spec `shape-idea` draws from it are the durable handoff.

Generated screens explained too much. Rules settled in the conversation leaked
onto the screen, and helper text repeated what a label or a value already
showed, so taking text out was the most frequent correction. Guidance was also
asked for, where a mistake was easy or a consequence was invisible. Four
questions about this stood in the skill until 2026-12-30. Three of them, on
explanations, on whether each element earns its place, and on reciting rules,
were one maker's taste written into a skill that other makers use. They left,
and that taste now belongs in the maker's own `DESIGN.md`. The two basics that
stayed are about whether a person can use the screen at all. The clause about a
better name, default, or layout came back after a sharing screen again repeated
its own labels and recited the request's rules without it (`trip-share`).

About 38 of 44 choices between screen options in one review of sessions were
the recommended one, and one of them was undone the next day on sight. A pick
made after a recommendation says little about the person who made it, so the
recommendation waits. Nobody can object to a default they did not notice, so
the agent lists what it decided alone, with what it passed over.

The effort argument is gone because none of 24 recent runs used it, and the
finished state it protected is now the only one.

## Reconsider when

- Approved prototypes repeatedly reveal structural faults only during
  implementation; a greenfield-only low-fidelity pass is the first guard to
  test.
- A closed rendering surface can no longer run the self-contained shell.
- Real production wiring becomes necessary to settle an interaction that dummy
  state cannot represent.
- Prototypes explain too much again for makers whose `DESIGN.md` says nothing
  about it. The removed questions and their scores are in the evidence below.
- Users keep asking for the recommendation before they choose.
- Users still ask what happens after a tap when they look at a prototype. Opening
  on one sheet that lays the scenes out in order, each with its before and after,
  is the first candidate; it was drawn once and left out of this change.

## Still-rejected alternatives

- A lower-fidelity option — every prototype must be finished-looking when first
  presented, because people react to what they see.
- An effort setting whose higher value adds an audit against a reference by a
  fresh reviewer — it found real mismatches in two trial runs, and nobody used
  it afterwards. A user who wants a close match can ask for one.
- Rules about how much a screen says, beyond the two basics — they are one
  maker's taste, and a skill shared by many makers has none.
- Naming the recommended alternative while asking — people mostly take it, and
  then the choice says nothing about them.
- Asking why the user chose — it makes people invent a reason. Their own words
  are kept when they give them.
- Skeleton-then-fill staging — it doubles the render and hides whether a screen
  belongs in the existing product.
- A mandatory approval stop on the prose screen inventory — it gates a visual
  alignment tool on the medium it exists to escape.
- Requiring a pre-existing spec or a `shape-idea` session — direct prototype
  requests and in-progress shaping may have complete conversational context
  before any spec exists.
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
- With the choice made and no prototype yet, both runs of `took-b` built a whole
  prototype around it although the comparison's own contract comment said not to.
  One sentence in the skill stopped that in the next two runs.
- A focused pruning check used two isolated internal agents, one per version,
  to answer the same six requests. In the template-only resumption case, the
  old contract prompted a new prototype despite its absence; the revised
  contract recorded the choice and closed the comparison. The other five
  response probes retained the requested scope and completion conditions.
  A separate execution pass recorded and closed a comparison without a
  prototype, integrated a choice into an existing prototype before deletion,
  and built a two-alternative authentication flow. The latter two artifacts
  passed 29 browser checks. These bounded checks support the local pruning;
  they do not establish general model equivalence. The preserved-state and
  self-contained-context rules remain.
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
  product pixels, and review chrome owned by the template contract. The rule
  now stands in the contract comment of both templates, which every prototype
  keeps, and the skill body no longer repeats it.
- Before the rule against explanatory text left the skill, four wordings of it
  were compared on Opus 5.6.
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
