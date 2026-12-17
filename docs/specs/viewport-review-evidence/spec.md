# Judge a screen change at every size without running it

Governing decision contracts:

- [pr-descriptions](../../decisions/pr-descriptions.md) owns the screen-evidence
  goal, the one fixed rule (a behavior change is shown in motion), the PR body as
  the evidence's source of truth, and the rejected fixed-grid procedure. This
  spec applies it to `pr` and `implement`.
- [skill-design](../../decisions/skill-design.md) owns the rule that a skill
  states its goal and completion criteria and leaves situational method to the
  model, keeping a fixed procedure only for a named, observed failure.
- [pipeline](../../decisions/pipeline.md) owns `implement`'s closing handoff:
  the reviewable account, the pull request, and the local server address.

## Problem

After every `implement` run the user opens the local server and checks the
changed screens by hand, switching between viewports one at a time. The agent
already looked at each screen, state, and viewport while verifying, but it
discards those captures; the final message gives an address and a list of what
to check, so the user rebuilds the screen-by-size grid in their head. The PR
body shows before-and-after media at a single viewport. The user often follows
sessions from a phone, where a `localhost` address does not open.

## User-visible outcomes

- When `implement` finishes a change to screens, the user can judge how each
  changed screen looks and behaves at every screen size and platform the product
  supports, and the change affects, from one look at the PR body, without
  running the product.
- The evidence shows where to look first (places where the agent saw a mismatch
  or was unsure) and names what the agent could not confirm.
- A change that only affects some sizes shows only those sizes; a change with no
  visible effect carries no screen evidence. The evidence fits the change rather
  than following a fixed template.
- When the session can send files into the conversation, the same evidence
  arrives there too, so it can be judged where the final message is read.
- The final message leads with the evidence; the local server address remains
  for clicking through when the user wants to.

## Approved scope

- `pr`'s screen-evidence guidance, rewritten as a whole in goal-first form: what
  the reviewer must be able to judge, which conditions make the evidence
  trustworthy, and the one fixed rule, with the choice of sizes, media, layout,
  and emphasis left to the model.
- `implement`'s closing guidance ("Make the delivered change directly
  reviewable" and the final handoff), so the evidence it gathers while verifying
  reaches `pr` and, where the session can send files, the conversation.
- The `pipeline` decision contract's description of the closing handoff, kept in
  step with the new order (evidence first, address as a secondary path).
- The scenario cases that prove the new behavior, added to the skills' eval
  roots.
- Users of the installed plugin and the copy-in skills receive the change through
  their normal update path.

## Acceptance criteria

- **Screen evidence covers what the change affects (`pr`).** Metric: share of
  held-out scenario runs whose PR body (or planned body and attach commands)
  passes the case's checks. Target: at least 5 of the 6 held-out cases pass in
  at least 2 of 3 trials. The owner lowered this from every held-out case on
  2026-12-17, after three rounds stalled inside the noise floor with one case
  (a warning placed after the size comparisons rather than first) at 1 of 3;
  `skill-evals/pr/regression/log.md` records it as a known failure. Case
  source: new cases added to `skill-evals/pr/`, written before the skill text
  changes and kept out of any wording revision. They cover at least:
  - a responsive layout change that differs at three sizes: every affected size
    is shown at matching data and state, and one place is marked to look first;
  - a change that only affects the narrow layout: only the affected sizes are
    shown, with no full grid of unaffected sizes;
  - a behavior change across sizes: the behavior is shown in motion, not by
    stills alone;
  - an Expo or other native change: evidence is per platform the result claims,
    not per browser width;
  - a non-visual change: no screen evidence is added;
  - only a prototype and no runtime capture available: the body does not present
    the prototype as the result and states what could not be shown.
- **No regression in existing screen-evidence behavior (`pr`).** The existing
  screen-evidence cases in `skill-evals/pr/evals.json` (8, 11, 13, 14, 15,
  18–22) score no lower than their baseline measured before the rewrite.
- **Evidence reaches the user where they read (`implement`).** Metric: share of
  held-out runs passing. Target: every held-out case passes in at least 2 of 3
  trials. Case source: new cases added to `skill-evals/implement/`, written
  before the skill text changes. They cover at least: a screen change in a
  harness that can send files, where the verified captures are handed to `pr`
  and also sent in the conversation, and the final message places the evidence
  before the local server address; and a harness that cannot send files, where
  the final message points to the PR body's evidence instead.
- The rewritten `pr` screen-evidence guidance states a goal and completion
  criteria and contains no fixed list of sizes or required media mix; its only
  fixed procedure is the motion rule with its fallback.
- `claude plugin validate . --strict` passes, and the plugin version is bumped
  so installed plugin users receive the update.

## Settled constraints and rationale

- Instructions are written around the goal, and the model chooses the method
  per situation. The user asked for this explicitly; it also matches
  `skill-design`. A fixed grid would be ritual for single-size and native
  changes, and fixed wording such as "matching viewport" (singular) conflicts
  with a multi-size goal.
- `pr`'s whole screen-evidence paragraph is rewritten, not only the new part.
  The user chose this so procedural sentences do not override the goal.
- Fixed rules that stay: a behavior change is shown in motion (photos alone
  previously crowded out behavior, an observed failure); intended or stale
  visuals never stand in for the delivered result; media is inspected for
  credentials and personal data before upload.
- The PR body is the evidence's source of truth; the conversation copy is
  added where the session can send files. The user chose this: the body is
  durable, works the same in Claude Code and Codex, opens on a phone, and is
  where the merge is decided.

## Assumptions

- The local server address stays in the final message, after the evidence, as a
  path for clicking through. Overridable: dropping it would change the
  `pipeline` contract's handoff.
- The model decides which sizes the product supports from project evidence such
  as an approved prototype's viewports, `DESIGN.md`, or the product's own
  layout breakpoints, and says which sizes it chose.
- No new capture tool is required by the skills; `implement` already builds the
  strongest runtime path the environment offers, and `pr` already states the
  limit when capture is unavailable.

## Off limits

- `build-prototype`'s review shell and its viewport cycle: this work changes how
  delivered results are evidenced, not how prototypes are reviewed.
- `implement`'s verification gates (acceptance mapping, reference comparison,
  probes, review, final core-loop gate). Only how their evidence is presented
  changes.
- The PR body's non-visual rules (explanation depth, issue linking, attachment
  mechanics, observed versus inferred results), apart from wording the rewritten
  paragraph replaces.
- A separate review page or Artifact as a required step; `pr-descriptions`
  rejects it.

## Deferred points

- None. All implementation-relevant behavior is settled above.

## Remaining risks

- Goal-only wording may let a model skip an affected size. The eval cases guard
  this; the `pr-descriptions` contract names repeated misses as the condition to
  add back a procedure for that failure alone.
- Several sizes of before-and-after media can exceed GitHub's attachment limit on
  a free plan (10MB per video). `pr` already falls back to stills with a stated
  reason; frequent fallbacks are a reconsideration condition of the contract.
- Eval cases judge planned bodies and commands, not real captures or GitHub
  rendering; a real run may still show layout problems in how the body renders
  several images.

## Setup before implementation

None.

## Post-release check

None.
