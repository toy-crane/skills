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
- `define-product` alone writes root `PRODUCT.md`. The document is permanent and
  current across work units so later shaping does not restart from a blank
  product premise. `shape-idea` reads it and hands `define-product` a direction
  that is missing. Its product-only content contract lives in
  [app-context](app-context.md).
- `docs/specs/<slug>/` carries one unit of work: `spec.md` as the anchor and
  `prototype.html` when a surface was approved. A change with several
  separately deliverable outcomes becomes several folders, not task files
  inside one ([pipeline](pipeline.md)).
  `shape-idea` alone writes `spec.md`, and revises a stale one in place, keeping
  the same slug and adding no change log because Git is the archive.
  `build-prototype` writes `prototype.html`.
  Preserve any qualifying project decision, then delete the folder when the
  work ships. A folder whose `## Post-release check` holds a check stays until
  that check is done (its check issue closed, or the user confirms), because
  the measurement file it names lives in the folder.
- The pull request that finishes a folder's work deletes it. `merge` does this
  before the last push, only for folders its own pull request carries, and puts
  a permalink to the folder's last version in the pull request body. When the
  deletion alone would cost the pull request an approval it needs, the folder
  stays. `maintain-project-context` retires what that leaves: a folder merged
  another way, one kept for its check or an approval, and folders from before
  this rule.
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
- When an obstacle's cause sits outside the project, such as in a library, the
  item records what the project can change to avoid it, such as a pinned
  version, a setting, or a check. With nothing to change there, it appears only
  in the closing report.
- For an obstacle a session got past, the next step names a change to the
  repository, in the strongest form that fits: remove the cause, block the
  mistake, say it where the mistake happens, and write prose only when none of
  those can work. An obstacle with no such change to name is not recorded.
  `review-sessions` counts obstacles across sessions, whoever noticed them
  ([skill-design](skill-design.md)).
- Root `DESIGN.md` holds the maker's taste and is permanent and current. Read
  with `PRODUCT.md` and the sources it names, it is enough to compose a screen
  that does not exist yet, and it repeats nothing from `PRODUCT.md`. It reads like
  `PRODUCT.md`: English headings, the text in the user's language, what is settled
  first and what is open after it. In order they are `Look`, `Shared rules`,
  `Supporting`, `Lead`, `Open reactions`, and `Sources`. A section with nothing in
  it is left out. It carries no dates, and it names the files that hold colors,
  type, and components instead of copying them.
- A rule's sentence stands in `DESIGN.md` itself. When there was a real
  trade-off, a decision contract holds the reason, the detail, and the rejected
  alternatives, and the rule links it. A rejected pattern is said by the rule it
  breaks, so it has no section of its own.
- A reaction is one line: the side, the moment the user was looking at, and their
  words. It carries no reason the user did not give and holds only for what they
  saw. When about three on one side point the same way, the agent says what they
  share and asks once whether that is a rule. A yes becomes a named rule and the
  reactions it came from move under it, so that a rule drawn wrongly can be
  traced; a no is kept among the reactions, so that nobody asks again.
- What the user rejected on a screen, or had removed or changed, goes into the
  decision contract of that screen, with or without a reason, and with a
  side-by-side: one picture of the chosen and the rejected under
  `docs/decisions/images/<subject>/`. The line that links it says which was
  chosen. The picture is taken before the screen changes and shows made-up data.
- A look the user chose is written with its colors, type, and corners until the
  code holds them, because the prototype that showed it is deleted with its spec
  folder. What nobody chose is written in the same places with
  `(default: nobody chose it)` at the end of the line, in `PRODUCT.md` and in
  decisions too, until the user confirms or replaces it. Nothing marked is
  settled. A missing reason does not make a line a default.
- `project-knowledge` alone writes `DESIGN.md`. It creates the file with the
  first reaction, look, or decision about how screens look or behave, writes the
  rule of every contract about screens that already exists, and names the
  sources. A file in an older form is brought to this one when it is next edited
  and keeps everything the user settled. Whenever it
  updates the file it keeps a read route in `AGENTS.md`, and in `CLAUDE.md` when
  that file does not load `AGENTS.md`, so both agent clients find it. Projects
  without UI never get the file.
- `AGENTS.md` or `CLAUDE.md` carries repository mechanics, the route to the
  decision index, the route to `DESIGN.md` when one exists, compact
  task-time routes to current official vendor context, and the shared section
  that `add-project-skills` manages ([skill-design](skill-design.md)). It does not cache decision content or copies of external guidance.
- `maintain-project-context` is the periodic hygiene pass across permanent
  product context, the glossary, decision contracts, shipped spec folders, and
  always-loaded repository guidance. It may apply meaning already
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

- Unsettled proposals do not enter the glossary. In `PRODUCT.md`, `DESIGN.md`,
  and decision contracts they stand only under the mark of a default.
- A defect the user reports, such as a wrong total, is not a reaction.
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
- Sweep attempt identities and owners are disposable local automation state, not
  fields in tracked follow-up files. What a sweep learned is evidence about the
  item, so it goes into the existing fields: what was run and on which commit
  under what was tried, and a question only a person can answer, or its answer,
  under the proposed next step. No status field is added. Git history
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

`DESIGN.md` used to hold only links to the contracts, so that a rule had one
source. Its reader then had to open every contract to learn a single rule, and
could not compose a new screen from `PRODUCT.md` and `DESIGN.md` alone. Only the
rule's one sentence now stands in both places. One skill writes both in the same
change, so they do not drift apart, and the reason and the detail keep their one
place in the contract.

Taste had no place at all. A decision contract takes only a settled choice with
a rejected alternative, so "this is not it" was turned away, and the next session
made the same thing again. A reaction is recorded as it was said, because a
reason or a wider rule that the agent adds would be read later as the user's
own. A rule comes from the user's answer, not from a count.

Code keeps only what won. Taste shows more in what lost and in what was taken
out, and neither leaves a trace in the code. Until 2026-12-31 the skills deleted
it: reactions left once they became a rule, and a comparison went on the pick. In
48 decision files of two products about 400 sentences mentioned what the owner
had decided, and only a handful quoted them. Values went the other way: they
stood both in the code and in `DESIGN.md`, and one product kept a test to hold the
two equal.

Deleting a shipped folder was a rule without an owner, so folders stayed. The
session that merges is the last one that knows what the pull request delivered,
and a deletion inside that pull request needs no separate review or later
session. The push it may add costs little, because most merges already push
after the merge request, to rebase or to answer a check. A squash merge can
leave the spec text out of the base's history altogether, but GitHub keeps a
pull request's commits after its branch is gone, so a permalink in the body is
enough to find the text again.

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
- Later sessions repeatedly go looking for the text of a retired spec folder, or
  a permalink in a merged pull request stops opening.
- A `DESIGN.md` grows past about 200 lines; then settle how many reactions stay
  under a rule.
- Pictures under `docs/decisions/images/` make a repository slow to clone.

## Still-rejected alternatives

- Append-only ADRs as active project memory — they preserve every event but make
  current-state retrieval depend on status traversal and ever-growing context.
- A separate current-summary layer — it duplicates authority and can drift from
  the subject contract.
- Deleting a spec folder when `implement` opens the pull request — the spec is
  still in use until the merge: it was read again in 37% of pull requests and
  edited in 14% between opening and the merge request.
- Having the next spec's or implementation's pull request delete folders that
  shipped earlier — it gives a session work that has nothing to do with its
  own change, and the user rejected it for that reason.
- A scheduled cleanup session, or a direct push to the base after the merge —
  the first judges delivery again without the session that knew it, and the
  second bypasses the pull request every other change goes through.
- Skipping CI for the deletion commit — the head that merges must be the head
  that was checked, and a skipped required check leaves a pull request
  unmergeable.
- An `archive/` directory — it adds another semantic layer and moves stable
  addresses for folder cosmetics; Git already preserves the deleted files.
- Loading the whole decisions folder — file growth becomes context growth and
  exposes obsolete claims to the model.
- Flat `docs/specs/<slug>.md` files — related prototypes would
  require a later address migration.
- A hosted issue tracker as the follow-up carrier — it survives worktree
  deletion but adds a remote dependency to a record the repository can hold
  itself; reconsider if follow-ups routinely need assignment or cross-repository
  visibility. Items that need a person's decision or a wait are the one
  exception: in files, nothing brought them back, as when a dearly spec
  deferred a reasoning-quality measurement with no date or owner and it was
  lost, so with a tracker convention they become issues a person sees. Spec
  folders get no issue ([pipeline](pipeline.md)).
- Sending an obstacle to the other repository its cause sits in — in practice
  that was only the repository these skills come from, too narrow a case for a
  rule every project follows.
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
  (YAML tokens plus rationale, alpha in 2026) — it would also carry the reasons
  and rejected alternatives, which a person composing a screen does not need and
  which keep landing in contracts.
- `DESIGN.md` that only links the contracts, without a rule's sentence — see
  Why.
- A separate skill that maintains `DESIGN.md` — a rule and its contract are
  written in one step inside `project-knowledge`; a second skill would add a
  required dependency for that single step.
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
  inline `sleep`.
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
- What a session writes down after getting past an obstacle, on 36 held-out
  situations run twice each on Sonnet 5.5 on 2026-12-23: the text before the
  obstacle rule passed 60 of 72 runs and wrote an item in 11 of the 36 that
  called for none, 10 of them for a cause the open work could still remove. The
  final text passed 71 of 72 and did so once. The proposed next step went wrong
  longest. When someone else owned the files, items asked that person first,
  offered two ways, or documented the workaround, until the text said that the
  owner decides when reviewing the pull request.
- Shipped folders without an owner for their deletion: on 2026-12-23, seven
  repositories using these skills had shipped 354 spec folders and still held
  264. Of the 88 deletions that could be dated against the merge, 86 came
  within 7 days and none after 14, so a folder that misses its merge stays. In
  63% of 926 merges the session pushed again after the merge request anyway.
  These are pattern counts over local session logs and Git history, not exact
  figures.
- What deletion costs later work: 168 of those 354 folders were opened again
  by a later session, nearly all within 14 days, many while shaping a
  neighbouring feature. In the repository that had deleted 77 folders, later
  sessions went looking for 5. In all six merged pull requests checked, across
  three repositories, the deleted text was still readable at the pull
  request's last commit after its branch was gone.
- What `merge` has to be told about retirement, on 25 fixed pull requests in
  temporary repositories: over two runs each, the text before this rule never
  deleted a folder its pull request had finished. Four things had to be stated.
  A first wording, which asked only to keep decisions that guide later work,
  copied a choice one feature faces into a decision document in 4 of 28 runs,
  three times with a reason the spec never gave, so a decision moves only when
  the spec gives its reason. A one-feature choice that did have a reason was
  still copied in 3 of 12 runs, until the text asked for work on other features
  and said a reason alone is not enough; then in none of 10. With nothing said
  about approvals, 1 of 4 runs pushed the deletion onto an approved pull
  request, lost the approval, and could not merge. With these stated, all 50
  runs ended as intended.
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
