# Skill naming

## Decisions

- A skill users invoke directly takes a short imperative verb-object name.
- A skill that triggers in the background or is invoked by other skills keeps a
  discipline noun.
- Check candidate names against built-in commands in Claude Code and Codex;
  `/plan` is reserved by both.
- `define-product` names the work of turning a user-chosen app direction into
  permanent, current product context. It does not use the `one-pager` artifact
  format or imply application scaffolding in its name.
- `maintain-project-context` names the deliberate periodic pass that keeps the
  project's durable context current, concise, and internally consistent. The
  object covers product context, terms, decisions, completed work-unit records,
  and always-loaded repository guidance without granting authority to invent
  new product meaning or project decisions.
- `shape-idea` names the work of turning a chosen direction into bounded,
  implementation-ready decisions; the spec is its handoff, not its activity.
- `project-knowledge` names the current terms and settled decisions for future
  reuse that it maintains. As a discipline noun, it fits a background or
  inter-skill capability without naming a specific decision-maker.
- `explain-visually` is the deliberate exception to verb-object grammar: the
  object changes on every invocation, while visual rendering is the capability
  the skill adds.
- `implement` is a deliberate one-word exception to verb-object grammar: the
  object is the selected spec folder and changes on every invocation. It names
  the complete responsibility without exposing task, agent, or orchestrator
  mechanics.
- `babysit-specs` names keeping queued specs current as other work ships, in
  ordinary verb-object form. The user chose it over `revise-spec` because
  babysitting names a recurring watch rather than one rewrite, and the
  "babysit-something" grammar is one Claude Code users have already seen.
  Claude Code 2.1.267 carries `babysit-prs` only as
  the placeholder example in its `/loop` skill description and input field, not
  as a shipped command, and Codex 0.147.0 carries nothing under the name, so
  the name collides with no built-in. The object is plural because the default
  run takes every folder under `docs/specs/`.
- `resolve-follow-ups` names the user-visible outcome of clearing recorded
  follow-up work. Worktrees, workers, schedules, and pull requests remain
  execution details rather than the skill name.
- `expo-smoke-test` takes the established QA term for its activity rather than
  verb-object grammar. Smoke testing already names a broad, shallow pass over
  the flows whose failure makes a build pointless, which is what the skill's
  core-loop half does. A skill name installs into a flat global namespace, so
  the `expo` marker keeps the stack scope visible next to same-concept skills
  for other stacks.
- `commit`, `pull`, `push`, `pr`, and `merge` are one-word exceptions because
  they are already the standard user-facing Git operations. Their object is the
  current repository change or branch, and longer verb-object aliases would be
  less predictable in both Claude Code and Codex.
- `setup-issue-tracker` names the one-time act of recording which tracker a
  repository uses, in verb-object form. The user invokes it by hand, so it
  carries no trigger clause. Matt Pocock's `setup-matt-pocock-skills` bundles
  the same act with a source name; naming the source in a skill name was
  rejected here because a user should predict the command from the work, not
  from where the skills came from.
- `clean-branches` names the local leftovers of finished work cleared: the
  worktree and local branch of a merged or closed pull request, detached
  worktrees the base contains, and folders that lost their Git registration.
  It replaced `clean-worktrees` when `merge` started handing it the branch it
  merged, because a merge made from an ordinary checkout leaves a branch to
  delete but no worktree. The branch is the unit every merged case shares and
  the word users already use for the sweep. The object is plural because the
  direct request is a sweep; the one branch `merge` passes is a special case
  of it. The user chose it over `clean-merged`, which misses closed pull
  requests, and `clean-local`, which reads as `git clean` and suggests
  deleting uncommitted files the skill in fact preserves. Earlier,
  `sweep-worktrees` lost because `resolve-follow-ups` already uses that verb
  for its run unit, and `prune-worktrees` because it reads as `git worktree
  prune`, which only drops registrations whose folder is gone. The
  description says it leaves remote branches alone.
- `tdd` keeps its name after dropping the one-test-at-a-time alternation,
  because it still writes each new-behavior test before the behavior and sees
  it fail first, which is what the name promises. The skill body states that
  several tests may precede one implementation.
- `update-project-skills` names the outcome a user asks for: every skill
  installed in the project brought to its latest published version. The object
  is the project's installed set from every source, and the Toycrane-specific
  reconciliation of new, retired, and companion-agent-bearing skills is a step
  inside that outcome rather than the name. `project` keeps the scope distinct
  from a user-global update.
- `llm-evals` is a discipline noun beside `tdd`: `implement` invokes it for
  criteria about LLM output, and users may invoke it directly. It names
  proving LLM behavior with evals in plain words. `eval-driven-development`
  was rejected as long and unfamiliar, and `prompt-evals` as too narrow, since
  the behavior under test may be a tool-using agent rather than one prompt.
  Claude Code 2.1.319 and the installed Codex carry nothing under the name.
- `audit-evals` names the deliberate pass over a regression suite's cell
  history in verb-object form, because users invoke it directly. "Audit" says
  it reads and reports before anything changes, and the plural object covers
  every suite under an eval root. It stays separate from `llm-evals`, whose
  discipline noun names building and climbing an eval ([testing](testing.md)).
  `prune-evals` was rejected because demotion keeps every cell, and pruning
  reads as deletion. Claude Code 2.1.321 and the installed Codex carry nothing
  under the name.
- `babysit-pr` names watching one pull request through CI and review bots,
  in the same "babysit-something" form as `babysit-specs`: a recurring watch
  that also fixes, not a one-time look. The object is singular because each run
  owns one pull request, which also keeps it apart from the `babysit-prs`
  placeholder in Claude Code's `/loop` description. `watch-pr` was rejected
  because it reads as watching without fixing.
- `prove-it-works` names the purpose, showing that a change really works, rather
  than the means of using the app. The user chose it. `verify-change` reads too
  close to an app's own `verify`, `try-app` names only the means, and `verify`
  is taken twice: by Claude Code's bundled command and by the file each app
  keeps, which in a repository with one app would sit at the same path as the
  shared skill. It is a clause rather than verb-object grammar because its
  object, the change just made, is different on every call.
- `self-ship` names carrying one spec folder to a merge with no person present,
  echoing self-driving: the name says the work is handed over, and "ship"
  covers what follows a merge in a repository whose CI/CD deploys from the
  default branch. The skill itself stops at the merge. `ship-spec` fit the
  verb-object grammar but hid the autonomy; `autoship` read as mechanical;
  `self-land`, `self-drive`, and `self-merge` were weighed; `full-send` was
  rejected as slang borrowed from its source.

## Boundaries

- Folder names, frontmatter names, manifest paths, symlinks, documentation, UI
  metadata, and inter-skill references change together when a skill is renamed.
- Historical names may appear in Git history but not in current contracts or
  examples.

## Why

Invoked names should read as commands a user can predict, while background names
should read as practices. Naming the work instead of its deliverable or source
tradition keeps the trigger understandable without prior knowledge of the
repository.

## Reconsider when

- A host removes the distinction between invoked and background skills.
- Claude Code and Codex no longer reserve overlapping command names.

## Still-rejected alternatives

- Bare deliverable nouns such as `plan` or `spec` — they collide with built-ins
  or with artifacts discussed in ordinary prose.
- A namespace or one uniform verb for all skills — the names stop matching what
  users naturally ask each skill to do.
- `write-spec` for shaping — it overstates document production and hides the
  investigation and decision work.
- `revise-spec` or `update-spec` for keeping queued specs current — `revise`
  reads as one deliberate rewrite rather than the recurring pass the skill
  performs, and `update` reads as a mechanical sync that asks nothing.
- `create-one-pager` for app context — it names the output format rather than
  the product-definition work.
- `start-app` for app context — it implies scaffolding or implementation beyond
  the context artifact.
- `shape-app` for app context — it makes its app-level responsibility difficult
  to distinguish from the work-unit responsibility of `shape-idea`.
- `domain-modeling` for project knowledge — it names a DDD tradition rather
  than the files the skill maintains.
- `knowledge-stewardship` — it describes the AI's caretaker role accurately but
  is longer and more abstract than the project artifacts people need to find.
- `memory-layer` — memory already names CLAUDE.md and harness-managed memory.
- Naming the maintenance pass after decision compaction — decisions are only
  one of the durable context surfaces it reconciles, while compaction omits
  currency and consistency from the user-visible outcome.
- `expo-e2e-check` for the both-platform pass — E2E names a test-suite runner
  category in the React Native ecosystem, where Maestro and Detox own the term,
  rather than an agent-driven verification loop.
- A bare `smoke-test` without the stack marker — installed skill names share one
  flat namespace, so the same concept for another stack would collide.
- Renaming `tdd` to `testing` — chosen while test order was to be left to the
  agent, then dropped once test-first stayed. The rename would touch every
  install, strand `/tdd` users and lone `implement` installs, and put a generic
  name into the flat skill namespace, with no gain in accuracy.
- `sync-toycrane-skills` for the installed-skill update — it named one source
  and the reconciliation mechanism; once the skill refreshes every installed
  skill, a source-branded name under-describes the outcome the user asks for.
