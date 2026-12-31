# Skill design

## Decisions

- A published skill states its goal, inputs, actions, and completion criteria in
  positive terms, then leaves situational method to the model.
- A sentence stays in a skill only when it says where something is written and in
  which form, because another skill or a script reads it; when a person must be
  asked or something needs their authority; or what agents got wrong, as a
  decision contract, an eval record, or a failed case shows. A skill that has
  grown is cut to that first and then measured with its kept suites. Only a rule
  a failing case brings back returns, and the commit names the case. Asking of
  each sentence whether it sounds sensible keeps nearly all of them.
- Use prohibitions only when they protect a real authority or safety boundary or
  prevent a repeated observed failure. Express ordinary constraints as the
  behavior the agent should produce.
- A fixed procedure must name a repeated, observed failure it prevents. Remove
  the procedure when improved models handle that failure without instruction.
- A situation someone only expects is not written as an exception, whoever
  raises it, a review bot included. This covers a project on an older layout,
  a missing tool, and a move that happens once. Before adding one, see whether
  the original sentence can be made simpler so that it already covers the case;
  otherwise leave it to the agent. A rule stays when it protects authority,
  secrets, data, or another step that is hard to undo, when a decision, commit,
  eval record, or follow-up shows the failure it prevents, or when a script or
  another skill relies on the form it fixes. An exception that does not qualify
  is deleted rather than moved to a reference file, which only hides its
  length.
- Point at real artifacts instead of paraphrasing them. Keep detailed material
  in a referenced resource and load it only when needed.
- A published skill never assumes another skill's text is loaded: skills load
  one at a time, so it restates what it needs inline rather than pointing at
  another skill's discipline. Delegation is different from knowledge. A skill
  that invokes another skill of this set by name requires it: it states what it
  hands over and what it gets back, and carries no inline path for the case
  where that skill is missing. Before doing any work, it checks that every
  skill it will invoke is installed, and when one is missing it stops and names
  the skill with the command that installs it. A side task, such as recording
  a follow-up through `project-knowledge`, is required the same way as a main
  step. A name that only appears in a message to the user, such as "rerun
  `setup-issue-tracker`", or in a boundary sentence, is not a dependency.
- A skill never points by path at a script inside another skill's installed
  folder, because install locations differ from skill to skill. It invokes the
  skill that ships the script, as `merge` hands cleanup to `clean-branches`,
  and does not carry its own copy ([worktree-cleanup](worktree-cleanup.md)).
- `add-project-skills` is the one owner of which skills of this set a project
  installs. It installs every skill except those whose context the project
  lacks: `triage-issues` without a recorded issue tracker and `run-schedule`
  without a job file. It also leaves `add-env-key` out of a new install, because
  in Claude Code the `secret-env` mod's `request_secret` tool does the same
  work. That skill stays published and is installed by name, since Codex and a
  session without the mod still have a use for it, and a project that already
  has it keeps it. A skill another installed skill requires is always
  installed, so a subset never reaches a required-skill stop.
  `update-project-skills` does not judge fit itself; it hands new
  installation to `add-project-skills`, so a first install and an update
  never choose differently. `self-ship` and `resolve-follow-ups` are always
  installed. The `secret-env` mod is installed by default whether or not
  `add-env-key` is there ([mod-layout](mod-layout.md)).
- `add-project-skills` also owns the shared section, one marked part of the
  project's always-loaded agent instructions, for rules that must hold in a
  session that invokes no skill. It writes the section from a single source in
  this repository on every install and update, and leaves everything outside the
  markers untouched. The section stays a few lines because always-loaded text
  is followed less as it grows. A rule goes there when it must hold without a
  skill, into a skill when it is a step at a known moment, and into a hook or CI
  when missing it even once is unacceptable. A skill that writes its own route
  or asks the user to choose its content, such as `setup-issue-tracker`, keeps
  doing so.
- Skills outside this set, such as `find-skills`, stay optional: a skill uses
  one when it is present and keeps the same outcome itself when it is not.
- A mod from this repository is optional to a skill in the same way, never
  required. A mod ships through the plugin channel only
  ([mod-layout](mod-layout.md)), so a skills.sh user has no install command
  that would bring it. A skill uses the mod's tool when the session offers it
  and otherwise reaches the same outcome on its own path, telling the user
  what that path gives up. `add-env-key` applies this to `secret-env`.
- `llm-evals` states its purpose, when an eval is finished, and the few rules
  that always hold in `SKILL.md`, and leaves the rest to judgment. The climb,
  the regression suite, the audit of its cell history, the runner contract, and
  what differs between an app feature, a skill, and a bare prompt each sit in a
  reference file read only when that case applies.
- `llm-evals` carries the eval discipline it needs in its own text, distilled
  from claude-api's `build-eval` and `hillclimb` guides, plus the red/green
  contract and `implement` hand-back those guides lack. `claude-api` stays an
  optional skill outside this set: when it is installed and the model under
  test is Claude, `llm-evals` may use its runner scaffold and report builder;
  otherwise it builds the same runner contract in the project's language.
- `resolve-follow-ups` bundles no script: fetching, worktrees, branches, and
  pull requests are ordinary Git and GitHub operations the agent runs itself.
- An orchestration skill may use a specialized skill selected by trigger match
  on the current surface, while retaining the outcome itself when no such
  specialist is installed. A specialist chosen this way is not named, so it is not a required skill. `prove-it-works`
  applies this to the surface a change touches, while the skills that change
  behavior name and require `prove-it-works` itself
  ([pipeline](pipeline.md)).
- `prove-it-works` states its purpose and when it is done, and leaves which
  checks to run and how to try to break a change to the agent. A list of checks
  in a skill shared by every project would be read as the whole job.
- Put trigger conditions in frontmatter descriptions. `project-knowledge`
  triggers when the user reacts to how a result looks, reads, or behaves, or
  picks a look, when project terms are being clarified, when choices that may
  constrain future work are being considered or settled in any session including
  planning, or when a session applies a temporary workaround whose root cause
  stays open, observes an out-of-scope defect with evidence, or gets past an
  obstacle whose cause stays in the repository, but not for lookup or execution
  of settled work.
- `project-knowledge` owns the follow-up criteria, format, and lifecycle.
  Execution skills carry only a routing sentence to it and require it. The
  shared section carries one too, beside the skill's own description, because
  an obstacle comes up in the middle of work that invoked no skill, and in five
  earlier runs the skill alone did not surface at that moment
  ([document-lifecycles](document-lifecycles.md)).
- Evaluate suspected counter-defaults against realistic prompts. When wording is
  revised after seeing a failure, test the revision on a new held-out control.
- Git delivery skills state the requested repository outcome, the authority the
  request grants, the state that must be preserved, and the evidence required
  for completion. They leave ordinary Git command selection to the model.
- `commit`, `pull`, and `pr` each own their outcome, and `commit` owns
  publishing commits too: a push has no meaning without them, and one skill
  holds in one place what a request to commit leaves alone and what a request to
  push may touch. `merge` composes them: it invokes `pull` with its resolved
  remote and base before verification and publication, so base integration and
  conflicts are handled before PR preparation, and invokes `pr` to create or
  update the pull request, so PR body and issue-linking guidance has one copy.
  `triage-issues` raises its pull requests through `pr` the same way. `merge`
  treats `pr`'s finish as an intermediate step and continues to verification and
  merge, then hands the merged branch to `clean-branches`, which owns the removal
  helper.
- `merge` owns merge order itself, with no separate coordinator: work that
  depends on other work is already tied by `Blocked by:` during shaping, so
  only unrelated pull requests remain, and the first ready one may go first.
  After a rebase it re-verifies only behavior that incoming base commits
  overlap, not every check on every rebase.
- A bundled deterministic script also earns its place when a measurement must
  be comparable across runs. `review-sessions` ships the reader that tells
  what a person typed, called, or entered from everything else in a session
  log, masks secrets, and counts sessions, so that a later list and the count
  after a fix follow the same rules as the first; prompt-driven mining cannot
  guarantee that. The model decides only which wordings ask for the same thing
  and which errors share a cause.
- For what the user repeats, `review-sessions` finds repeats and stops there: it
  proposes no fix and no place to put one. Its earlier report proposed an owner
  and a form for every candidate, and no change followed from it. It never asks
  again about an item the user leaves alone.
- What stops the agent is on its list too, when it came back in three sessions
  or more: at most three obstacles, each with its cause and a fix, and nothing
  is changed before the user answers. The user cannot decide from an error
  message alone, and the message often names only a symptom. A session still
  records what it noticed itself as a follow-up
  ([document-lifecycles](document-lifecycles.md)); the list covers what no
  single session sees, that a small stop comes back everywhere, and causes
  outside any repository, such as a machine's shell.
- How long an agent read before its first edit is not counted as a sign that it
  was lost.
- A skill that a scheduled task in the Claude app starts does not set
  `disable-model-invocation`. The app hands over the prompt without expanding
  a slash command in it, so the model has to be able to call the skill.
- Deterministic Git helpers earn their fixed procedure only where ownership is
  unsafe to infer. The worktree removal helper decides whether a worktree is
  used by the current session, an attached process, or a left-over one, and
  removes it only when nothing works inside; it never signals a process.
  [worktree-cleanup](worktree-cleanup.md) owns that procedure. Host-specific
  worktree UI commands remain outside the published contract.
- `babysit-pr` owns answering a pull request's CI and review bots; `implement`
  and `merge` invoke it before handing off or merging. A review thread the
  agent fixed, or declined with written evidence, is resolved by the agent
  after its reply posts. Conversation resolution exists to stop findings from
  merging unanswered, as on PR #106, not to require a person's click; the
  reply stays on the thread for later review. Comments posted on the user's
  behalf carry an agent-authored note and no model name.
- Pull request bases come from the user's request or the remote's advertised
  default branch. Git delivery skills do not assume that `main` exists when the
  repository uses `master`, `trunk`, or another default.
- A push publishes existing commits and leaves dirty changes local. A pull
  preserves dirty work rather than silently committing, stashing, or discarding
  it. PR and merge requests authorize the in-scope commits needed to complete
  their larger outcomes.
- `build-prototype`'s HTML output uses a host-independent handoff: run the
  finished HTML using a method supported by the current harness and share an
  address the user can open. This delivery contract is separate from browser
  verification and the skill carries it directly.
- `implement` requires one completed and triaged automated review, unless the
  user explicitly waives it. Failed execution supplies no review evidence.
  It also owns the runnable product handoff after its acceptance criteria pass,
  including while review is pending with a named blocker. When the repository
  exposes
  the actual result through a user-reviewable local server, run and verify the
  changed routes and states, share an address, and keep the current checkout's
  server available until review finishes or later delivery cleanup, without
  disrupting another checkout or unrelated process. This access does not
  imply human approval.
- A skill that drives an external CLI takes its runner from the target
  project's package manager. `update-project-skills` runs the `skills.sh` CLI
  as `<runner> skills@latest`, because npm aborts `npx` with `EBADDEVENGINES` in
  a project whose `package.json` pins another package
  manager through `devEngines`. A global `npm install -g` reads no project pin
  and stays as written.

## Boundaries

- Instructions may constrain outcomes and safety without prescribing a fixed
  sequence.
- Use a deterministic bundled script when concurrency or destructive lifecycle
  operations require atomic ownership and exact target verification, when
  a measurement must stay comparable across runs, or when a step touches a
  secret value the model must never see. In the last case the script prints
  only what the model needs to decide, never the value. `add-env-key` checks
  whether a key has a value with a script that answers only set or empty,
  because a model reading the line itself can echo the value into its context;
  it leaves the user's choice about `.gitignore` and the choice of editor to
  the model.
- Prefer executable positive direction over lists of forbidden actions.
- UI metadata must continue to match the skill after a substantial edit.
- Eval outputs are disposable; stable prompts and assertions may remain so later
  pruning can rerun the experiment.

## Why

Skill context competes with the user's task, repository context, and other
instructions. Procedures the model already performs reduce adaptability and add
tokens without changing behavior. The durable value is the counter-default: a
constraint tied to an observed failure or project-specific truth.

Positive direction keeps attention on the result the agent must produce.
Unnecessary prohibitions narrow useful judgment, duplicate harness policy, and
make a skill brittle across capable models.

Many projects load the same skill, so an exception for one of them is read by
all of them on every run and takes attention from the rules that matter. In
2026-12 the skills carried several of these: conversions from older tracker
settings and lock files, substitutes for a missing subagent, and conditions for
a scheduled merge that `babysit-pr` had already made unnecessary. They were
removed because an agent that meets such a situation can see it and handle it.
One removal was taken back: without `setup-project`'s evidence for a screen
that cannot be captured, both trials of the Tauri case in its regression suite
stopped short of an observed run on a runner without screen-recording
permission, so that rule prevents a failure that was seen.

## Reconsider when

- A surviving procedure no longer changes outcomes in forward tests.
- A trigger description under- or over-fires on realistic routing evals.
- A task becomes fragile enough that deterministic scripts or a fixed sequence
  are safer than open-ended instructions.
- skills.sh lets a skill declare the skills it requires, so the install can
  pull them in instead of the skill checking at its start.

## Still-rejected alternatives

- General step-by-step workflows — capable models already explore, plan, and
  verify without being forced through a universal sequence.
- Predicted failures as justification for permanent procedure — guardrails earn
  their context cost from observed behavior.
- A `setup-workflow` skill that writes the shared agent-instruction section —
  it asks the user nothing, must be remembered once per project and again when
  the text changes, while every install and update already goes through
  `add-project-skills`.
- Carrying a rule only through calls between skills — it does not run in a
  session that invokes none of them, and each added call is one more skill to
  check when another changes.
- Putting such a rule in personal global instructions — other clients and other
  users of these skills never receive it, and it loads in repositories it does
  not concern.
- An inline fallback for a required skill that is missing — plugin users get
  the whole set and `add-project-skills` always installs every skill an
  installed skill requires, so the fallback runs only for a one-skill
  skills.sh install, yet agents took it as the main path:
  28 of 42 PR-creating sessions used `merge`'s copied rules instead of `pr`. A
  shortened fallback also degrades silently where a stop is visible.
- Requiring `claude-api` for `llm-evals` — it contradicts the rule that skills
  outside this set stay optional, it skips projects on other model providers,
  and its roughly 800 lines of interactive eval guides carry no red/green
  contract or `implement` hand-back. Vendoring those guides whole, which their
  Apache-2.0 license allows, was rejected for size and upstream drift.
- A full copy of `pr`'s body guidance in `merge`, kept identical by a CI
  check — it prevents drift but keeps the long duplicate and needs
  section-comparison tooling.
- A `run-server` skill as an `implement` dependency — it names a technical
  mechanism rather than the handoff outcome; reconsider a separately invokable
  preview skill only if users repeatedly need the same lifecycle outside
  implementation.
- A generic verification skill as an `implement` dependency — framework skills
  own their distinct runtime loops, while `implement` already owns selection and
  the completion gate.
- Listing what stops an agent without its cause and fix, or fixing it without
  asking — the first leaves the user an error message to research, and the
  second changes settings that every session on the machine shares.
- Compressing instructions into aphorisms — short text with floating referents
  can lose executable meaning even when its argument is correct.

- Keeping `human-review` as a published skill — PR bodies already show
  before-and-after results, reasons, and evidence separated into observed,
  inferred, and unverified ([pr-descriptions](pr-descriptions.md)), and
  `explain-visually` explains what the human does not follow. Its only unique
  part was resuming a review across sessions, used in about ten sessions
  against 290 for `implement`, so the user retired it without a new home.

## Evidence worth preserving

- A trigger eval showed the phase-based `project-knowledge` description missing
  all plan-mode decision queries; activity-based wording improved routing while
  remaining imperfect, so trigger prompts stay in the repository.
- Adding the discovery-time clause to that description scored 29 of 29 on a
  shuffled blind routing run, with the original 21 prompts unchanged and all
  eight new discovery and noise prompts correct. Two of the new prompts were
  held out of the wording work.
- An explain-visually pruning eval found most form-selection instructions inert
  but retained the over-rendering brake. Later renderer testing required fresh
  held-out controls because each revised clause fitted the prompt that produced
  it.
- Two held-out forward runs exercised the revised `implement` review text on a
  fixture whose implementation carried two planted defects. Given six findings
  of mixed kinds, the run repaired only the acceptance-criterion break and the
  reproducible ordinary-path defect, reran the affected verification, left the
  spec's already-disposed streaming trade-off unrepaired and unrecorded, wrote
  the out-of-scope defect to `docs/follow-ups/`, kept the style note and an
  unreproducible suspicion in the handoff, invoked no reviewer, and reported
  completion. The second run, told to establish reviewer availability itself,
  invoked `code-review medium` once and got a review of the session's working
  directory rather than its own repository; it detected the mismatch, repaired
  nothing from it, reported the review as producing no evidence about its diff,
  and still reported the verified work complete. That earlier wording separated
  repair from record but also allowed an unusable review to satisfy completion.
  The 2026-09-07 pipeline decision replaces that completion fallback.
- On 2026-12-27, 405 session logs of 30 days on one machine held a command the
  shell refused with "no matches found" in 183 sessions, and 424 of its 493
  occurrences sat in calls that read as a success. No open follow-up in three
  repositories named it. "command not found: agent-browser" looked like a
  missing install, but in 31 of its 41 sessions zsh had taken an unsplit
  variable for the command's name. Four of the sessions that read longest before
  an edit were large tasks, questions, or edits made through a script, not an
  agent that was lost.
- Compressing that review text from 54 lines to 37 kept every behavior eight
  Sonnet runs checked — counting a declared checkpoint and the final pass as
  two reviews and no more, handing off a user-only reviewer with only the
  commands the session confirmed, triaging six mixed findings to their separate
  dispositions, refusing an explicit request to re-review a spent scope, and
  taking the standard mode for a runtime-verified UI change. Two sentences
  broke because compression removed their reasoning while keeping their
  conclusion. Depth selection chose a cloud mode the model cannot invoke once
  "prefer a model-invocable reviewer" was cut, and the wrong-scope rule went
  unapplied because it never named the signal that detects the case. Bounding
  the choice to invocable modes and naming the signal — findings citing paths
  the change does not contain — fixed both, confirmed on fresh held-out
  scenarios: a one-shot production migration drew the deepest invocable mode
  with the cloud mode offered rather than selected, and a notifications change
  reviewed as the payments module was separated from an ordinary out-of-scope
  finding. A conclusion without its reason survives compression as text and not
  as behavior.
- Baseline `build-prototype` controls, and those of a since-retired review
  skill, created and sometimes
  browser-verified their temporary HTML while still returning only a file path,
  offering to run it later, or never reaching a usable link. Isolated post-build
  controls showed that a single host-independent outcome sentence makes both
  harnesses run the HTML and return an address.
- An earlier workflow-pruning eval reduced `implement` from 78 to 29 lines and
  `split-into-tasks` from 102 to 38 while preserving task boundaries, selected
  and final reviews, meaningful commits, full verification, and safe
  interruption handling. A later review removed the remaining implementation
  context and universal reviewer mechanics because no observed default failure
  justified prescribing them. The first split draft failed to update shared
  spec constraints and invented an unsettled audit policy; one narrow constraint
  and a fresh webhook control corrected both. A separate stock-reservation
  control caught and fixed the pre-existing `complete` versus `completed` state
  drift.
- The imported Git skill bodies were reduced from 464 to 137 lines while
  retaining authority, preservation, remote-state, and completion contracts.
  The first routing runner incorrectly converted failed Claude invocations into
  empty selections, so those scores were discarded. After invalid runs became
  explicit failures, a fresh one-pass suite scored 81 of 112 prompts with zero
  invalid invocations: all 56 negative prompts avoided false activation, while
  only 25 of 56 positive prompts activated implicitly. Descriptions therefore
  remain concise and direct invocation is the reliable route.
- Running `update-project-skills` in a bun-pinned Expo project on 2026-09-09
  aborted every `npx -y skills@latest` call. npm 11.17.0 refused the project's
  `devEngines.packageManager` pin of bun 1.3.6 with `EBADDEVENGINES`. npm's
  `package-json` documentation gives an undefined `onFail` the value `error`,
  and `--engine-strict=false` does not bypass the check, while both `bunx` and
  `pnpm dlx` ran the CLI. `npx` aborts the same way on a locally installed
  binary, which is the `npx expo run:*` case, while `npm install -g` keeps
  working from inside the same project. That session recovered on its own by
  switching to `bunx`, so the instruction saves one failed call rather than a
  stuck run. The wording has not been
  tested on a held-out control.
- In dearly session records for the two weeks before 2026-10-09, 42 sessions
  ran `gh pr create`; only 11 loaded `pr`. Of the other 31, 28 created the PR
  inside `merge` from its copied body rules and 3 were `triage-issues` runs,
  whose generic "use available PR skills when they fit" sentence never led to
  `pr`. A GitHub PR template is no substitute: `gh` 2.100.0 ignores it whenever
  `--body` or `--body-file` is passed, which agents always do.
- The `skills` CLI 1.7.1 installs skills one at a time through `--skill` and
  reads only `name` and `description` from a `SKILL.md` frontmatter; it has no
  field for declaring that one skill requires another. A required skill can
  therefore be missing only after a one-skill skills.sh install, and the skill
  itself has to detect that at its start.
- The shared section's line about follow-ups was reworded on training cases on
  2026-12-23: sessions doing other work, two runs each on Sonnet 5.5, stopped by
  something in the repository. "When something stops your work" left all 4 runs
  unrecorded that went another way or ran only their own tests. Naming the
  command that failed recorded those, and left all 4 unrecorded whose command
  succeeded but needed an option its README leaves out or a change undone by
  hand. Naming a command that fails, gives less than it says, needs something
  its instructions leave out, or leaves a change to undo recorded 34 of 34 runs
  that called for it, 32 of 34 after a later edit to the skill, and none of the
  6 controls. Passes on nine held-out cases went from 3 to 8. A rule that has to
  surface at a moment names what the agent sees then, not the kind of problem.
