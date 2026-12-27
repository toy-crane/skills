# What this is

toy-crane's agent skills, distributed two ways: copy-in via **skills.sh**
(`npx skills add toy-crane/skills`) and as a native **Claude Code plugin**
(`toycrane-skills@toycrane`). The repo is its own single-plugin marketplace.

## The published set is `skills/`

`skills/<group>/<name>/SKILL.md` is what ships. Use the settled `git` or `workflow`
group from [skill-layout](docs/decisions/skill-layout.md). Each
published skill must also appear in
`.claude-plugin/plugin.json`'s `skills` array: the plugin ships exactly that
array, while skills.sh discovers everything under `skills/`. Adding a skill =
create `skills/<group>/<name>/`, add its complete path to `plugin.json`,
symlink it into both `.agents/skills/` and `.claude/skills/`, then link it from
the README. A skill's evals live in `skill-evals/<name>/`, outside its folder,
so they never ship. That folder is the skill's eval root for `llm-evals`: its
graduated regression suites sit in `skill-evals/<name>/regression/`, with
`regression/log.md`, whose line for a suite gives its command: the folder's own
runner, such as `skill-evals/define-product/run.mjs`, or the shared one. A skill without its own runner uses the
shared `skill-evals/run.mjs --skill <name>`. Runners and graders start Claude
only through `skill-evals/trial.mjs` and `skill-evals/judge.mjs`, which
`node --test skill-evals/test-isolation.mjs` checks without calling a model. Run
`claude plugin validate . --strict` after touching either `.claude-plugin/`
manifest.

## Published skills are invokable in-repo

Neither Codex nor Claude Code reads a bare `skills/` directory, so each
published skill is symlinked as
`.agents/skills/<name> -> ../../skills/<group>/<name>` for Codex and
`.claude/skills/<name> -> ../../skills/<group>/<name>` for Claude Code.
The symlinks are committed so they reach every clone and worktree; edits under
`skills/` apply in place with no copy to drift. skills.sh scans both agent
directories too but dedupes by skill name, so the extra paths add nothing to
`npx skills add`. Keep both sets of symlinks in step when adding, removing, or
renaming a skill.

## Output styles ship with the plugin only

`output-styles/<name>.md` is a Claude Code output style. The plugin discovers
it by directory convention at the plugin root, the same level as `skills/`, so
adding one needs no `plugin.json` entry. skills.sh only scans for `SKILL.md`
files, so an output style never reaches a copy-in install — plugin users get
it, skills.sh users do not. Symlink each one into
`.claude/output-styles/<name>.md -> ../../output-styles/<name>.md`, the same
pattern used for skills, so it is selectable while working in this repo.

## Not everything here ships

`writing-great-skills` (vendored from [mattpocock/skills](https://github.com/mattpocock/skills),
MIT) lives under `.agents/skills/` with a `.claude/skills/` symlink so it is
invokable while working in this repo, but ships through neither channel. The
plugin never carries it: it is deliberately kept out of `plugin.json`, so don't
add it there. skills.sh would otherwise find it — `.agents/skills/` and
`.claude/skills/` are both directories its CLI scans — so its `SKILL.md` carries
`metadata: { internal: true }`, which hides it from `npx skills add` unless
`INSTALL_INTERNAL_SKILLS=1` is set. Keep that frontmatter when updating the
vendored skill.

## Skills never assume another skill's text, and require the ones they invoke

Skills load one at a time, so a published skill must never assume knowledge of
another skill's text ("follow X's discipline"); restate what it needs inline.
A skill that invokes another skill of this set by name requires it: it states
what it hands over and gets back, carries no inline path for the case where
that skill is missing, and before doing any work checks that each required
skill is installed, stopping with the install command
(`npx skills@latest add toy-crane/skills --skill <name>`) when one is not.
Plugin installs carry the whole set, and `add-project-skills`, which
`setup-project` and `update-project-skills` go through, always installs the
skills an installed skill requires. So the stop is reached only by a skills.sh
install that picked skills by hand, and once by a project installed before
`add-project-skills` existed, whose first update asks for it. Skills outside this
set, such as `find-skills`, stay optional. See
[skill-design](docs/decisions/skill-design.md).

## Project decisions

Settled decisions that future work should reuse live in
`docs/decisions/<subject>.md`. Before changing anything one of those subjects
covers, read [docs/decisions/README.md](docs/decisions/README.md) and open only
the subjects its routing lines send you to. Do not duplicate or enumerate their
content here.

## Versioning is manual

Bump `.claude-plugin/plugin.json`'s `version` when installed plugin users should
see an update. No changeset or CI automation.

## Merging into `main`

Claude merges its own pull requests and does not ask about each one, also after
a skill that leaves the merge to the user. All of these hold first:

1. Both checks below pass, and `babysit-pr` has handled every review comment.
2. A changed script has unit tests that pass. A changed instruction of a skill
   has the eval `llm-evals` asks for, and the skill's regression suite has not
   dropped.
3. A changed script or skill has had one automated review, from a review bot or
   `code-review`, and no important finding is left.
4. Nothing in it is a change [SECURITY.md](SECURITY.md) leaves to the owner. If
   something is, leave the pull request open and say which row and why.

Merge with `merge`, then tell the owner in one line what was merged.

`.github/workflows/` holds two pull request checks.
`skill-evals` runs every `node --test` check under `skill-evals/`; none calls a
model, and scored eval runs stay out of CI.
`plugin-manifest` runs the same `claude plugin validate . --strict` this file
already asks for, then the same check on each `mods/<name>/`, and reports a
broken manifest.

## Going live

Both channels read the `main` branch on GitHub, so changes are installable
only after they land there.
