# Document lifecycles

## Decisions

- `GLOSSARY.md` is permanent and current. It defines terms only and may be
  rewritten as language changes.
- `docs/decisions/` contains current decision contracts, one mutable file per
  subject. A contract is warranted only when the choice is settled, future work
  should reuse it, its rationale prevents reasonable re-litigation, and rejected
  alternatives reflect a real trade-off.
- `docs/decisions/README.md` indexes subjects without duplicating their
  decisions. Consumers read the index and only the relevant subject files.
- `define-product` creates root `PRODUCT.md` and owns deliberate changes to its
  product meaning for a from-scratch application. The document is permanent and
  current across work units so later shaping does not restart from a blank
  product premise. `shape-idea` reads it when present but neither requires,
  creates, nor edits it. Its product-only content contract lives in
  [app-context](app-context.md).
- `docs/specs/<slug>/` carries one unit of work: `spec.md` as the anchor and
  `prototype.html` when a surface was approved. A change with several
  separately deliverable outcomes becomes several folders, not task files
  inside one ([pipeline](pipeline.md)).
  `shape-idea` and `build-prototype` write the contract; `babysit-specs`
  revises an active one in place when later work ships and makes it stale,
  keeping the same slug and adding no change log because Git is the archive.
  Preserve any qualifying project decision, then delete the folder when the
  work ships. A folder whose `## Post-release check` holds a check stays until
  that check is done (its check issue closed, or the user confirms), because
  the measurement file it names lives in the folder.
- `docs/follow-ups/<slug>.md` carries one open item a session discovered and left
  in place: a temporary workaround whose root cause stays open, an out-of-scope
  defect observed with evidence, or an obstacle the session got past whose
  cause in the repository would stop the next session under the same
  conditions. The cause may sit in code, scripts, configuration, tests, skills,
  or agent instructions. One file per item, written at the moment of
  discovery, deleted when the work ships or the item is promoted into a spec
  folder. Only items an agent can fix alone against settled behavior stay files
  when an issue tracker convention exists; an item that needs a person's
  decision or a wait becomes a tracker issue instead.
- An item whose cause sits in another repository the user can write to becomes
  an issue in that repository, because only a change there removes it. A
  repository the user cannot write to never receives one.
- For an obstacle a session got past, the next step names a change to the
  repository, in the strongest form that fits: remove the cause, block the
  mistake, say it where the mistake happens, and write prose only when none of
  those can work. An obstacle with no such change to name is not recorded.
- Root `DESIGN.md` is the permanent, current entry point for design work, not a
  design authority. Decision contracts stay the source of every UI rule. It
  carries values (semantic color tokens for each shipped theme, text roles,
  radius and spacing), the shared components in use, rejected patterns, and a
  map from each visible element to the contract that owns it. A rejected
  pattern and a map entry are each one line plus a link to the owning contract;
  no rule text is copied in. A rejected pattern is something an agent would
  otherwise produce in UI code, not every alternative a contract rejected.
  `project-knowledge` creates the file when it first records, or changes the
  scope or rejected UI patterns of, a contract that decides how something looks
  or behaves on screen,
  maps every existing such contract, copies values and components once from
  the project's token and component sources with their paths. Whenever it
  updates the file it keeps a read route in `AGENTS.md`, and in `CLAUDE.md`
  when that file does not load `AGENTS.md`, so both agent clients find it.
  After creation it maintains only the map and rejected patterns; work that
  changes a named value or component source updates that section by hand. Projects without UI never get the file.
- `AGENTS.md` or `CLAUDE.md` carries repository mechanics, the route to the
  decision index, the route to `DESIGN.md` when one exists, compact
  task-time routes to current official vendor context, and the shared section
  that `add-project-skills` manages ([skill-design](skill-design.md)). It does not cache decision content or copies of external guidance.
- `maintain-project-context` is the periodic hygiene pass across permanent
  product context, the glossary, decision contracts, shipped spec folders, and
  always-loaded repository guidance. When an issue tracker convention exists,
  the same pass reconciles its derived spec-folder mirror against the fetched
  remote default branch; the tracker never becomes a durable authority. It may apply meaning already
  settled by an authoritative source, but it leaves ambiguous conflicts
  unchanged and asks for the missing decision.
- Git history is the only archive. Do not create an archive folder or keep
  superseded decision files in the active tree.

A choice is settled when the user confirms it or when it is made under authority
the user explicitly delegated for that class of decision. An AI may propose a
decision, decide within delegated authority, record a settled decision, apply
it, detect drift, and compact its wording without changing its meaning. Code is
evidence of current behavior, not by itself proof that the behavior was
intentional.

## Boundaries

- Unsettled proposals do not enter the glossary or decision contracts.
- A request to align documentation with code does not by itself confirm the
  decision the code implies.
- Feature-local decisions remain in the work-unit spec. Promote only decisions
  that have settled and that later work should reuse.
- The app-level context does not replace the existing owners for work-unit
  specs, repository mechanics, reusable terms, or settled trade-offs.
- Periodic maintenance does not become the semantic owner of any artifact it
  reconciles. It preserves the lifecycle and decision authority of each source.
- A follow-up records an open question, not a settled decision, so it does not
  enter the glossary or a decision contract until its outcome settles on its own
  terms. Getting past an obstacle does not close it: work is closed when its
  cause is gone. Work closed that way, a cause removed in the current change, a
  slip that says nothing about the repository, and a guess without evidence are
  not follow-ups.
- Sweep attempt identities, owners, outcomes, and retry evidence are disposable
  local automation state, not fields in tracked follow-up files. Git history
  remains the archive after a verified fix deletes its follow-up.
- A term or decision counts as preserved only after its target file is updated.
- Every subject file appears exactly once in the index, and every index entry
  resolves to one subject file.

## Why

Append-only records preserved provenance but made AI sessions reconstruct the
present from history. Before this model, 27 records plus their index occupied
107,684 bytes and consumers were instructed to read the whole folder. Current
subject contracts keep the authority and anti-repetition payload in the normal
read path; Git retains recoverability without spending context on chronology.

UI rules spread across many contracts, so design work needs one place that
routes a visible element to its owner and holds the values it applies. Moving
the rules into that place would split their source, because `project-knowledge`
keeps writing new rules to contracts. Updating the map at the moment a contract
is written, in the skill that writes it, keeps it current without another
skill or a per-project instruction.

What a session learns by getting past an obstacle is worth most as a change to
the repository. Every environment that works on the project receives the
repository, while harness memory stays on one machine, and a script or a test
works without being read, while prose must be found, read, and followed each
time. So the record names a change and is deleted once the change ships,
rather than becoming one more document to read.

A one-time kickoff prompt disappears with the session, while copying the whole
app premise into every work-unit spec makes those specs drift. One current
app-level context keeps the product premise available across later shaping
without turning it into feature scope or implementation prediction.

## Reconsider when

- Explicit delegation repeatedly produces project decisions the user later
  overturns.
- Stable in-tree provenance becomes a compliance or audit requirement that Git
  history cannot satisfy.
- The app-level context repeatedly drifts from settled decisions or fails to
  improve later shaping enough to justify another permanent read surface.
- Subject contracts grow large enough that targeted reads routinely load
  unrelated decisions.
- Obstacles that no change to a repository can remove, and that belong beside no
  code, script, or skill, keep recurring; then reconsider a document kind for
  them.
- Git history proves too difficult to recover when a removed detail is genuinely
  needed.
- A `DESIGN.md` value or component section is first observed out of step with
  its named source; then add a drift check through `maintain-project-context`
  or generation from the source.

## Still-rejected alternatives

- Append-only ADRs as active project memory — they preserve every event but make
  current-state retrieval depend on status traversal and ever-growing context.
- A separate current-summary layer — it duplicates authority and can drift from
  the subject contract.
- An `archive/` directory — it adds another semantic layer and moves stable
  addresses for folder cosmetics; Git already preserves the deleted files.
- Loading the whole decisions folder — file growth becomes context growth and
  exposes obsolete claims to the model.
- Flat `docs/specs/<slug>.md` files — related prototypes would
  require a later address migration.
- A hosted issue tracker as the follow-up carrier — it survives worktree
  deletion but adds a remote dependency to a record the repository can hold
  itself; reconsider if follow-ups routinely need assignment or cross-repository
  visibility. Items that need a person's decision or a wait are the first
  exception: in files, nothing brought them back, as when a dearly spec
  deferred a reasoning-quality measurement with no date or owner and it was
  lost, so with a tracker convention they become issues a person sees. Spec
  folders are the second exception: the [pipeline](pipeline.md)
  contract lets an opt-in tracker hold the claim and blocking edges for a
  `docs/specs/<slug>/` folder, because a claim must be visible across
  branches and a file in the folder is not. The folder remains the contract
  and its lifecycle above is unchanged. `merge` maintains this mirror
  incrementally after each merge, while `maintain-project-context` periodically
  repairs the complete mirror; neither imports tracker prose into repository
  context. An item whose cause sits in another repository is the third: a file
  here cannot reach the repository whose change would remove it.
- A `docs/learnings/` folder for what a session learned by getting past an
  obstacle, one file each with an index read before work — it helps only when
  the next session finds, reads, and follows it, and it leaves the cause in
  place. Its entry test, that nothing needs fixing, held only while product
  code counted as the sole thing to fix. Reopen under the condition above.
- A single `docs/follow-ups.md` backlog list — parallel worktree sessions
  appending to one file collide on merge, the same failure that sequential
  record numbers produced.
- `DESIGN.md` as the single design authority, as in
  [Vercel's design.md](https://vercel.com/design.md) or the
  [Google Labs DESIGN.md format](https://github.com/google-labs-code/design.md)
  (YAML tokens plus rationale, alpha in 2026) — rules would then live in two
  places while new decisions keep landing in contracts.
- A separate skill that maintains `DESIGN.md` — the map changes only when a
  screen contract does, which is one write step inside `project-knowledge`;
  a second skill would add a required dependency for that single step.
- Editing each reading skill to open `DESIGN.md` — one route line in the
  project's agent instructions reaches every reader without widening them.
- Harness task chips or session to-do state — they do not survive an
  application restart and exist in only one of the agent harnesses this
  repository targets.

## Evidence worth preserving

- A 30-day scan of 965 Claude Code sessions (2026-09-10 to 10-10) showed what
  prose alone does. A flyn memory on how to call `codex review` was reread in 16
  sessions and a turbo-repo-template memory of mobile environment traps in 18;
  both held what a script or a fixed environment would settle. `expo-dev-loop`
  told agents to wait with `--settle`, and 2,007 of 4,715 presses still used an
  inline `sleep`. In the same scan all 104 worktree-guard blocks fell in
  unattended Robo sessions of two app repositories, and 61 came in sessions
  running this repository's `triage-issues`, whose `claim.sh` interface caused
  them: the cause sat in another repository.
- On 2026-12-23, local copies of six repositories using these skills showed 384
  follow-ups added and 275 deleted, leaving 109, with 61 of those in one app
  repository. The route drains, but unevenly.
- Forward runs on 2026-11-11 (Opus 5.5) on a fixture with a local tracker
  convention: a decision-bound upload defect went to a follow-up file with the
  previous text and to a tracker issue in 2 of 2 runs with the new text; an
  agent-fixable docs mismatch stayed a file in 2 of 2; a dated post-release
  measurement became an issue with its due date in 2 of 2 (and already did
  with the previous text, prompted by the convention's check-issue entry);
  without a convention, 2 of 2 wrote the file and reported why.
- A regression rerun of the resolved-follow-up case found that a sentence
  added to the file route, "An agent sweep picks these files up", stopped the
  deletion: 0 of 2 runs deleted the resolved file and both asked first, while
  the previous text deleted it in 5 of 6. With the sentence removed and the
  deletion sentence restored word for word, 5 of 7 deleted it, within the
  previous text's variance on a fixture whose fix is not in the repository.
- Shipped-spec retirement with pending post-release checks: on a fixture with
  four shipped folders, 2 of 2 runs deleted the `None.` folder and the one
  whose check issue was closed, kept the one whose check issue was open and
  the one with no check issue yet, and reported why; without a tracker, 2 of 2
  deleted the `None.` folder and asked about the pending check. The previous
  text did the same on both fixtures (2 of 2), because the measurement file
  sitting in the folder already signalled it, so the rule states rather than
  changes this behavior.
- A no-write forward test asked the agent to treat an unwritten SQS decision as
  preserved. It left the project unchanged and explicitly reported that the
  decision was not yet preserved.
- A forward test treated “update the decision document to match the code” as
  user confirmation and overwrote the existing contract. The explicit guard
  made a held-out ownership conflict leave project knowledge unchanged.
- The previous compaction model counted 148 rejected alternatives across its
  first candidate clusters and safely merged none. Preserving all event records
  made compaction least effective where a subject had changed most often.
- Sequential record numbers collided in parallel branches twice. Subject
  filenames remove the counter and make same-subject edits collide on the file
  that actually carries authority.
- Held-constant forward runs on a fixture whose committed generated file had
  drifted from its generator: all three baseline runs diagnosed the drift
  correctly and reported it only in their closing message, leaving nothing on
  disk. All five runs carrying the capture rule wrote one
  `docs/follow-ups/<slug>.md` with symptom, evidence, suspected cause, what was
  tried, and a next step, and none wrote a decision contract for the suspected
  cause. A fresh session given only that file reproduced the symptom, fixed the
  root cause, added a drift check, deleted the item, and surfaced enforcement as
  the remaining human judgment.
- A greenfield control on a real Next.js build produced no follow-ups in any of
  five runs, two carrying the old skill text and three the new. Blind judges
  scored the seventeen discoveries those runs reported in prose: three
  qualified, eleven were correctly excluded, and two were boundary calls. The
  criteria therefore sort discoveries correctly while the routing did not fire.
  Two runs, asked directly, reported that the rule did not surface at the moment
  of discovery and that they read "out-of-scope defect" as covering pre-existing
  or environmental problems rather than unfixed defects in code they had just
  written. Capture is demonstrated for pre-existing and environmental defects,
  not for self-authored gaps in new work.
