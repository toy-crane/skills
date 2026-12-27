# Changes a person merges

What this repository protects, and which pull requests its owner merges. Claude
merges every other change once it meets the conditions under
[Merging into `main`](AGENTS.md#merging-into-main).

## What is protected

- The machines and repositories of everyone who installs these skills. An
  installed skill runs with that person's own permissions.
- Secrets that `add-env-key` and the `secret-env` mod handle.
- This repository is public. A name, client, or number that lands here stays in
  its history.

## What a merge does

`main` is what both channels install from, so a merge reaches people at their
next install or update. A revert reaches them only at the update after that.

## The owner merges

When a pull request holds one of these, the owner merges all of it.

| Change | Mostly found in |
|---|---|
| A published skill, output style, or mod is added, removed, or renamed | `skills/`, `output-styles/`, `mods/`, `.claude-plugin/` |
| A skill may do more without asking: merge, push over history, delete, spend money, send or publish something, or act with nobody present | `SKILL.md` files, their scripts and references |
| How a secret is read, stored, or hidden | `add-env-key`, `mods/secret-env`, the masks in `review-sessions` |
| A decision the owner has not confirmed, in the conversation or in an approved spec | `docs/decisions/` |
| A regression case or its criteria removed or made easier | `skill-evals/*/regression/` |
| CI and its permissions | `.github/workflows/` |
| These merge rules | this file, "Merging into `main`" in `AGENTS.md` |

The paths help to find a change. The left column decides, wherever the change is.

## Everything else

Claude merges it without asking. When it is unclear whether a change is in the
table, Claude asks instead of merging.
