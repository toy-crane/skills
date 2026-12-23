---
name: add-project-skills
description: Install the Toycrane skills from toy-crane/skills that fit the current project, together with their companion custom agents, the shared section in the project's agent instructions, and the `secret-env` Claude Code mod. Use when a project has no Toycrane skills yet, when starting a new project, when the user asks to add or set up the Toycrane skills, or when another skill hands over new installation. Adds missing skills only; installed, third-party, and project-local skills stay untouched.
---

# Add Project Skills

Install the published Toycrane skills the target project lacks and has the
context for, so each installed skill finds the skills it requires. This skill
is the one place that decides which Toycrane skills a project installs; other
skills hand new installation here instead of choosing themselves.

## Choose the skills

1. Resolve the target project root from the requested path or the current
   directory, and read its agent instructions and Git status before changing
   it.
2. Fetch the current published set into a fresh temporary directory outside
   the project:

   ```bash
   git clone --depth 1 https://github.com/toy-crane/skills <temp-dir>
   ```

3. Run the selector that ships in this skill's folder:

   ```bash
   python3 <this-skill-dir>/scripts/select_skills.py \
     --project <project-root> --source <temp-dir>
   ```

   It prints `install`, `present`, `collisions`, and `excluded`. Every
   published skill is selected except those whose context the project lacks:
   the `expo` group when no `package.json` depends on `expo` or
   `react-native`, `triage-issues` when neither `AGENTS.md` nor `CLAUDE.md`
   carries an `## Issue tracker` section, and `audit-evals` when the project
   holds no eval regression suite (`regression/log.md`). A new install also
   leaves out `add-env-key`, because the `secret-env` mod below asks for keys
   in Claude Code; its reason carries the command that installs it by name for
   Codex or a session without the mod. A project that already has it from
   `toy-crane/skills` keeps it, listed under `present`. A skill that another
   selected skill requires is always selected. Take the lists as they come;
   they are the selection.
4. A name under `collisions` exists in the project without a `toy-crane/skills`
   lock entry. Show its path and ask before adopting it; add only the approved
   names to the install list.

## Install

Run the current CLI as `<runner> skills@latest`, taking `<runner>` from the
project's package manager: `bunx` for bun, `pnpm dlx` for pnpm, `npx -y`
otherwise. Install the whole list in one project-scoped call, skipping it when
the list is empty:

```bash
<runner> skills@latest add toy-crane/skills \
  --skill <name> [<name> ...] \
  --agent codex claude-code \
  -y
```

Then materialize the custom agents the installed skills carry, into
`.claude/agents/` and `.codex/agents/`, with the synchronizer from the
temporary Toycrane checkout, so a project-local `update-project-skills` the
user kept never stands in for it:

```bash
python3 <temp-dir>/skills/workflow/update-project-skills/scripts/sync_companion_agents.py \
  --project <project-root>
```

When it reports an unowned collision, show every colliding path and ask; rerun
with `--adopt <approved-agent-name>` only for approved names.

## Write the shared section

A few rules must hold in sessions that invoke no skill, so they live in one
marked section of the project's agent instructions. Write it on every run,
including one that installed no skill, with the script from the temporary
checkout so its text is the current one:

```bash
python3 <temp-dir>/skills/workflow/add-project-skills/scripts/sync_shared_section.py \
  --project <project-root>
```

It writes `AGENTS.md`, and also a `CLAUDE.md` that does not load `AGENTS.md`,
replaces only the text between its markers, and prints `created`, `updated`,
`unchanged`, or `removed` for each file. It removes the section from a
`CLAUDE.md` that has come to load `AGENTS.md`. When it reports a problem instead, it wrote nothing:
show the file and the problem, leave the file as it is, and continue with the
rest of this run.

## Install the secret-env mod

When the `claude` CLI is on `PATH`, install the `secret-env` mod without
asking, whether or not `add-env-key` is installed: it is part of the default
install, because its `request_secret` tool takes a key in a pane beside the
chat and keeps the value out of the conversation. Leave it as it is when
`claude plugin list --json` already shows `secret-env@toycrane` for this
project: an entry with `user` scope, or `project` or `local` scope whose
`projectPath` is the project root. Otherwise:

```bash
claude plugin marketplace update toycrane \
  || claude plugin marketplace add toy-crane/skills
claude plugin install secret-env@toycrane --scope local
```

`local` scope keeps the mod to this checkout and out of commits. Without the
`claude` CLI, skip this step and say so in the report; the mod runs only in
Claude Code. It takes effect in a new Claude Code session.

## Verify and report

- Rerun `<runner> skills@latest list --json` and confirm each installed name
  is in `.agents/skills/`, has a `.claude/skills/<name>` link, and appears in
  `skills-lock.json` with source `toy-crane/skills`.
- Run the same synchronizer from the temporary checkout again with `--check`.
- Confirm no skill outside the install list changed in the Git diff.
- Remove the temporary clone.

Report the installed skills, the ones already present, each excluded skill
with its reason (the project's runner in place of `<runner>`), each collision
with the user's decision, the companion agents written, what happened to the
shared section in each file, and the mod result. Then follow the project's
commit policy. If the current session does not list a newly installed skill,
say that a new session picks it up.
