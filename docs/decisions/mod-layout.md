# Mod layout

## Decisions

- Keep each mod, a Claude Code plugin whose behavior comes from a hooks
  module, in `mods/<name>/` with its own `.claude-plugin/plugin.json`.
- List each mod as its own entry in `.claude-plugin/marketplace.json`, beside
  `toycrane-skills`, so it installs separately as `<name>@toycrane`.
- Never add a hooks module to the root `toycrane-skills` plugin.
- `secret-env` is the one mod installed by default. `add-project-skills`
  installs it without asking, at `local` scope, wherever the `claude` CLI is
  available, whether or not the project has `add-env-key`. Every other mod is
  installed only after the user picks it.

## Boundaries

- A mod ships through the plugin channel only. skills.sh scans for `SKILL.md`
  and never carries one.
- A mod's own `plugin.json` carries `author` and `license`, which
  `claude plugin validate --strict` requires of every marketplace entry.
- `update-project-skills` updates mods already installed for a project, but
  installs any other mod only after the user picks it, at `local` scope. It
  reaches the `secret-env` default through `add-project-skills`.
- Mods are not symlinked into `.agents/skills/` or `.claude/skills/`; while
  developing one, load it with `--plugin-dir mods/<name>`.

## Why

A hooks module intercepts tool calls, prompts, or the interface for everyone
who installs the plugin that carries it. Bundling one into `toycrane-skills`
would impose it on people who only want the skills. A separate marketplace
entry lets each mod be installed or left out on its own while the repository
stays the single marketplace.

The user made `secret-env` the one default because in Claude Code its
`request_secret` tool does what `add-env-key` does: it takes a key the user
must supply and writes it to the project's env file without the model seeing
the value. A new project therefore gets the mod and not the skill
([skill-design](skill-design.md)), and tying the mod to the skill would leave
that project with neither.

## Reconsider when

- Mods accumulate enough shared code or release cadence to justify their own
  repository.
- Claude Code lets one plugin ship an optional hooks module that installers
  turn on separately.

## Still-rejected alternatives

- A hooks module inside `toycrane-skills` — installs interception code for
  every skill user; revisit only if hooks modules become opt-in per plugin.
- A separate repository per mod — splits the marketplace users add; revisit
  when a mod needs its own release process.

## Evidence worth preserving

- A scratch copy of this repository with a second marketplace entry whose
  `source` is `./mods/<name>` passed `claude plugin validate . --strict` and
  the same check on the mod folder, once the mod's `plugin.json` named
  `author` and `license`.
