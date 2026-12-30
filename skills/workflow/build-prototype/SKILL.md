---
name: build-prototype
description: Build a complete dummy-data HTML prototype or a temporary comparison of up to three alternatives for a specific user situation. Use to settle a screen-based product before implementation or resolve a visual or interaction decision during shaping or prototype review. Do not use for production implementation.
---

# Build Prototype

Build a disposable but finished-looking model of the whole surface so the user
can settle structure, relationships, and behavior before implementation.

Separate the product layer from the decision layer: `prototype.html` holds the
canonical product screens and flows; a temporary `compare.html` resolves the
user's current question in its specific situation. Scope the comparison by what
the decision needs, whether a component, a screen, or a short flow.

For a local comparison request, go directly to **Compare one decision** and
limit building and verification to that decision. The whole-surface inventory,
review, and preservation gates apply to the prototype, not to this intermediate.

## Set the effort

Accept `effort=standard` or `effort=high`. Recommend and use `standard` when the
argument is omitted.

Pass one base completion gate at either effort: produce a finished-looking
surface, cover every requested screen and relevant state, make intended
interactions and reset paths work, exercise every declared layout in a
browser, correct every reproduced defect found during that inspection, and
share an address the user can open. Hold this gate fixed at `standard`.

- `standard` uses the base gate as its complete result.
- `high` passes the same base gate, then adds close visual matching to an
  inspectable current product or reference through **Review and converge**.
  Delegate the audit to one fresh reviewer subagent at high model effort and
  give it the reference and candidate artifact without the builder's findings.

## Ground the prototype

Use the request and conversation as scope. When present, read `GLOSSARY.md`,
`DESIGN.md`, `docs/design-choices.md` for what the user already picked on these
screens, relevant subjects from `docs/decisions/README.md`, and a work-unit spec
only when the request or a prior handoff identifies one. Do not search for a
spec.

Inspect the existing product and design system as evidence. Use their canonical
terms, interface language, tokens, and components; otherwise use the user's
language and the template's finished minimal style. A prototype of a change leaves
out the screen as it is today, which belongs in a comparison. Surface conflicts
instead of resolving them silently.

Know whether somebody chose the look you build in. It is chosen when the user,
`DESIGN.md`, `docs/design-choices.md`, or a decision says so, when the project's
theme differs from what its UI tool generates, or when its screens already share
one look. The look a tool generates was chosen by nobody, and neither was the
template's, and a direction in words picks no colors, type, or corners. Build
without waiting: keep what is chosen, even when it is only one color, and take
the rest as a provisional look.

Hold confirmed relationships fixed. Keep overlays, drawers, and modals attached
to their source screen unless the user is reconsidering that relationship.

## Make the screen speak for itself

People open a screen to get something done, not to read about it. A screen is
finished when they know what to do next without an explanation. A screen that
shows the product as it is today keeps its own words and parts. Ask these of
every screen you design, before presenting it:

- **Clear on its own**: would a better name, default, or structure make this
  explanation unnecessary?
- **Everything shown earns its place**: does this sentence, value, or badge help
  someone decide, act, or feel safe at this moment?
- **Rules live in behavior**: does the product act on what was settled instead
  of reciting it?
- **What can't be seen gets said**: would someone regret not knowing who sees
  this, what is lost, or what it costs?

## Build one canonical product surface

Present the screen inventory as a correctable draft and begin building without
waiting for approval.

Copy [templates/shell.html](./templates/shell.html) into one temporary,
self-contained HTML file and grow every product screen inside it. Preserve and
follow the template's contract comment; it owns the review bar, product-pixel
boundary, screen and state semantics, and layouts. Keep one canonical version of
each product screen in this file.

Keep one-click and transient changes as working product interactions, however
different they look. Reserve selector presets for important multi-step results,
forced data or errors, and structures that are not trivial to reach. Synchronize
the selector when interactions enter or leave a declared preset.

Copy project tokens verbatim into `:root`, or extract the existing design
language when no token file exists. When the project ships a dark palette, copy
it under `.sh-theme-dark` so the bar's dark mode switch appears; a project
without one leaves the prototype with no theme control rather than an invented
dark mode. Style every screen through those tokens and mark elements with the
design system's component names in `data-component`; use `new:Name` only when no
component exists.

Use realistic dummy content with real-length names, plausible copy, awkward
numbers, and only relevant edge conditions. Never use lorem ipsum. Keep out real
data, APIs, latency, production routing or state wiring, frameworks, build
steps, and network dependencies.

List only the layouts the product has: phone alone for a native app, and phone
beside desktop for a web app used on both. Write responsive rules as container
queries, because each frame follows its own width rather than the window's.

## Review and converge

Render and inspect the artifact before presenting it. Exercise every screen,
declared state, interaction entry and reset path, and declared layout in a
browser, at a desktop window and at a phone's. Run the finished HTML using a
method supported by the current harness and share an address the user can open.
Explain differences, rationale, and review guidance in the conversation, outside
the product pixels. Present the artifact and correctable screen draft, walk
through the surface screen by screen, and ask what to change.

While building, keep a list of the choices of look and behavior you made that
the user never mentioned. Below the walkthrough, show the few they are most
likely to want otherwise, each with the alternative you passed over. A
provisional look comes first on it: say which of the colors, type, and corners
nobody has chosen yet, what the page uses for now, one other look it could have,
and that you can compare two or three on this screen. What they change or reject
gets a line in `docs/design-choices.md`, in the form **Compare one decision**
gives. What they leave alone stays your assumption.

Do not close an open review with a completion handoff.

For `high`, audit through two independent lenses. Compare the reference and
prototype at matching screen, state, and layout coordinates for typography,
spacing, alignment, wrapping, overflow, and asset treatment. Separately stress
layout and interaction recovery with realistic long or awkward content. Give
each material mismatch candidate its exact coordinate, observed evidence, and
reproduction path. Have the fresh reviewer subagent reproduce the candidates,
discard those that do not reproduce, and correct the verified set until no
reproduced material mismatches remain. After a correction, re-render its
coordinate and the other screens or states that share the changed token,
component, or shell behavior. Report the audited coverage and any unverified
coordinates or fidelity claims in the conversation.

## Compare one decision

For one unresolved visual or interaction decision, copy
[templates/comparison-shell.html](./templates/comparison-shell.html) into a
temporary `compare.html`. Name the concrete user situation and render up to
three alternatives with just enough context to judge it. When they change a
screen that exists, make that screen as it is today one of the frames, copied
from the product or its prototype, so the user sees what changes; a new screen
has none. A fragment may be sufficient; a flow may need several related views.
This scope is independent of the prototype's screen inventory. Build comparisons
when a decision arises, not once per product screen, and keep unrelated product
work in the prototype.

Preserve the template's styling and contract comment, which owns the comparison
controls and keeps product navigation inside its alternative. When the user has
settled a direction for this work, check each alternative against it first and
ask which one serves it, not which looks better. Hold content, data, surrounding
layout, behavior, and confirmed elements fixed except for the governing choice.
A wide window shows two frames side by side and a phone shows one at a time, so
verify each alternative at the same state and layout rather than only the ones
the comparison opens on. Render and verify only the interactions, states, and
sizes needed to judge it, then share the runnable comparison and ask for the
choice.

Ask without saying which alternative you would pick, in the message, the
options, or the page, unless the user asks. People tend to take the
recommendation they see first, and then the choice says nothing about what they
like.

In the reply that takes the choice, ask once what drew them to it, unless they
already said. "I just like it" is a full answer, and so is none. Say which one
you would have picked only after that.

Add one line for the choice to `docs/design-choices.md`, creating the file when
it is missing: the date, what was being decided, what they picked, what they
passed over, and their words as they said them, with no reason when they gave
none. When they answer later, put those words on that line. Note it when you had
already told them your pick. When about three lines without that note point the
same way, say what they share and ask whether it is a rule for this product.
Their yes puts it into a project decision contract, and their no is written in
the file so nobody asks again.

Once the user chooses, apply that result to the affected product UI and flow in
the same `prototype.html` and verify the affected behavior there. Delete the
temporary comparison after integration, then resume the prototype review or
shaping session. Create a fresh comparison for the next decision; do not collect
past comparisons or promote `compare.html` into the final deliverable. If the
prototype has not been built yet, record the choice and discard the comparison
without building the whole product just to demonstrate integration.

## Preserve the approved result

Keep the working file temporary and write nothing under `docs/specs/` while
review remains open. Once every screen is approved or explicitly deferred, keep
cheap agent-chosen defaults as overridable assumptions. Ask about or explicitly
defer consequential behavior not settled by the approved surface, and record
its impact as a remaining risk without reopening unrelated screen review.

When every consequential implementation-relevant product decision is settled or
explicitly deferred and every cheap agent-chosen default is labeled as an
overridable assumption, reuse an identified work-unit folder or derive a kebab-
case slug. Record confirmed behavior alongside those explicitly labeled
assumptions and deferrals in `docs/specs/<slug>/spec.md`, creating or updating
the same stable product contract used by shaping. Record or preserve its user-
visible outcomes, approved scope, observable acceptance criteria, settled
constraints and rationale, assumptions, off-limits areas and why, deferrals,
risks, journey changes, setup before implementation, and the post-release
check. Under a `## Journey changes` heading, give one line per thing users can
get done that this work adds, changes, or removes: which of the three it is,
and who gets what done, with the result before and after for a change and the
reason for a removal. Write a change to an existing journey or its removal only
after the user confirms it, write `None.` when no journey changes, and name no
test file or code. Under a `## Setup before implementation` heading, list each
piece of work outside the repository that implementation needs, such as a
vendor account, an issued key, or a console or DNS setting, on one line: what
is needed, the outcome it serves, and a done condition observable without the
work the spec delivers. Write `None.` when nothing is needed, and never write a
secret value. Always write a `## Post-release check` section under that exact
English heading. Add a check only when the user set a success measure that
waits on real use or deferred a decision until real-use data arrives, and give
it the metric, the pass criterion, the period in days after release, a
measurement file path inside the spec folder, and what to do when the criterion
is not met; otherwise write `None.`, and keep an existing section's checks when
updating.
Omit predicted files, functions, code structure, technical layers, and
implementation steps. Save and link the approved surface as
`docs/specs/<slug>/prototype.html`. Never infer navigation, order, or behavior
from source order or visual proximity.

Promote only user-confirmed, reusable, non-obvious trade-offs from the spec into
a project decision contract.

Discard intermediates; the approved prototype is a reference, not production
code.
