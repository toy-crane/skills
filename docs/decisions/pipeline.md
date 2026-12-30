# Pipeline

## Decisions

- `define-product` owns creating the permanent app-level context for a
  from-scratch application and making deliberate changes to its product meaning
  with the user. It is the greenfield entry point before work-unit shaping and
  does not produce a work-unit spec. Its input includes at least a rough app
  direction or problem the user already wants to pursue, and it converges that
  seed rather than discovering opportunities from a blank page. It asks for a
  scene of real use, then puts two things the user said that cannot both hold in
  front of them and asks which one goes; the answer becomes `## Direction` in
  `PRODUCT.md`. A user who does not know, or hands the rest over, is not stopped:
  the skill chooses one specific direction that gives something up, marks each
  such line `(agent's choice)`, and says so. Nothing marked is reported as
  settled ([point-of-view](point-of-view.md)).
- When `define-product` finishes and the repository shows no working pass
  through the core loop, its completion report names one next work-unit
  candidate: the thinnest outcome that runs the `PRODUCT.md` core loop once
  from start to end, with a request the user can hand to `shape-idea`. The
  candidate is an AI proposal the user may correct or ignore. It is not written
  to `PRODUCT.md` and starts no shaping. Once the loop runs, `define-product`
  proposes nothing, and choosing each later work unit stays with the user.
- `setup-project` chooses no look. It keeps what the UI tool generates, says in
  its report that nobody has chosen it yet, and hands a look the user names to
  `project-knowledge`, which records it in `DESIGN.md`. A generated look and a
  chosen one leave the same files, so without the record a later session cannot
  tell which one it has ([point-of-view](point-of-view.md)).
- `discover-opportunity` is not part of the pipeline. The greenfield entry point
  leaves a durable current artifact instead of handing a chosen direction to
  shaping through conversation alone.
- `shape-idea` starts from a concrete problem and broad direction, reads
  app-level context when it exists, closes or defers material work-unit
  decisions, and alone writes `spec.md`. With a direction in `PRODUCT.md` it asks
  nothing about direction or taste and draws from it what a person comes to this
  screen to do. Without one, new work asks the one question about what to give
  up, and the answer reaches `PRODUCT.md` through `define-product`; a repository
  that is not a product keeps it in the spec. A missing `PRODUCT.md` never blocks
  shaping.
- `shape-idea` closes by summarizing the complete product contract and making
  the approved change judgeable from the user's point of view. It chooses the
  explanation and approved visual evidence that best reveal the intended
  experience and important downstream consequences, while distinguishing
  intended behavior from implemented evidence.
- `shape-idea` also revises an existing spec that later work left stale, one
  folder per request. `implement` hands it the folder, the stale point, and its
  evidence and gets back the revised `spec.md`; `self-ship` hands it the folder
  and says that this run asks everything in one go; a user names the folder. It
  triages by meaning rather than by cost: a correction that preserves the
  approved meaning is applied in place as an overridable assumption, while one
  that would change what the user approved is settled by a question with a
  recommendation. It rewrites `spec.md` in place with no change log, has
  `build-prototype` redo a linked screen that drifted, and reports a fully
  delivered spec as a retirement candidate instead of deleting it.
- `maintain-project-context` periodically reconciles the durable context left by
  the workflow, including `PRODUCT.md`. It can reflect already-settled meaning
  and remove stale or duplicated wording without becoming a pipeline gate or a
  product decision-maker. When an issue tracker is configured, it also repairs
  each spec folder's issue, found by its `Issue:` line, against spec folders on
  the fetched remote default branch; it never treats tracker prose or state as
  product authority.
  A material ambiguity is returned to the user or `define-product` rather than
  inferred from implementation.
- A spec is one stable product contract:
  user-visible outcomes, approved scope, observable acceptance criteria,
  settled constraints and rationale, assumptions, off-limits areas and
  reasons, deferred points, remaining risks, setup before implementation, and
  the post-release check. It records behavior and decisions rather than
  predicted implementation. `build-prototype` writes no spec: it saves an
  approved surface as `docs/specs/<slug>/prototype.html` and leaves the contract
  around it to `shape-idea`, so a spec has one writer.
- Implementation planning is just-in-time against current code. There is no
  separate plan-writing skill or durable `plan.md` lifecycle.
- A shaped change with several outcomes is divided into spec folders by
  `shape-idea`, not into task files inside one folder. A folder holds an
  outcome that could land on the default branch and stay there even if the
  rest never arrives. Preparation useful only to a later outcome, or a part
  that would regress current behavior on its own, joins the folder of the
  outcome that first needs it. Outcomes that pass that test still stay in one
  folder unless one is wanted earlier than the rest, a wait outside the
  repository such as a legal review or store release separates them, a later
  outcome builds on a foundation whose material risk tests cannot settle, such
  as security, permissions, a data migration, or an external contract, so it
  needs its own review before a defect compounds through it, or they are
  unrelated changes with no reason to share a pull request. Each reason must be
  a fact of the change that the user stated or the repository shows. Dependence
  alone never separates outcomes, nor does a risk inferred from the kind of
  work or the general value of smaller reviews. Operations or states inside one
  workflow, technical layers, including a server, API, or data layer only the
  rest of the change uses, and session size never divide a folder. Work done
  only outside the repository never becomes a folder: preparation goes to
  `Setup before implementation`, and actions after release stay in the spec's
  `Post-release check`.
  Dependent folders carry `Blocked by: docs/specs/<other>/` lines.
- `implement` receives one selected `docs/specs/<slug>/` folder as a single
  handoff bundle anchored by `spec.md`. Before implementation it loads the spec,
  explicitly linked decision contracts,
  any other decision contract implicated by repository evidence, and every
  prototype or screen-state artifact the handoff identifies as an approved or
  selected implementation reference. It reads textual sources and renders or
  otherwise inspects visual artifacts; mere presence in the folder does not
  establish approval. It implements `spec.md` directly, one folder per run,
  and derives the active outcome's implementation
  approach just in time from the current repository state.
- Before its first source change, `implement` compares the spec's
  assumptions, settled constraints, and acceptance criteria with the current
  code and the Git history since the spec folder's last commit, and checks
  again before a later outcome only when the checkout has gained commits the
  run did not make. A mismatch that would
  change an approved outcome, acceptance criterion, off-limits area, or product
  constraint stops that outcome before any source change, names the stale point
  and its evidence, and routes it to `shape-idea` for that folder alone, which
  hands back the revised `spec.md`.
- `shape-idea` owns the producer side of that loading rule. A spec
  links the approved prototype and the decision contracts its work unit depends
  on. Linked sources are pointed at
  rather than restated, and a link names a complementary source beside the
  product contract rather than adding a field to it.
- Explicit product contracts and approved references complement one another:
  the former retain their stated product meaning, while an approved visual
  reference supplies the concrete composition and states it covers. A conflict
  names both sources and the affected behavior or screen-state coordinate,
  blocks that outcome and its dependents, and returns the decision to the user;
  neither source silently overrides the other.
- `implement` reads the direction in `PRODUCT.md` and the look, rules, and
  reactions in `DESIGN.md` with the handoff sources. A spec that goes against
  either was approved for this work, so it is built as it stands and the
  departure is reported instead of stopping the work. A line marked
  `(agent's choice)` guides the work and is never reported as settled.
- `implement` ends its report and the pull request body with two points: where
  the result departs from the direction or a design rule, and which look,
  wording, and states the agent chose itself because nothing settled them. Each
  says "none" when there is none. Without them a choice nobody made reads like
  one the user approved, and nothing invites the reaction that would settle it.
- `implement` maps every acceptance criterion of the active outcome to at
  least one check: an automated test, an eval, runtime evidence, or a
  combination. An eval proves a criterion about the quality of LLM output that
  varies run to run; `implement` hands those criteria to `llm-evals`
  ([testing](testing.md)). Runtime
  evidence stays owed for behavior in the running product even when a test
  also proves it. `implement` hands `tdd` the active outcome, the criteria
  to prove by automated tests, the approved references, and the spec as
  design context. `tdd` selects the public test seams and hands
  back the code change, the passing tests each tied to its criterion or named
  reason with the failing assertion it was seen to produce, and any handed
  criterion it could not prove automatically with the reason. `implement`
  covers those through runtime evidence or reports them incomplete, and
  reports each criterion with its checks and evidence.
- When the project holds a regression suite and the change touches the
  behavior it guards, `implement` runs that suite and reports the result as
  evidence beside the criterion's own checks ([testing](testing.md)). A climb
  runs it at its gates, so this covers the changes that reach the behavior
  without one.
- An outcome that adds or changes a model call, a prompt, or a skill's or
  agent's instructions goes to `llm-evals` even when no criterion names the
  quality of its output ([testing](testing.md)).
- Approval of an eval is split in two. The spec states what good means for an
  LLM-output criterion, so implementation cannot lower the bar: for behavior
  that already runs and must improve, the metric, the target on held-out cases,
  and where the cases come from; for a first version, what a good answer does,
  what must never happen, and where realistic inputs come from, with the rest
  of the bar agreed with the user on real answers. Before building
  the eval, `llm-evals` asks once how to reach the model: an API key,
  recommended when one exists, or a Claude Code or Codex subscription through
  its CLI, showing the size and expected cost of the first runs with the
  question. Without a key it offers the subscription instead of stopping, and
  stops only when neither exists. A climb then builds the concrete case set and
  grader, and pauses once before the full
  run to show the cases, graded samples, run size, noise floor beside the
  target gain, and estimated cost, or estimated usage-limit consumption on a
  subscription, for the user's approval. The pilot of at most three cases runs
  before that pause and is already paid: its usage is what the estimate is
  computed from, and its graded rows are what the user reads. After approval it climbs without asking until
  green, a plateau of three rounds inside the noise floor, or the approved
  spend; an unreached target goes back to `implement` with the best held-out
  score and failure causes, and the criterion stays incomplete.
  Technical uncertainty is resolved through repository evidence; only
  unresolved expected behavior or a change to the agreed product contract
  requires a user decision.
- `prove-it-works` owns using the running product to show that a change works:
  watching each criterion hold, comparing an approved screen at the same state
  and size, running the repository's own checks that cover the change, trying to
  break what sits next to it, and reporting what it saw and what it could not
  check. Behavior not seen in the running product is not proven, and static
  checks do not replace it. It finds problems and hands them back; whoever made
  the change fixes them and calls it again.
- `implement` keeps the orchestration: which criteria need which proof, when
  each proof happens, and what counts as complete. It calls `prove-it-works`
  for each outcome and once more on the revision it hands off, where it only
  confirms the changed flow and the journeys, and triages what
  comes back by the same rules as whole-diff review findings. It states none of
  the procedure itself.
- Whoever changes what an app does calls `prove-it-works` right before calling
  it done: `implement`, `resolve-follow-ups`, `triage-issues`, `babysit-pr`,
  `merge`, and `setup-project` each require it, and one line in the shared
  section covers a session that invokes no skill. `shape-idea` and
  `build-prototype` do not, because there is no product to use yet.
- What differs per app, which is how to run it, where the result shows, and
  what never to touch, sits in that app's own
  `.claude/skills/verify/SKILL.md`, committed with its code. `prove-it-works`
  reads it by path, since a session started at the repository root does not
  list a nested skill. The first check of an app that has none writes it from
  what worked, and an app that did not start gets no file.
- Every spec carries a `## Journey changes` section saying which of the things
  users can do are added, changed, or removed. Whether an existing journey
  changes is settled with the user while shaping, as a question about intent
  rather than about tests. `implement` edits an existing end-to-end test only
  for a journey named there; any other failing one means the implementation is
  wrong, or a conflict it stops on and shows the user.
- `shape-idea` settles for each criterion whether an agent can check it with
  what the repository has. A missing means joins the setup list or the scope,
  and a criterion only a person can judge is marked so; `implement` shows its
  result near the top of the pull request instead of passing it.
- This set ships no runtime-verification skill for a single stack.
  `prove-it-works` covers every app, Expo ones included, and an installed skill
  from elsewhere that specializes in the changed surface may still help it.
  `expo-dev-loop` and `expo-smoke-test` were retired on 2026-12-26. Of their
  rules only one moved: never reset or erase a device that was not set up for
  the check, because that is hard to undo. How to rebuild, which port to use,
  and how to prepare state are left to the agent and the app's `verify` file.
- After the whole-diff review and any must-fix repairs, or an explicit review
  waiver, `implement` has `prove-it-works` check the changed flow and a
  journey from `PRODUCT.md` on every platform its result claims: each listed key journey the
  change touches, or the one closest to the core loop when it touches none.
  Without a list it derives one representative journey from the core loop. When
  neither is defined, it checks the changed flow and
  reports the missing regression coverage rather than inventing a journey. A
  later repair that changes executable product behavior invalidates earlier
  final runtime evidence, so this gate repeats on the repaired revision without
  a second review pass. Focused runtime checks and outcome reconciliation stay
  before review; final core-loop verification is not a review prerequisite.
- Each outcome is complete after its acceptance criteria and focused
  deterministic verification pass, followed by reconciliation of the observed
  behavior with every required handoff source and applicable acceptance or
  approved-reference criterion. When repository policy calls for commits,
  code and tests form one meaningful checkpoint.
- During reconciliation, `implement` may update technical assumptions,
  verification, and acceptance wording while preserving the
  approved observable product contract. A proposed change to a user-approved
  outcome, scope, observable acceptance criterion, off-limits area, or other
  product constraint preserves current artifacts and evidence, blocks affected
  and dependent work, and pauses implementation for a shaping decision.
- A previously completed outcome whose acceptance criteria no longer pass is
  not current completion evidence. Repair or block it before final completion
  continues.
- After every outcome is implemented, rerun the complete deterministic
  verification, then complete one pass of the active harness's automated
  code-review process over the entire implementation diff against the selected
  spec and acceptance criteria, covering interactions between outcomes and
  omitted requirements. It stays inside `implement` because must-fix findings
  return to implementation. Because each folder runs separately, this pass also
  finishes before any folder that names it in `Blocked by:` starts, which is
  what an intermediate review between dependent outcomes used to buy.
- The review depth is `implement`'s judgment for the change at hand, weighing
  what the change touches against what verification already settles. It names
  the mode explicitly where the harness offers modes, because one given no mode
  may reuse an earlier invocation's, and takes the harness's standard mode when
  nothing argues either way. The run stays single at any depth. Wherever the
  harness accepts review context, the reviewer receives the required handoff
  sources or their repository paths: the spec's approved scope, off-limits
  areas and remaining risks, linked decision
  contracts, applicable approved reference artifacts, and the focused
  verification evidence already collected. A pass counts only
  when the reviewer finishes inspecting the intended scope and returns findings
  or an explicit no-findings result. Failed, partial, silent, and mistargeted
  attempts are not completed passes.
- `implement` fixes a finding only when it shows an approved acceptance
  criterion failing, or is a defect or caused regression in the changed
  behavior that reproduction confirms on a path ordinary use reaches. It then
  reruns the affected verification, then performs the final changed-flow and
  core-loop runtime gate on every claimed platform after triage and repairs.
  A failure at that final gate returns to repair and affected verification,
  followed by final verification of the repaired revision. It sends no scope
  through the reviewer twice in that
  run, including repairs made to an already-reviewed scope. Every other finding
  is recorded instead: an evidenced defect or open workaround becomes a
  follow-up, an already-disposed trade-off is noted as disposed, and a material
  consequence the spec leaves open is named in the handoff as a decision the
  user owns.
- `implement` sizes each repair to the case it reproduced, as judgment rather
  than a number: a diff line count cannot tell a needed change from an
  unneeded one. This governs repairs inside the one review pass and adds no
  further review loop.
- Completion requires every required handoff source to have been inspected and
  every applicable acceptance and approved-reference criterion to be reconciled with
  the executable revision, alongside passing verification, reverified must-fix
  repairs, and each required automated review finishing and being triaged or
  explicitly waived for that scope. An unread source or uncompared criterion
  keeps the result incomplete. Recorded findings can remain; zero findings is
  not the gate.
- `implement` closes its completion report by making the delivered change
  directly reviewable from the user's point of view. It chooses the strongest
  evidence the current executable revision affords so the user can understand
  the resulting experience, follow important downstream effects, and notice a
  mismatch with the approved intent without having to ask what changed. The
  presentation follows the work rather than a fixed screen or report checklist;
  intended or stale visuals never stand in for the delivered result. For a
  screen change, the captures made while verifying become evidence of every
  size and platform the change affects, so the user judges it without opening
  the product. They go to `pr` for the pull request body, where the evidence
  lives ([pr-descriptions](pr-descriptions.md)), and into the conversation too
  when the session can send files; a local path or `localhost` address is not
  evidence the user can see from another device.
- Review execution reuses applicable user authorization without asking again.
  A service-backed request identifies the actual destination and diff, spec,
  and related source context, and carries that authorization accurately.
  Read-only file access does not imply local-only processing. The skill cannot
  grant permission for a new service or wider source scope.
- Recoverable command, compatibility, environment, and transient errors are
  resolved within the authorized scope and retried without consuming the pass.
  An explicit policy denial instead requires a materially safer permitted
  alternative or the specific missing authority, with its rationale preserved;
  switching tools or services to bypass the same denial is not recovery.
  When a model-invocable reviewer lacks user permission, establish the service
  and source scope and ask for that permission; a confirmed manual command does
  not resolve the authorization blocker.
- A user-only or absent reviewer, missing permission, or unresolved execution
  failure leaves overall completion pending. Preserve verified outcomes and provide their
  evidence, exact review blocker, and next required action. Name a user command
  only when the active harness confirms it. Only the user can waive review.
- After the review pass and any must-fix repairs, or while review is pending,
  `implement` runs the actual product when the repository exposes it through a
  user-reviewable local
  server, verifies the changed routes and essential states, and shares a
  reachable address while keeping the current checkout's server available until
  review finishes or later delivery cleanup.
- A completed `implement` run opens a ready-for-review pull request through
  `pr` and hands it to `babysit-pr`, which answers CI and review bots until the
  pull request is ready to merge or needs a person. The final message comes
  after `babysit-pr` finishes and leads with the screen evidence and what most
  needs the user's judgment, beside the PR link and its state, so the user
  decides the merge in one look; the local server address follows as an
  optional way to click through, not a list of screens to check by hand. The
  wait with nothing to look at is the accepted cost. An incomplete or blocked
  run opens no pull request. The user can ask for no pull request, and a
  repository without a GitHub remote skips the step. `implement` never merges.
- `self-ship` carries one spec folder from implementation through merge with no
  person present. Its authority comes only from the user invoking it, so model
  invocation is disabled in both Claude Code and Codex; no other skill invokes
  it, and no separate rule tells scheduled runs apart. It requires a spec
  folder, because the spec is the gate a person settles before unattended work.
  It asks at the start, while the user is still present: `shape-idea` on the
  folder, setup items left for a person, and the tracker claim. Later it
  continues through a correction that preserves the approved meaning and stops
  to ask about one that changes it. It asks through the harness's question
  tool; with no tool or no answer it leaves the pull request open and unmerged
  and puts the question first in its final message. It takes one folder per
  run, since folders split for a separate review or an outside wait must not be
  chained past that reason. It never runs a release; deployment after the merge
  belongs to the repository's CI/CD.
- Context or harness interruption resumes from the spec folder, Git history, current diff, and test results. Preserve completed outcomes and
  request user confirmation before absorbing dirty state of uncertain
  ownership.
- Before beginning another outcome, `implement` reloads the current handoff and
  repository evidence. The same context may continue, but remembered
  conversation alone cannot supply the next outcome's plan or current truth.
- When shaping settles on a framework or hosted service, route its current
  agent context through `add-stack-context`. The
  [stack-context](stack-context.md) contract owns discovery, source acceptance,
  live vendor-document routing, and the audit used during setup, stack changes,
  and entry into an unchecked project.
- Setup that lives outside the repository and that implementation needs, such
  as a vendor account, an issued key, or a console or DNS setting, is listed
  by `shape-idea` in the spec's `## Setup before implementation` section: one
  line per item naming what is needed, which outcome it serves, and the
  observable condition that shows it is done. The section reads `None.` when nothing is needed and never holds a
  secret value. Each done condition must be observable without the work the
  spec delivers. After claiming the folder and before its first source change,
  `implement` does what it can of each item itself, then checks every done
  condition. If any item remains, it reports all remaining items at once and
  stops before changing source; it resumes when the user says they are done
  and the conditions pass, never asking for or printing a secret value.
  A revision keeps the section. A spec without it proceeds as before.
- Before building on or working around a third-party package or tool,
  `shape-idea` grounds its conclusion in evidence of how that dependency
  actually behaves and confirms it in the project. The spec records what was
  checked, what fell short, and the upstream change that would reopen the
  decision.
- When execution applies a workaround whose root cause stays open, observes an
  out-of-scope defect with evidence, or gets past an obstacle whose cause in
  the repository would stop the next session, it records a follow-up at the
  moment of discovery through `project-knowledge`. A cause that the current
  work's scope allows removing is removed there instead. `implement` and each
  runtime-verification skill carry this routing, and the shared section
  ([skill-design](skill-design.md)) carries it for a session that invokes no
  skill; `project-knowledge` owns the criteria and format. A recorded
  follow-up is a valid `shape-idea` input or a direct fix seed for a later
  session. `project-knowledge` routes each item by who moves next: a defect an
  agent can reproduce and fix against settled behavior goes to
  `docs/follow-ups/`, while an item that needs a person's decision or must
  wait for time becomes a tracker issue when an `## Issue tracker` section
  exists, dated through the convention's `Due date` method, and falls back to
  a follow-up file with a reported reason when it does not.
- A session with no person present publishes every follow-up file it wrote in a
  pull request before it ends. Its checkout may not outlive it, so an
  unpublished file is as lost as a remark in the closing message.
- `setup-issue-tracker` keeps the always-loaded tracker section focused on
  purpose, explicit user authority to resume active work, and PR-linked
  closure. It routes issue work to `docs/issue-tracker.md`, which holds
  repository-specific keys, tools, claim states, closing behavior, and
  operations. Exact argument lists come from current tool help; general
  guidance stays with the skill. Consumers read and follow the section and the
  document it links; how to read an older layout is left to the agent. This
  avoids loading MCP recipes into every session while preserving custom tracker
  behavior. When scheduled general-issue triage is enabled, the same convention
  records its triage states. An active issue requires an explicit user request
  to resume even when the assignee is the current account: shared accounts do
  not identify sessions.
- One spec folder links to one tracker issue through a single
  `Issue: <tracker>:<id>` line in its `spec.md`, such as `Issue: linear:FLY-145`
  or `Issue: github:#12`. PR bodies carry the same line, including a direct fix
  of a known issue with no spec folder. Every lookup fetches the issue by that
  ID; no skill lists issues or searches titles to find one. Titles carry no
  key or prefix, and no label marks a spec issue: an issue tied to a spec is
  under review or waiting for implementation, so the review signal, an open
  linked PR, or a default-branch `Issue:` line keeps it out of general triage. Without a tracker section no issue is created, no `Issue:`
  line is written, and every skill skips its tracker steps. Skill bodies name
  no specific tracker; tools, state names, and closing references live only in
  the setup templates and the repository's `docs/issue-tracker.md`.
- `pr` creates the issue. Just before opening a PR that carries a spec folder
  (added, changed, or named by a `Spec-Folder` trailer) whose `spec.md` has no
  `Issue:` line, it creates one issue titled with the spec title, carrying the
  review signal and a bounded spec section as its body, commits the line on
  the same branch, and then opens the PR. `merge` and `triage-issues` open
  PRs by invoking `pr` ([skill-design](skill-design.md)). `shape-idea` and `triage-issues` write
  the line only for an issue ID they already know, from the user or the issue
  triage started from; they never find one by title search. Duplicates that
  still arise are tidied by a person in the tracker.
- Once created, an agent-made issue is handled exactly like a human-written
  one: its title and body stay, and only its bounded spec section is refreshed
  from `spec.md`, so its title does not follow later spec title changes. The
  repository's `spec.md` remains the implementation contract; the section is a
  readable copy, not a separately edited authority. `merge` refreshes the
  section and blocking edges for folders the merge changed, and
  `maintain-project-context` periodically repairs every default-branch
  folder's issue by ID. The tracker holds the claim, blocking edges, and open
  or closed state.
- `implement` still takes the folder as input and claims the issue its
  `Issue:` line names; a folder without the line proceeds unclaimed until its
  PR creates the issue. Cross-folder ordering is a
  `Blocked by: docs/specs/<other>/` line in `spec.md`, written whether or not a
  tracker exists, and `implement` leaves a `Spec-Folder` commit trailer so `pr`
  and `merge` can find the folder whose issue to close. A PR closes the issue
  only when its diff and verification establish implementation delivery; a
  merged spec-only PR leaves the issue open and moves it through the
  convention's mark-ready operation to a non-active, ready-for-implementation
  state, never back to general triage. Folder deletion alone never closes an
  issue. An open linked PR excludes the issue from triage; when a spec PR
  closes unmerged, triage returns the issue to a non-active state such as
  Backlog after checking for other active work. A separate stale-review query
  finds those issues, because the new-issue query skips them; the cleanup
  clears a stale review signal and does not make the issue new. Merged PR bodies keep the
  exact `Issue:` line so a later pass can retry a failed close or ready
  transition after the branch and trailers are gone. Blocker edges come from
  the `Issue:` lines of the folders a `Blocked by` line names; when one has no
  line, the dependent issue's blocker set stays unchanged and is reported.
- `triage-issues` handles each issue once, when it comes due: the one issue a
  request names, or otherwise only the issues the convention's not-yet-judged
  query returns, those with no `Triage 요약` or spec section and no triage
  result. An issue without a due date comes due when it arrives, one with a
  due date on that date; issues whose date is ahead wait, and due-dated issues
  come before undated ones.
  Its outcomes are unchanged: a duplicate closes, a clear small change becomes
  a verified PR, a designed change becomes a spec PR, and a missing fact or
  product choice becomes a question. It does not re-select a waiting issue on
  a human comment or body edit and reads comments only as evidence. Continuing
  a waiting issue after a person answers belongs to whoever runs the skills,
  through `shape-idea`; without a runner, a person invokes it.
- Everything a person must see or decide later becomes a tracker issue, and
  `triage-issues` is the one skill that handles those issues; there is no
  separate check-running skill. When an implementation PR merges and its
  spec's `## Post-release check` section is not `None.`, `merge` opens one
  check issue through the convention's `Check issue` item, due on the merge
  date plus the section's period, and skips a folder that already has one.
  The issue body carries a section bounded by
  `<!-- triage-issues:check:start -->` and `<!-- triage-issues:check:end -->`
  with a `Spec-Folder:` line, which is how triage recognizes it and how
  `merge` finds a duplicate, and a `Merge-Commit:` line, from which triage
  reads the measurement file when the spec folder was retired before the
  check came due. When it comes due, triage runs the measurement
  the section names, copies the returned values and any verdict the
  measurement itself returns, and leaves the choice under `needs-decision`;
  the model computes no ratio and makes no comparison against the criterion.
  Without a tool to run it, the check waits under `needs-info`. When the
  returned result contradicts or answers a sentence in `PRODUCT.md`, triage
  adds that sentence, a proposed replacement, and the values behind it to the
  choices; it edits nothing, and the user confirms the change through
  `define-product`.
- Each triage run returns one report of what it left for a person, a single
  line when there is nothing. The caller may ask for a summary of decisions
  waiting, checks due within seven days, and overdue issues; the schedule
  that asks lives outside the skill. A `Notifications` item in the convention
  copies the report to people; without one, or when sending fails, the run
  still succeeds, because the tracker is the record. Service names, days, and
  times live only in the repository's convention and schedule.
- The old `Source-Issue` line, `spec:<slug>` title key, and managed-issue
  listing are not read for compatibility, and no skill detects them: on
  2026-12-22 no project of the user's still used them, so the migration
  guidance was removed.
- `resolve-follow-ups` exists to clear recorded problems without spending a
  person's attention. It asks a person only for what that person alone can give:
  what they want, a fact only they know, or permission that carries
  responsibility. Difficulty, low confidence, and a choice between methods are
  not reasons to ask; it investigates, decides, and gives the reason in the pull
  request. It asks the question whose one answer settles the most items, with a
  recommendation. The skill states this purpose rather than a list of cases;
  the cases live in its evals.
- It takes the named follow-ups, or every one on the fetched remote default
  branch, with no cap. Each item gets its own worktree on a `follow-up/<slug>`
  branch cut from that branch, and its own ready-for-review pull request; items
  one fix resolves together share one. It edits only after reproducing the
  symptom. One session picks the items, gathers the questions, and merges one
  pull request at a time; subagents may carry single items up to their pull
  request.
- It merges through `merge` only where the repository's own instructions let an
  agent merge and their conditions are met. Without such a rule, or when the
  change is one a person must merge or may be one, the pull request stays open.
  The skill carries no merge conditions of its own.
- Every run starts with no memory, so what the next run needs is in the
  repository. An open pull request is the only record that an item is in
  progress, and a run finishes the ones earlier runs left before starting new
  items. Only pull requests from this repository's own branches, opened by the
  account that runs the skill, count as those: a branch name anyone can choose
  must not lead to a merge. An item that did not reproduce, was blocked, or
  waits for an answer says so in its existing fields and is taken up again only
  when the related code or conditions changed or the answer is there. A fix a
  person closed without merging is not opened again. The skill keeps no attempt state,
  claims, or dispatcher of its own.

## Boundaries

- `define-product` owns deliberate app-level product definition, while
  `shape-idea` owns work-unit shaping and `maintain-project-context` owns
  periodic cross-artifact hygiene. None makes another's artifact a required
  input, and the app-level context does not absorb work-unit scope or acceptance
  criteria.
- A user with no app direction is outside the greenfield skill's input
  contract. The pipeline does not mine personal traces or invent candidate
  opportunities to manufacture that missing seed.
- A partial direction is valid input to the interview. What the user leaves open
  is chosen for them and marked, or recorded as an unknown, so a gap never stops
  the handoff and never passes as the user's own answer.
- `implement` follows only the selected folder's formal handoff and material it
  explicitly links or current repository evidence implicates; it does not read
  every sibling file merely because it is present. Verified discoveries never
  silently change an approved product contract or reference.
- Work inside one spec folder is sequential. Parallel work runs across spec
  folders, coordinated by an opt-in issue tracker: when
  the repository's agent instructions carry an `## Issue tracker` section,
  each `docs/specs/<slug>/` folder names its issue with an `Issue:` line that
  `pr` writes when it creates the issue. `implement` claims that issue as its
  first write, and the implementation pull request closes it.
  `maintain-project-context` later repairs drift folder by folder through the
  recorded IDs. Without the section every skill
  behaves as before. Parallel bulk migrations inside one folder still require a
  separately chosen execution model.
- The active harness is authoritative for reviewer topology and mechanics.
  `implement` requires one completed review pass and its triage, unless the
  user explicitly waives that review, without prescribing a universal reviewer
  process, and never repeats the pass to reach
  a quiet result.
- The runnable handoff applies only to an actual product result exposed by a
  repository-supported local server. Preserve other checkouts and unrelated
  processes, and report an exact launch command and blocker when the environment
  cannot provide a reachable address. Server access is evidence delivery, not
  human approval.
- A harness-specific review command may be named only when the active
  installation confirms it for that reviewer. Such guidance remains conditional
  and preserves the portable completion contract: deliver verified outcomes and
  record the completed review or explicit waiver; otherwise keep the review
  pending with its blocker and next required action, without inventing a command.
- Conversation history is useful while available but is not durable evidence.
  After a real interruption, repository artifacts determine what remains. A
  discovery reported only in the closing message is therefore not preserved.
- A follow-up that does not reproduce stays open and gains only what was tried
  and on which commit. A reproduced item whose intended result only a person can
  give waits with the question and a recommendation written in it; the sweep
  does not invent intent to keep automation moving. An item too large for one
  fix returns to `shape-idea`. A different defect
  found while reproducing is recorded through `project-knowledge` in the run's
  record pull request, never mixed into an item's fix.
- Reconciliation is an outcome-completion responsibility inside `implement`,
  not a separate installed skill or a substitute for the final review pass.
- Preserve unrelated changes and confirm ownership when dirty-state ownership
  or overlap cannot be established safely.
- Pause when a proposed product-contract change invalidates an outcome,
  acceptance criterion, off-limits area, or other approved constraint; the same
  blocker persists without evidence of progress; or continuing needs authority
  the user has not granted. Keep retries and reconciliation
  within the approved authority and work boundaries.
- Work-unit product constraints belong in `spec.md`. A settled constraint that
  later work
  should reuse belongs in a decision contract when it passes the project
  decision gate.
- Vendor context uses official sources only and must not be hardcoded to a fixed
  provider list or installation form.
- Whole-device reset is permitted only on a simulator or emulator dedicated to
  the active verification. Physical, user-owned, shared, and otherwise unowned
  targets are never erased. Destructive remote backend reset requires separate
  explicit authority and is not ordinary implementation verification.

## Why

App-level context and work-unit shaping operate at different lifetimes. A
from-scratch app needs one current premise that survives across features, while
each shaping session must still converge on one implementation-ready work unit.
Keeping their skills separate lets either be invoked without the other and
prevents app identity from becoming feature scope. Plans derived at execution
time age better than stored implementation predictions. Delivery outcomes,
rather than predicted session duration, remain the durable unit of work.

The first work unit is the one choice the app premise can ground. The core loop
is already confirmed in `PRODUCT.md`, and `implement` has no core-loop journey
to re-verify until one exists. `PRODUCT.md` carries no feature order by design,
so an agent proposing any later unit would be guessing.

The spec folder is that unit. Task files inside a folder duplicated what spec
folders already provide, independent delivery, dependency order, and a tracker
issue, while carrying their own status, supersession, and frontier rules that
`implement` had to keep. Use had fallen to almost nothing once spec folders
could block one another: across the user's projects 27 of about 450 specs were
ever split, at 12% in August 2026 and 1% in October, while `Blocked by:` lines
between folders rose from none to twenty a month. As models carry longer work
in one run, splitting for model limits disappears; what remains is splitting
for delivery and coordination, which a folder and its issue express directly.
The bar is higher than the old task bar because each folder costs its own run,
review, and pull request. Applied to the last three task breakdowns, it turned
thirteen tasks into eight folders. Planning only the active outcome lets
current code and earlier verified discoveries inform the implementation path.

Focused reconciliation closes the flow-back path that verification alone does
not: it makes observed implementation facts update unfinished work before stale
assumptions compound downstream, while preserving user authority over product
outcomes and acceptance.

Revising a spec triages by meaning because the cheap-and-reversible rule governs
new choices during shaping. Applied to approved text it would raise a question on
almost every touch, and then a stale spec costs as much to repair as to shape
again.

The spec folder is the stable implementation address, so `implement` needs one
input contract. Keeping one folder per run leaves the order of dependent folders
to the person, tracker, or runner that starts each run, and keeps `implement`
free of a loop across folders. Complete verification proves
known behavior; one automated review pass adds an independent look at the diff
without forcing every host through the same reviewer topology. That independent
look is what the standard mode buys, which is why the default is the harness's
ordinary review rather than its cheapest.

Repeating that pass is a different mechanism from running it. Reviewers report
candidates, so a rule that ends only at zero findings has no reachable stopping
point and spends its later rounds re-arguing settled trade-offs. Reproduction
decides what returns to implementation, the recorded remainder keeps the rest
visible, and the user keeps the judgments that need product intent. Requiring a
completed review preserves that independent look; accepting recorded findings
prevents a return to the zero-findings loop. An execution failure supplies no
review evidence, so verified implementation and pending review stay distinct.

The runnable handoff lets the user inspect the verified implementation without
turning server mechanics into a separate pipeline phase.

A shared verification skill was rejected earlier because it would repeat the
orchestration `implement` already did. That no longer holds: the orchestration
stayed in `implement` and only the use of the running product moved, and fixes
that never go through `implement` turned out to need the same proof. The
procedure is one because the purpose and the finish line are the same for every
app; the facts are per app because how to run it, where to look, and what to
avoid are not. That also removed the reason for the two Expo skills: seeing
each criterion on every platform the result claims is `prove-it-works`' finish
line, and the owner chose to retire them before an Expo feature had gone through
it, on the ground that a rule returns when its absence is seen to fail.

An agent that may change any test can pass by changing the test. Blocking test
edits with a hook stops the needed ones too, because an unattended run has no
one to ask. Settling journey changes in the spec and leaving the merge of an
edited end-to-end test to a person keeps the needed edits possible and the
quiet ones visible. Deciding a journey after its test has already broken invites
changing the expected result to pass.

Exercising only the flow the acceptance criteria name confirms the intended
path and stops there, so a change can pass while the state right next to it
misleads users. Adjacent probes cover that gap at the cost of a few extra
interactions. Placing them in focused verification keeps any repair inside the
reviewed diff; placing them after review would ship unreviewed repairs and
rerun the final gate. Reusing the review triage rules keeps one standard for
what `implement` may change on its own, so a probe never turns behavior the
spec leaves open into an unapproved product decision.

Meaningful code checkpoints preserve useful recovery evidence without turning
Git into a second orchestration state machine.

Follow-up resolution runs one session at a time, by hand or on one schedule, so
the open pull request is enough to keep one item from being worked twice. A
sweep that left every pull request, retry, and unanswered question to a person
moved the bottleneck to that person's attention, so merging follows the
repository's rule and results stay in the items. Each repository owns its merge
rule because what is dangerous differs between them. One session with subagents
keeps the questions and the merge order in one place; a session per item would
give the person more sessions to watch. Fetching first, one worktree and pull
request per item, and the reproduction and authority gates keep each fix
reviewable; the attempt state, claims, and recovery that guarded against
concurrent sweeps cost more to follow than the races they prevented had ever
cost.

## Reconsider when

- Users repeatedly ask what to shape next after the core loop runs, and a
  criterion for that choice exists that does not rest on an AI guess.
- Setup items listed during shaping are regularly wrong or stale by the time
  implementation starts, so deriving them at implementation start would be
  more accurate than recording them in the spec.
- Folders divided by the folder-division rule repeatedly need to land
  together, or one folder repeatedly hides a material defect that a review
  between its outcomes would have caught.
- Running dependent folders one at a time costs enough runs, reviews, and pull
  requests that a single run across several folders would pay for itself.
- Defects a deeper review mode would have caught repeatedly surface after
  handoff, or depth selection collapses in practice into always taking the
  fallback mode, making the criteria inert.
- Triage repeatedly returns defects to the user or a follow-up that should have
  been repaired in the run that introduced them.
- A harness ships a reviewer designed to converge, such as a mode that
  re-verifies only named findings, or gives a cheap mode independent reviewer
  context.
- Authorized reviews still fail repeatedly after accurate destination and
  source-scope requests and supported execution paths; revisit the integration
  with current evidence rather than silently relaxing completion.
- Git history and the spec folder cannot reconstruct real interrupted runs
  safely.
- Outcome reconciliation repeatedly misses downstream contract changes or its
  reread cost exceeds the rework it prevents.
- Parallel spec work needs claims inside one folder, or the active state and
  explicit resumption rule cannot prevent competing claims.
- Merges made outside `merge` leave folders unpublished long enough that
  sessions claim the same folder before the next catch-up.
- Vendor workaround failures are repeatedly observed outside `shape-idea`,
  justifying another standalone carrier for the check-first rule.
- Recorded follow-ups accumulate unresolved in real repositories, justifying a
  pruning pass rather than only per-item deletion.
- Follow-up resolution starts running on a schedule or from several machines,
  and two runs open duplicate pull requests for one item.
- Items are still retried with nothing new to try, or an answered question is
  asked again, although the item records it.
- Merges made by a sweep are reverted repeatedly in a repository that allows
  them.
- `implement`'s load-time check keeps catching stale specs only when their own
  implementation starts, and several queued folders are stale at once, justifying
  a pass over all of them.
- `implement`'s load-time staleness check repeatedly stops an outcome on Git
  history that does not touch the spec's meaning, justifying a narrower scope
  for it.
- Adjacent probes repeatedly find nothing worth reporting while adding
  noticeable runtime cost, or their findings keep returning to the user as open
  decisions that shaping should have settled.
- Claude Code's bundled `/verify` becomes reliably model-invocable and
  available in Codex, or starts mapping evidence to spec acceptance criteria,
  making it a candidate runtime-verification specialist.

- The first Expo app has carried one real feature through this flow. Then
  settle whether `implement`'s remaining rules can shrink, taking out one group
  at a time against its evals. If that run took a stale build for the current
  one, skipped a platform it claimed, or reset a device carelessly, put the
  retired rule that prevented it into `prove-it-works`.
- An app holds three or more end-to-end tests. CI could then run the default
  branch's earlier tests against the new code, which would show by machine
  whether a test was changed to pass.

## Still-rejected alternatives

- Proposing the next work unit every time, from the start of `shape-idea` or a
  separate skill — after the core loop runs, `PRODUCT.md` holds no order to
  ground the choice, so the proposal would be an AI guess. The user chose the
  first unit only.
- An ordered feature list after `define-product` — it is the rejected roadmap
  under another name, and the later order changes once the first outcome lands.
- A foundation such as authentication or a data layer as the first work unit —
  preparation useful only to a later outcome joins the folder of the outcome
  that first needs it.
- Letting `implement` derive outside setup from the spec only when it starts —
  the need is already known when shaping selects the service, and deriving it
  later tells the user at the last moment. Implementing outcomes that do not
  need the setup while the user finishes it was also rejected: it interleaves
  waiting with delivery, and outcomes that do not need the setup belong in
  their own folder.
- Triage that detects human answers from comment authors, timestamps, and body
  fingerprints and re-evaluates waiting issues — the runner already knows when
  a person replied, and a shared skill should not guess it from tracker
  history.
- Keeping `discover-opportunity` as a separate conversational entry point — its
  handoff disappears with the session and does not provide the durable app
  premise the greenfield workflow needs.
- Folding blank-page opportunity discovery into the app-context skill —
  divergent search and convergence on a durable app premise require different
  evidence and stopping conditions, while the supported workflow already starts
  from a user-chosen direction.
- Making `shape-idea` create or own app-level context — it couples a permanent
  app artifact to a work-unit shaping lifecycle and makes independent use
  ambiguous. It hands the one answer it draws out to `define-product`.
- A separate skill for revising specs, `babysit-specs` until 2026-12-30 — it
  restated the shaping rules and was one more skill for `implement` and
  `self-ship` to require. The folder whose staleness costs something is the one
  about to be implemented, and `implement` checks that one itself. The ground
  for separating it, that `shape-idea` was already long, went when `shape-idea`
  was cut.
- Having `implement` scan sibling spec folders at its close-out — it would
  cross the boundary that keeps `implement` on one selected folder, and the
  scan is speculative because a sibling may be reshaped before it is built.
- Durable `plan.md` and a plan-writing skill — implementation predictions age,
  while decision-level corrections already have homes in specs, project
  decisions, or repository instructions.
- A separate roadmap, execution ledger, or run-state file — spec folders and
  their `Blocked by:` lines already carry the authoritative contract and the
  order of work; duplicating them creates another artifact that can drift.
- Task files inside a spec folder, cut by `split-into-tasks` — they duplicate
  what separate folders provide and need their own status, supersession, and
  frontier rules. Existing `tasks/` folders get no compatibility path.
- Letting `implement` take several folders and run them in `Blocked by:` order
  — it would restore the old one-run task loop, but the user kept one folder
  per run so `implement` stays simple and ordering stays with whoever starts
  each run.
- Hand-editing a second spec contract in an issue, as Matt Pocock's `to-spec`
  does — the folder holds several documents an issue cannot carry, and a
  hand-written copy drifted in this repository, where three of nine queued
  specs were edited after they were written. A generated readable section in
  the issue keeps one issue without giving it separate authority.
- Creating the issue after merge under a `spec:<slug>` title key — at that
  point the number cannot be written back into `spec.md`, so every later
  lookup had to list issues or search titles. Linear search ranks by meaning
  and can miss an exact title, and flyn accumulated 13 same-title duplicates of
  Done spec issues (FLY-96 to FLY-108). The prefix was also unwanted in titles.
- Creating the issue when shaping closes — an abandoned shape would leave an
  issue behind, while every path (shaping, triage, and a spec delivered with
  its implementation) already passes through PR creation.
- Searching the tracker by title for an existing issue before creating one —
  that search is what produced the duplicates; only an ID a person gives is
  trusted, and remaining duplicates are tidied by hand.
- A `spec` label marking spec issues — review and ready states already keep
  them out of general triage.
- A CI workflow that mirrors spec folders to issues — it ties the convention
  to GitHub Actions and GitHub Issues, while `pr` and `merge` follow whatever
  tracker the section names.
- A separate full reconciliation skill — issue state is a derived surface
  of the same spec lifecycle already inspected by `maintain-project-context`.
  Keeping the full repair in that periodic pass avoids another optional owner,
  while `merge` retains the narrow post-merge update path.
- A claim marker inside the folder — a file written on a branch is invisible
  to a session that checked out the default branch, so two sessions take the
  same folder; the assignee field is visible the moment it is written.
- A separately invoked reconciliation skill for alignment inside one work unit
  — that alignment is part of outcome completion, so it stays in `implement`
  rather than becoming one more required skill, or a user invocation, that
  every ordinary implementation would wait on. A spec that work outside the
  folder made stale is different: `implement` finds it before its first source
  change and returns it to `shape-idea`.
- Session duration as a work boundary — predicted limits fragment coherent
  outcomes prematurely.
- A `run-server` pipeline skill — it exposes a technical mechanism rather than
  the handoff outcome; reconsider a separately invokable preview workflow only
  after repeated independent user requests establish a separate outcome.
- One shared file for every app's facts, or a copy of the whole procedure per
  app — the shared file grows with each app and is read for all of them, and
  copies must all be edited when the procedure changes.
- Listing flows to check, or problems missed before, in `prove-it-works` or an
  app's `verify` — it becomes a checklist and only what is on it gets checked,
  while a test for the problem runs every time.
- Blocking edits to existing tests with a hook — an unattended run stops at the
  needed edits as well.
- Replacing `prove-it-works` with Claude Code's bundled
  `/verify`, or invoking it as a required step — it judges a diff and its
  description rather than spec acceptance criteria, approved reference
  coordinates, the core-loop journey, or per-platform evidence; it has no state
  profiles; whether the model may invoke it depends on a server-side rollout
  flag; it does not exist in Codex; and it leaves an uncommitted
  `.claude/skills/verify/SKILL.md` recipe in the repository. Using the running
  app, trying to break what sits next to the change, and keeping what worked in
  the app's `verify` file were adopted, restated in `prove-it-works`.
- A generic environment-readiness skill — readiness and state controls belong
  to the runtime that can interpret them, while a separately invoked helper
  would make a required completion gate optional and duplicate orchestration.
- Erasing every simulator or emulator before every runtime check — it spends
  fresh-install cost on claims that need only known app state, disrupts shared
  work, and removes the prior state required to verify upgrades and migrations.
- Treating a whole-device erase as a complete clean environment — host build
  tooling and external backend state remain outside the device reset boundary.
- Pausing for approval when no matching runtime-verification skill is installed
  — the user already authorized the technical implementation path, and skill
  availability does not turn ordinary verification-method selection into a
  product decision.
- Limiting final runtime verification to the changed acceptance criteria — a
  locally correct change can still break the product's primary journey; the
  bounded core loop catches that regression without requiring an exhaustive
  application-wide test on every implementation.
- A dedicated follow-up recording skill — it names a mechanism rather than a
  user outcome and would add another installable dependency, while
  `project-knowledge` already owns durable project memory.
- One recurring schedule per follow-up — schedule state grows with the backlog
  and duplicates selection that one manual run can own.
- Several unrelated follow-ups in one checkout or pull request — one failure or
  overlap couples otherwise independent evidence and review.
- A speculative fix from a recorded symptom, a stale local base, or unsettled
  product intent — none establishes that the proposed patch is the verified
  result the project wants.
- Relying on the `project-knowledge` trigger description alone to fire during
  execution — installed context goes unused without explicit routing, the same
  effect measured for vendor agent context.
- Repeating the automated review until it reports nothing — measured runs did
  not converge, and the reviewers are tuned to surface candidates rather than
  to certify a diff.
- Removing the automated review or making it opt-in — its first pass caught
  user-visible defects that verification did not.
- Fixing one review mode for every change — no observed failure justifies it,
  the single pass already bounds the cost of a deeper mode, and a fixed level
  removes judgment the implementer is better placed to apply.
- Counting an invocation or failed attempt as completed review — it allows a
  finished handoff without the independent inspection the workflow promises.
- Treating a skill's review requirement as user authorization, describing
  service-backed review as no transmission, or requesting the same already
  granted authority again — these obscure the real execution boundary.
- Review after every edit — it adds fixed cost without requiring a material
  risk boundary.
- One universal fresh-reviewer protocol — it duplicates or constrains the
  review capabilities already provided by each harness.
- State-only phase commits, correction counters, or a separate run-state
  file — they create more orchestration state than the
  implementation needs and can drift from code.
- Unlimited repair loops — they turn a persistent blocker into unbounded cost
  without adding new evidence.
- Skipping a blocked dependency — later folders would inherit an unresolved
  foundation and make integrated verification ambiguous.
- Fine-grained tickets or horizontal layer folders — they become stale and
  produce changes that are not independently usable end to end.
- Depending on agents to discover vendor context on their own — official
  evaluations showed installed context was frequently left unused unless the
  workflow made retrieval explicit.

## Evidence worth preserving

- On 2026-11-08 a folder-division eval of `shape-idea` (claude-opus-5-5, ten
  held-out cases run twice: three real divisions, six former
  `split-into-tasks` cases, one outside-work case) scored 16/20 exact with the
  rule as first settled and three over-divisions. Saying that dependence alone
  never separates raised it to 18/20; also excluding inferred risk and
  technical layers kept 18/20 at 9/10 per repetition with one over-division,
  on the todo-api case, where the judge counted an API addition placed with
  the UI that first needs it as split across folders. This narrowed the
  foundation reason to a stated material risk.

- On 2026-11-07, two `/verify` runs (Claude Code 2.1.319, claude-opus-5-5) on
  a Todo title-search commit each passed every intended check, cost about
  $0.37–0.40, and took 2–4 minutes. Their adjacent probes found what the
  intended checks did not: an item added while a non-matching search was
  active was saved but never appeared, and a search combined with the `완료`
  filter reported no match although the item existed under `진행중`. Both runs
  also wrote an uncommitted `.claude/skills/verify/SKILL.md`. The skill's text
  was read from that version's bundled files.

- On 2026-10-02, while moving flyn's human conversation to a messenger with a
  resident runner, the user limited `triage-issues` to new issues and removed
  reply detection. A wider split that would have made triage only judge and
  hand off, let `implement` take issues, and let `shape-idea` hand small
  changes to `implement` was deferred to keep the shared skills unchanged where
  not needed.
- On 2026-11-11 in dearly, a prompt change shipped with a one-week
  operational measurement written only in its spec's post-release section;
  nothing raised it when the week passed. The user chose to route every
  later check or decision through tracker issues handled by `triage-issues`,
  with due dates, optional notifications, and a weekly summary requested by
  the project's routine, rather than add a check-running skill.
- A Flyn work unit linked an approved `prototype.html` from `spec.md` and
  recorded 25 screen-state cases checked at three widths, with 98 prototype
  checks passing. The later implementation session listed the artifact but
  never inspected or rendered it, then used device checks of element presence
  and navigation to claim conformance. It missed a detail cover, placed a continue
  action outside its conversation card, omitted location copy, and diverged
  from approved screen compositions. This supports loading the formal handoff
  before source changes, comparing actual screens at the approved coordinates,
  and making unread or uncompared handoff criteria block completion; another
  always-on producer-side review would not address this consumer failure.
- A held-constant four-task Todo implementation eval completed in 31m43s with
  five meaningful commits and no state-only commits. The previous fixed
  fresh-worker protocol was still incomplete after 57m49s with 23 commits and
  at least 15 child-agent invocations. This supports removing fixed
  orchestration overhead, not prescribing a replacement context topology.
- Seven inspected Codex and Claude implementation sessions across four
  repositories showed repeated flow-back failures: verified implementation
  changed downstream contracts, completed code diverged from its final spec, a
  late security review invalidated an earlier completion path, and an initially
  reported performance win failed after product and operational constraints
  were applied. These cases support reconciliation at verified outcome
  boundaries rather than relying on final review or session memory alone.
- In that Todo eval, a risk-selected intermediate review and the final review
  found distinct blocking security issues; a final-review-only variant finished
  in similar time. This supported declaring intermediate review only where risk
  justified it and always retaining the integrated final review. Dividing such
  work into separate folders now gives each boundary its own final review.
- Vendor evaluations cited when the context-installation rule was adopted
  measured large gains from version-matched official context and also showed
  that agents frequently failed to invoke an installed skill without an
  explicit routing instruction.
- Claude Code 2.1.226 exposed `/review` as an alias for `code-review`. A live
  invocation entered the automated review process; a forced Skill permission
  denial then handed `/review` to the user. This supports conditional alias
  guidance, not a cross-version assumption.
- Claude Code 2.1.235 `code-review` modes: `low` reads the diff once in the
  calling session with no subagents and at most four findings; `medium` runs
  eight finder subagents plus one verifier per candidate and is tuned for
  precision; `high` keeps that fan-out but is tuned for recall and instructs
  the reviewer to err on the side of surfacing; `xhigh` and `max` add angles
  and a sweep. With no mode given it reuses the last one typed, so the mode is
  named explicitly. Codex 0.147.0 `review` takes custom review instructions and
  has no effort dial.
- One implementation session took 18 minutes to implement and commit, then ran
  five recall-tuned review rounds over 83 of its 102 minutes. Output tokens
  were 113,003 before the first review and 219,304 inside the review rounds;
  each single pass cost 7 to 26 minutes and 22,400 to 34,302 output tokens.
  Findings fell 10, 6, 5, 4, 1 without reaching zero, and a security trade-off
  the spec had already disposed of was re-flagged in every round, ending as the
  last round's only finding. The first pass alone returned 10 findings of which
  8 were real, in scope, and new. This supports one standard pass with triage:
  the first look carries the value, and repetition converged on re-litigation.
- A second session ended when the user interrupted a third repair round for a
  pathological-input defect the orchestrator itself judged not to affect
  ordinary use. A third reported a fully working, runtime-verified product as
  incomplete because its reviewer was user-only. These originally motivated
  the completion fallback; the 2026-09-07 decision below replaces that fallback
  while retaining the one-pass triage rule.
- On 2026-09-07, task `01a079b9-b926-77d3-8332-3f8e522150d5` requested
  `codex review --uncommitted` as read-only with no transmission. Automatic
  approval review rejected it because sending the diff and related context to
  the model service lacked explicit authorization. No code-review result was
  produced, but the skill allowed completion. A separate model evaluation also
  failed because Codex CLI 0.147.0 did not support the selected model. The user
  approved requiring completed review, distinguishing execution failures from
  a spent pass, and accurately reusing existing authorization. This replaces
  completion-on-review-failure, not the prohibition on automatic review loops.
- Three simulated handoff scenarios compared the old and revised instructions.
  Both recovered supplied execution failures and reused supplied authorization.
  Under a denial, the old wording reported completion; the revision kept review
  pending but handed off a manual command instead of asking for permission.
  The explicit permission-request sentence addresses that observed failure. A
  new scenario with a named service and source scope passed with both the
  pre-clarification and final wording. These are instruction-behavior checks
  with supplied tool outcomes, not proof that live approval policy permits a run.
- A user queued nine spec folders in this repository and implemented them one
  at a time. Three of the nine were edited after they were written, always
  inside the implementation commit that changed the code, so no interview
  settled those edits and no skill owned them. One later implementation session
  discovered mid-way that its spec was stale and discarded every change it had
  made. This supports an owner for cross-work-unit revision and a staleness
  check before the first source change, where the same discovery costs nothing.
- A blind three-way routing run on 2026-09-13 separated `babysit-specs` from
  `shape-idea` and `maintain-project-context` on 22 cases at 2 repeats, with
  `shape-idea` loaded as a distractor. `babysit-specs` scored 10 of 10: all five
  revise-after-ship prompts activated it, and its five negatives went to the
  right neighbour or to none. `shape-idea` captured no revise prompt, which is
  why its description keeps no redirect clause and stays unchanged. The one
  failure was a pre-existing `maintain-project-context` retirement prompt that
  activates no skill; a controlled 6-run before-and-after scored 1 of 6 both
  with and without the redirect clause added that day, so the clause is not its
  cause.
- The `resolve-follow-ups` dispatcher (a 1,716-line script with 1,598 lines of
  tests) was built against races an automated review raised, not ones seen in
  use; by 2026-12-10 no follow-up had been resolved through it while twelve
  waited in this repository. Its judgment contract was what the regression
  suite measured: 40% of rows without the skill, 95% with it.
- On 2026-12-24 an unattended trial of `resolve-follow-ups` in a repository
  that allows agent merges settled a disputed privacy choice itself, because
  one answer looked safer, and merged it. Telling it that choices which give
  people different results are theirs, however safe one looks, ended that in 18
  later trials. The same day it kept adding tests to an earlier run's ready pull
  request until the skill limited it to failing checks, reviews, and conflicts.
