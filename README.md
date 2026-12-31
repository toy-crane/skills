# Skills

[![skills.sh](https://skills.sh/b/toy-crane/skills)](https://skills.sh/toy-crane/skills)

A composable, model-agnostic set of skills for product definition, shaping,
prototyping, implementation, runtime verification, human
review, project knowledge, verified follow-up resolution, test-first
development, project skill updates with cross-client custom-agent
synchronization, and safe Git delivery. Install selected skills or the complete plugin.

## Install

Choose copy-in installation or the managed plugin.

### skills.sh (copy into your project)

Copies selected skill folders into your project for local editing.

```bash
npx skills@latest add toy-crane/skills
```

Choose the skills and coding agents to install.

If an existing copy was installed before the source catalog moved into the
`git` and `workflow` groups, run the add command once more instead of
relying on `skills update`. The CLI tracks the exact upstream skill path, while
the reinstallation keeps the same skill names and refreshes that path.
`update-project-skills` reports such entries instead of reinstalling them.

The product-context workflow replaces `discover-opportunity` with
`define-product` and renames `compact-decisions` to
`maintain-project-context`. A copy-in installation does not receive aliases for
the retired names; remove those old copied folders after installing the
replacements.

Four skills were retired in version 0.111.0, and their work moved:
`define-product` asks for the direction that `find-direction` drew out,
`shape-idea` revises a spec as `babysit-specs` did, one folder at a time,
`llm-evals` holds the audit of `audit-evals`, and `commit` publishes as `push`
did. `update-project-skills` removes the retired copies it manages; remove other
copies by hand.

### Project update (installed skills + companion agents)

Install `update-project-skills` once, then invoke it whenever a project should
follow the latest published skills:

```bash
npx -y skills@latest add toy-crane/skills \
  --skill update-project-skills \
  --agent codex claude-code \
  -y
```

A project installed before `add-project-skills` existed needs it once
before its next update, because `update-project-skills` hands new installation
to it and stops with this command when it is missing:

```bash
npx -y skills@latest add toy-crane/skills \
  --skill add-project-skills \
  --agent codex claude-code \
  -y
```

Use `/update-project-skills` in Claude Code or `$update-project-skills` in
Codex. It updates every skill recorded in `skills-lock.json` through
`skills update`, whatever its source, then reconciles the Toycrane set:
retires unpublished managed skills, hands new installation to
`add-project-skills`, and materializes any companion custom agents into
both `.claude/agents/` and `.codex/agents/`. Third-party skills are refreshed in
place only, and the locks preserve project-owned skills and agents unless the
user explicitly approves adopting a colliding name.

This is the cross-client installation path for companion agents. A skill folder
can carry their source payload, but neither client discovers that nested payload
as a native custom agent on its own.

### Claude Code plugin (managed bundle)

Installs the complete set as a read-only bundle. Updates arrive with new plugin
versions.

Inside Claude Code:

```
/plugin marketplace add toy-crane/skills
/plugin install toycrane-skills@toycrane
```

Or from your shell:

```bash
claude plugin marketplace add toy-crane/skills
claude plugin install toycrane-skills@toycrane
```

The plugin installs the managed skill bundle for Claude Code. Run the
project-local sync workflow above when the same project also needs companion
agents in Claude Code and Codex.

### Shared section

`add-project-skills` keeps one marked section in the project's `AGENTS.md`, and
in a `CLAUDE.md` that does not load it, for the few rules that must hold in a
session that invokes no skill. Every install and update through
`add-project-skills` or `update-project-skills` refreshes the text between
`<!-- toycrane-skills:start -->` and `<!-- toycrane-skills:end -->` and leaves
the rest of the file untouched. Plugin-only projects and skills picked by hand
with `npx skills add` do not get it until one of those two runs.

## The pipeline

The workflow carries what the maker wants through to the finished result. These
lines stand near the top of the five skills that carry it and in the
[shared section](#shared-section), and most of what those skills do follows from
them:

> Carry the maker's point of view through to the result. A result without one is
> slop. A point of view has two parts:
>
> - **Direction**: what this is for and what it gives up for that, in
>   `PRODUCT.md`.
> - **Taste**: what pulls the maker and what grates, which only shows when they
>   react to a real result, in `DESIGN.md`.

```mermaid
flowchart LR
    DP["define-product<br/>asks what the product gives up"] --> P[/PRODUCT.md/]
    P --> SI["shape-idea<br/>one work unit"]
    SI <-->|"a choice to see"| BP["build-prototype<br/>a real screen to react to"]
    SI --> S[/"docs/specs/checkout/"/]
    BP -->|"approved screen"| S
    S --> IM["implement<br/>one folder per run"]
    IM -->|"stale spec"| SI
    IM --> PR["ready pull request"]
    BP -->|"reaction"| PK["project-knowledge"]
    PR -->|"reaction"| PK
    PK --> D[/DESIGN.md/]
    D --> BP
```

1. `define-product` asks for a scene of real use, shows candidates for the change
   the product promises, and asks which of two things you said goes when both
   cannot hold. The answer is the direction in `PRODUCT.md`.
2. `shape-idea` draws the purpose of one piece of work from that direction and
   writes `docs/specs/<slug>/spec.md`. It asks about the direction only when
   there is none, and it brings a spec back in line when later work left it
   stale.
3. `build-prototype` shows a finished screen early, with the choices it made that
   you are most likely to want otherwise. Your reaction goes to `DESIGN.md` in
   your words. When about three reactions point the same way, you are asked once
   whether that is a rule.
4. `implement` builds the approved spec, proves it in the running app, has it
   reviewed once, and opens a pull request. It ends by saying where the result
   departs from the direction and what it chose itself.

What nobody has settled is never passed off as settled. A line an agent chose
for you ends in `(agent's choice)` until you confirm or replace it, and saying
"you decide" never stops the work.

Start at any step. Each skill reads the files the earlier ones leave when they
exist. Pass a whole spec folder to `implement`, not the `spec.md` inside it, and
invoke the same folder again after an interruption:

```text
/implement docs/specs/checkout/     # Claude Code
$implement docs/specs/checkout/     # Codex
```

- **[define-product](./skills/workflow/define-product/SKILL.md)**: Ask for the
  direction of a product you want to make, and keep it in one current
  `PRODUCT.md` with its users, problem, promise, core loop, key journeys,
  boundaries, success signals, assumptions, and unknowns. It names no feature
  list. Finding an idea from a blank page is outside it.
- **[shape-idea](./skills/workflow/shape-idea/SKILL.md)**: Turn one problem into a
  spec that implementation must preserve, or revise one existing spec. It settles
  what is expensive to get wrong with one question at a time, says which of the
  things users can do today change, and divides a change into linked spec folders
  after you approve the division. It starts by itself when a request leaves open
  what people will see or use.
- **[build-prototype](./skills/workflow/build-prototype/SKILL.md)**: Build every
  screen in one dummy-data HTML file in the project's own look, or compare up to
  three alternatives for one choice. An approved prototype is saved beside the
  spec.
- **[project-knowledge](./skills/workflow/project-knowledge/SKILL.md)**: Record
  what later work should reuse: your reactions and named rules in `DESIGN.md`,
  the project's terms, settled decisions, and follow-ups for a problem a session
  leaves in place.
- **[implement](./skills/workflow/implement/SKILL.md)**: Implement one approved
  spec folder per run, one outcome at a time. It stops before changing source
  when the spec is stale, compares the running screen with the approved
  prototype, completes one automated review, and brings a pull request to ready
  through `pr` and `babysit-pr` without merging.
- **[prove-it-works](./skills/workflow/prove-it-works/SKILL.md)**: Prove a
  behavior change by using the running app before calling it done. Runs the
  app the way its own `verify` file says, watches every criterion hold, runs
  the repository's checks that cover the change, tries to break what sits next
  to it, and reports what it saw and what it could not check. An app that does
  not start is never reported as proven. Finds problems and leaves the fix to
  whoever made the change.
- **[self-ship](./skills/workflow/self-ship/SKILL.md)**: Carry one spec folder
  through `implement`, its pull request, CI and review bots, `merge`, and
  cleanup with no person present. Runs only when you invoke it by name
  (`/self-ship docs/specs/checkout/` or `$self-ship docs/specs/checkout/`);
  the invocation is its authority to merge. It asks everything a person must
  answer at the start: what is stale in the spec, setup items left for you, and
  the tracker claim. Later it asks only through the question tool, and with no
  answer it leaves the pull request open and unmerged. One folder per run, and
  no release or deployment.
- **[tdd](./skills/workflow/tdd/SKILL.md)**: Write each new behavior's test
  before the behavior and see it fail on an assertion, with several tests
  allowed before one implementation. Acceptance criteria set the floor of what
  gets tested, bug fixes start from a reproduction, and failing tests are never
  weakened to reach green. Includes rules for stable seams and behavioral tests.
  Adapted from
  [mattpocock/skills](https://github.com/mattpocock/skills) (MIT).
- **[llm-evals](./skills/workflow/llm-evals/SKILL.md)**: Judge an app feature
  that calls a model, a skill, or a prompt whose output varies run to run. For a
  first version, run about ten realistic inputs, let the user read the real
  answers, and turn what they call bad into the criteria. To improve a behavior
  that already runs, measure it, then change one thing per round until unseen
  cases reach the target. Keep the cases that passed to rerun when a prompt or
  model changes. The access path and expected cost come before any run, and
  cases and criteria are never lowered to pass. The eval discipline follows
  claude-api's `build-eval` and `hillclimb` guides
  ([anthropics/skills](https://github.com/anthropics/skills), Apache-2.0).
  Asked which regression cells still earn their run, it audits the recorded
  history with a bundled script and demotes only what you approve.

### Checking an app

`prove-it-works` holds what every app shares: when a change counts as proven.
What differs per app sits in that app's own `.claude/skills/verify/SKILL.md`,
committed with its code. In a repository with one app, the app's folder is the
root:

```text
one app                             monorepo
.claude/skills/                     .claude/skills/
  prove-it-works/                     prove-it-works/
  verify/                           apps/web/.claude/skills/verify/
                                    apps/api/.claude/skills/verify/
```

A `verify` file is a few lines about how to run the app, where to look, and
what never to touch:

```markdown
Run: `bun run dev:seed`, then open http://localhost:3000
Sign in: /dev-login?user=test
Look at: the screen at phone and desktop width
E2E: `bun run e2e`
Never: use the `.env.production` database
```

Nothing has to be set up first. When an app has no `verify`, the first
`prove-it-works` run works out how to run it and leaves the file with what
worked; `setup-project` ends with that run for a new project.

In a repository where agents merge their own pull requests, add this to
`SECURITY.md`, so an agent cannot pass by editing its own exam:

> A person merges a pull request that edits or deletes existing lines in the
> end-to-end tests, or in the helpers, seed data, run configuration, or CI
> steps they use. A pull request that only adds lines is not covered, except
> that an addition that skips or loosens an existing test counts as an edit.

## Git delivery

Five skills cover the repository handoff from a local change to a merged base
branch, and a sixth clears the branches and worktrees that pile up afterward.
Invoke them directly with `/commit`, `/pull`, `/pr`, `/babysit-pr`, `/merge`, or
`/clean-branches` in Claude Code and `$commit`, `$pull`, `$pr`, `$babysit-pr`,
`$merge`, or `$clean-branches` in Codex.

When Codex exposes the managed plugin namespace, or a user-level skill with the
same short name is also installed, use `$toycrane-skills:commit`,
`$toycrane-skills:pull`, `$toycrane-skills:pr`, `$toycrane-skills:babysit-pr`,
`$toycrane-skills:merge`, or `$toycrane-skills:clean-branches` to select this
bundle unambiguously.

```mermaid
flowchart LR
    C["commit<br/>record in-scope changes,<br/>push when asked"] --> PR["pr<br/>open ready-for-review PR"]
    PR --> B["babysit-pr<br/>answer CI and review bots"]
    B --> M["merge<br/>verify merge and clean up"]
    L["pull<br/>rebase onto remote base"] -. "synchronize when needed" .-> C
```

Each skill owns its whole advertised outcome. A skill that invokes another one
by name requires it: `merge` requires `pull`, `pr`, `babysit-pr`,
`prove-it-works`, and `clean-branches`, and stops before any work with the install
command when one is missing. `pr` may perform the necessary
commit, synchronization, and publication, but stops before merge. `merge`
continues through verified remote merge and hands the merged branch to
`clean-branches`, which releases its worktree's resources through the
project's declared cleanup commands and removes it.

- **[commit](./skills/git/commit/SKILL.md)**: Record only the current request's
  changes as logical commits in the repository's own message format while
  preserving unrelated work. Asked to push, it publishes the existing commits on
  a named branch, leaves uncommitted changes local, reconciles with what others
  pushed, and replaces rewritten history only under a lease.
- **[pull](./skills/git/pull/SKILL.md)**: Rebase the current checkout onto the fetched
  requested base, or remote default, without treating a dirty tree as permission
  to modify local work.
- **[pr](./skills/git/pr/SKILL.md)**: Turn the current change into a ready-for-review
  GitHub pull request with a proportionate behavior explanation, verification
  evidence, and attached before-and-after screen comparisons when applicable;
  return its URL without merging it. With an issue tracker configured, first
  create the issue for each carried spec folder that has no `Issue:` line and
  commit that line.
- **[babysit-pr](./skills/git/babysit-pr/SKILL.md)**: Watch one open pull
  request through CI and review bots until it is ready to merge or needs a
  person. Fix bot findings confirmed against the source, decline the rest with
  evidence, answer and resolve each thread with an agent-authored note, rerun
  infrastructure flakes, and wake only on checks, reviews, comments, pushes,
  and conflicts. Never merges.
- **[merge](./skills/git/merge/SKILL.md)**: Carry a change through verified pull
  request merge, synchronizing through `pull`, creating or updating the PR
  through `pr`, and bringing it to ready through `babysit-pr`, choose squash or rebase by commit meaning, then hand the
  merged branch to `clean-branches` for cleanup. Delete the spec folder the
  pull request finishes as part of that pull request, leaving a link to its
  last version in the PR body. A folder whose spec asks for a post-release
  check stays, and with a tracker configured one check issue opens for it, due
  after the spec's period.
- **[clean-branches](./skills/git/clean-branches/SKILL.md)**: Sweep a
  repository's finished local work in one pass. Remove worktrees and local
  branches whose pull request merged or closed, detached worktrees the base
  already contains, and left-over folders that lost their Git registration;
  report open, uncommitted, session-attached, and Codex-managed ones with the
  reason they stayed. Also cleans the one branch `merge` hands over.

A project that gives each worktree its own servers, devices, or databases
declares how to release them in `AGENTS.md` or `CLAUDE.md`. `clean-branches`
runs the commands in order inside a worktree before removing it. Without the
section it stops no process, and it leaves a worktree that another session or
terminal still uses.

````md
## Worktree cleanup

Release this worktree's development resources. Agents run these from the worktree root.

```sh
bun run dev:remove
bun run db:remove
```
````

## Supporting workflows

Twelve additional skills can run independently. They handle setting up a
project from an empty folder, stack setup, first installation of the Toycrane skills that fit a project, issue
tracker coordination for parallel spec work, cross-client skill and agent
synchronization, verified follow-up resolution, visual explanation, periodic
context maintenance, periodic review of session logs, scheduled jobs, and getting
an issued key into `.env` without the value reaching the model.
`prove-it-works` also uses an installed skill that specializes in the changed
surface.

- **[setup-project](./skills/workflow/setup-project/SKILL.md)**: Start a project
  from an empty folder. Settles the stack with the user (or recommends one from
  current official sources), generates it through the vendor's official path,
  adds styling where there is a screen, keeping the look the tool generates as
  one nobody has chosen unless you name one, and finishes only when every app has
  static checks, tests, and a run with test data that each work with one
  command, and `prove-it-works` has used the app and left its first `verify`
  file. Installs
  official agent context through `add-stack-context` and the fitting Toycrane
  skills through `add-project-skills`. Holds no stack list, so it keeps up as
  stacks change.
- **[add-stack-context](./skills/workflow/add-stack-context/SKILL.md)**: Audit the
  technologies that define a project's stack, discover vendor-controlled skills,
  keep changing official guidance live, and surface community skills for
  approval. Runs during agent setup, after stack changes, or on entering an
  unaudited project.
- **[add-project-skills](./skills/workflow/add-project-skills/SKILL.md)**: Install
  the published Toycrane skills a project lacks and has the context for, with
  their companion agents. Leaves out `triage-issues` without a recorded issue
  tracker, `run-schedule` without a job file, and `add-env-key`, which you
  install by name when you need it, but always installs a skill another installed
  skill requires. Keeps the [shared section](#shared-section) in the project's agent
  instructions current, and installs the
  [secret-env](./mods/secret-env/README.md) mod where the `claude` CLI is
  available. It is the one place that chooses; `update-project-skills` hands
  new installation to it.
- **[setup-issue-tracker](./skills/workflow/setup-issue-tracker/SKILL.md)**: Record
  once per repository which issue tracker coordinates spec folders and, when
  requested, general-issue triage. Each spec folder names its one issue with an
  `Issue:` line: the PR that first carries the folder creates the issue, and a
  spec that starts from an existing issue records that one. Every lookup uses
  the recorded ID. `implement` claims the issue, and context maintenance repairs
  drift. The convention also records due dates, how `merge` opens a
  post-release check issue, and an optional notification method. Without the
  convention every skill behaves as before.
- **[triage-issues](./skills/workflow/triage-issues/SKILL.md)**: On a schedule or
  by hand, handle one named issue or up to three issues no earlier run
  triaged, including Backlog, each once when it comes due: on arrival, or on
  its due date. Run due post-release checks and leave their measured values
  for a person's decision, with a proposed `PRODUCT.md` revision when a result
  contradicts or answers one of its sentences. Return one report of what needs a person, with an
  optional summary of what is waiting, and copy it through the project's
  notification method when one is configured.
  Investigate and raise one verified implementation or spec PR when ready, or
  ask for only the missing information or product decision with evidence.
  Preserve the original issue throughout and prevent competing runs from
  handling it together through an atomic remote claim.
- **[update-project-skills](./skills/workflow/update-project-skills/SKILL.md)**:
  Update every skill installed in the project to its latest published version
  with `skills.sh`, reconcile the Toycrane set, and install, refresh, or retire
  its project-local companion agents for both Claude Code and Codex without
  taking ownership of unrelated artifacts.
- **[resolve-follow-ups](./skills/workflow/resolve-follow-ups/SKILL.md)**: Work
  through the evidence-backed `docs/follow-ups/` items, by hand or on a
  schedule, without spending a person's attention: reproduce each symptom under
  its recorded conditions before editing, remove the cause rather than document
  the workaround, and publish each verified fix as its own worktree-isolated
  pull request. It merges only where the repository's instructions let an agent
  merge, asks only what a person alone can answer, and leaves what it learned
  in the item so the next run does not repeat it.
- **[explain-visually](./skills/workflow/explain-visually/SKILL.md)**: Render explanations
  with the best available tool. Use one sentence instead when one sentence fully
  answers the question.
- **[maintain-project-context](./skills/workflow/maintain-project-context/SKILL.md)**:
  Periodically reconcile `PRODUCT.md`, the glossary, decision contracts, shipped
  specs, agent instructions, and any configured spec issues after work
  accumulates. Apply only meaning that is already settled, refresh each spec
  issue found by its `Issue:` line from the remote default branch, and leave
  ambiguous conflicts for
  explicit clarification.
- **[review-sessions](./skills/workflow/review-sessions/SKILL.md)**: Find what
  you keep asking for, calling, or entering again across this machine's Claude
  Code and Codex sessions, and what keeps stopping the agent. The result is a
  list of at most five of your repeats and three obstacles, in the conversation,
  that ends with "What should we do with these?". It proposes no fix for your
  repeats, gives the cause and a fix for each obstacle, and changes nothing
  before you answer. Answers stay in `~/.review-sessions/`, and an item you
  leave alone never comes back. Sessions that keep their logs outside
  `~/.claude/projects`, such as those of a self-hosted runner, are read when
  `~/.review-sessions/logs.txt` names the folder, one per line, with `*`
  allowed. On request it counts a phrase or an error again on either side of a
  fix. Start it every week with a scheduled task in the Claude app, or call it
  yourself.
- **[run-schedule](./skills/workflow/run-schedule/SKILL.md)**: Run one scheduled
  job from its job file, `docs/schedules/<name>.md`, and report it to Slack once
  every time, in one format whose title says whether you have something to do.
  The skill holds only the broad rules; the repository's job file holds the work
  and its detailed rules, the scheduler holds the time, and
  `SCHEDULE_SLACK_WEBHOOK_URL` decides where the notification goes. A job that
  runs as plain code can call the bundled script by itself. It does not register
  schedules. `add-project-skills` installs it where a job file exists; for the
  first one, install it with
  `npx skills@latest add toy-crane/skills --skill run-schedule`.
- **[add-env-key](./skills/workflow/add-env-key/SKILL.md)**: Get a key the
  user must issue, such as an API key or token, into the project's `.env` file.
  It opens the vendor's issuance page, then collects the value through the
  [secret-env](./mods/secret-env/README.md) mod's pane when the session has
  it, or opens the file in the user's editor with an empty `NAME=` line ready.
  A bundled script adds that line and answers only `set` or `empty` when
  checking it, so the value never reaches chat or the model's context. In
  Claude Code the mod takes the key without this skill, so
  `add-project-skills` leaves it out of a new install. For Codex or a session
  without the mod, install it with
  `npx skills@latest add toy-crane/skills --skill add-env-key`.

## Output styles

- **[natural-korean](./output-styles/natural-korean.md)**: A Claude Code
  response style for natural, spoken-register Korean instead of
  translated-sounding Korean. Ships with the Claude Code plugin only —
  skills.sh copies skill folders, not output styles. Select it with
  `/output-style` after installing the plugin.
- **[at-a-glance](./output-styles/at-a-glance.md)**: A Claude Code response
  style that shapes every explanation, asked for or not, by the kind of
  content: a fact stays a sentence, a structure becomes a diagram, a process
  becomes a stepper the user paces, and a mechanism asks for a prediction
  before showing the result. Processes, mechanisms, and large structures are
  rendered through `explain-visually`. Works in any language; Claude Code
  applies one output style at a time, so it replaces `natural-korean` while
  selected. Ships with the Claude Code plugin only.

## Mods

Mods change Claude Code itself through a hooks module. Each one installs on
its own, separate from the skills plugin, and ships through the plugin channel
only.

- **[secret-env](./mods/secret-env/README.md)**: Type an API key or token into
  a pane beside the chat. The value goes straight to a `.env` file, or to
  `.dev.vars` for Cloudflare Workers, and every tool result Claude reads shows
  `[hidden]` in its place. `add-project-skills` installs it by default, for the
  current checkout only; without that skill, install it with
  `/plugin install secret-env@toycrane`.

## Acknowledgements

The skill-writing philosophy behind this project is deeply inspired by
[Matt Pocock](https://github.com/mattpocock)'s work—especially his approach to
making stochastic systems more predictable through clear, compact, and
checkable instructions. Thank you to Matt for articulating and openly sharing
these ideas through [mattpocock/skills](https://github.com/mattpocock/skills).

## License

MIT. See [LICENSE](./LICENSE).
