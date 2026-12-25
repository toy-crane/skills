# Companion agent distribution

## Decisions

- A published skill may carry purpose-built custom agents under
  `companion-agents/manifest.json`. Each entry owns one stable agent name and
  supplies both native definitions: Claude Code Markdown and Codex TOML.
- Companion agents are runtime helpers of the skill that owns them, not
  independently published skills or a separate user-facing product. The
  coordinator skill remains independently usable and includes an inline
  fallback when its custom agent profile is unavailable.
- `update-project-skills` is the installation path. After `skills.sh` refreshes
  project-local skill copies, its bundled synchronizer materializes companion
  definitions into `.claude/agents/` and `.codex/agents/`.
- `.agents/toycrane-agents-lock.json` proves which agent names the synchronizer
  may later update or retire. Existing names without that ownership remain
  project-owned until the user explicitly approves adoption.
- When a project already governs both clients with
  `.agent-sync/manifest.json`, current Toycrane skills are reconciled as
  `shared_skills` and companion agents as `shared_agents` so the project's own
  coverage check continues to pass. Retired skills are passed explicitly
  because they have already disappeared from `skills-lock.json`.
- No published skill carries a companion agent now. `expo-smoke-test`, the only
  one that did, was retired on 2026-12-26 ([pipeline](pipeline.md)). The
  synchronizer stays, because it is what removes `expo-smoke-runner` from a
  project that installed it.

## Boundaries

- Companion installation is project-local. It does not create user-global
  Claude Code or Codex agent definitions.
- Only skills proven Toycrane-managed by `skills-lock.json` contribute agent
  payloads. A copied directory alone does not establish ownership.
- Native definitions remain paired source files. They may express the same
  operating contract in client-specific syntax and are validated together,
  including agreement between the manifest identity and the name declared by
  each native file.
- Collision detection follows the declared native identity across every agent
  file, not only canonical filenames. Explicit adoption of an identity also
  authorizes removal of alternate-path definitions for that identity.
- The Claude Code plugin may ship the containing skills, but plugin
  installation alone does not materialize Codex agents. Cross-client agent
  installation stays with `update-project-skills`.

## Why

Claude Code and Codex discover project agents from different directories and
file formats. `skills.sh` copies the complete skill folder but does not register
nested files as native custom agents. Keeping the payload beside its owning
skill preserves version coupling, while one deterministic synchronizer handles
the destructive parts: ownership, collision refusal, paired updates, retirement,
and optional project-manifest reconciliation.

## Reconsider when

- No project still lists a companion agent in its
  `.agents/toycrane-agents-lock.json`. The synchronizer can then go.
- `skills.sh` natively installs paired Claude Code and Codex custom-agent
  definitions with ownership and retirement semantics.
- A shared agent format becomes directly discoverable by both clients.
- Plugin distribution can install the same project-local agent bundle for both
  clients without a second ownership system.

## Still-rejected alternatives

- Claude Code plugin agents only — leaves Codex without the same worker and
  makes installation depend on one client's plugin system.
- One skill per custom agent — exposes an implementation companion as a second
  product and still does not place it in native agent discovery paths.
- Symlinking the two native definitions — the formats differ, and project-local
  copies give both clients conventional discoverable files plus explicit
  ownership.

## Evidence worth preserving

- An isolated `skills.sh` 1.5.23 probe copied nested scripts, assets, and agent
  payload directories with a skill, but did not materialize them under either
  client's native agent directory.
