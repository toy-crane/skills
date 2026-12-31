---
name: setup-issue-tracker
description: Record once per repository which issue tracker carries the decisions an agent needs from a person, with due dates, post-release checks, and, when requested, scheduled triage of the issues people write. Run by hand before issue triage; rerun to change it.
disable-model-invocation: true
---

# Set up the issue tracker

Give this repository one issue tracker convention that the other skills read
through a short route in its agent instructions. The tracker is where an agent
asks a person: what needs their decision, what they alone know, and a
post-release check that has come due. People report there too. Work an agent can
carry on without an answer opens no issue: a spec folder under
`docs/specs/<slug>/` is its own record, and its pull request shows its progress.
Repositories without this section keep every skill's current behavior and get no
issue.

## Explore, then recommend

Read what is already there before asking anything: the Git remotes, whether
`AGENTS.md` and `CLAUDE.md` exist and whether either already carries an issue
tracker section, and which tracker tools this session can actually use (a
GitHub CLI login, a Linear MCP server or CLI, or nothing). Lead with a
recommendation the user can accept in a word: the remote's host when the
repository lives on GitHub, an existing section's tracker when one exists, and
otherwise the tool the session can reach. Confirm one item at a time.

Settle these items:

- **Tracker**: GitHub Issues, Linear, or another tracker the user describes in
  one paragraph.
- **Issue ID form**: the `<tracker>:<id>` value an `Issue:` line carries, such
  as `linear:FLY-145` or `github:#12`. A PR that works on an existing issue
  carries the line in its body, and a spec that started from one carries it in
  `spec.md`. Every lookup uses that ID, never a title search.
- **Tool**: the command or server the skills use, verified to exist in this
  session rather than assumed.
- **Repository conventions**: how work in progress is recognized, when a user
  must explicitly request resumption, and how a PR links and closes its issue.
- **Three operations**, each addressing an issue by its ID: find it (returning
  whether it is open, its assignee, and its state); create it with a title and
  a body, returning its ID; and close it. Record which states or labels are the
  review signal and which states count as active work.
- **Waiting signals**: the states or labels that say an issue waits for a
  person's decision (`needs-decision`) or for a fact only they know
  (`needs-info`), verified or created. An issue that already asks its question
  gets one when it is created.
- **General-issue triage, when requested**: record the open general-issue
  scope including Backlog; the not-yet-judged query that returns open general
  issues with no `Triage 요약` section and none of the triage results;
  and the
  tracker state or label representing `needs-triage`. Triage handles each issue once, so record no detection of
  human replies or body edits. Use native
  Triage where appropriate, and verify or create the selected label. Record
  how to find linked PRs and active work, attach evidence, leave comments, set
  waiting states, dispose of proven duplicates, and update only bounded
  AI-managed body sections while preserving human text. Record whether
  conditional body updates are supported and how the latest body is re-read
  and verified afterward. Record the stale-review query, which returns open
  issues carrying the review signal with no open linked PR, and how such an
  issue whose spec PR closed unmerged returns to a non-active state such as
  Backlog; this clears a stale review signal and does not make the issue new. Do not add a decision-maker field or
  treat an assignee or label as an atomic lock.
- **Due date**: how an issue's due date is set and read, as a calendar date.
  Use the tracker's native due-date field when it has one, and otherwise a
  `Due: <YYYY-MM-DD>` body line. The not-yet-judged query returns each issue's
  due date, so triage can leave out issues whose date is still ahead.
- **Check issue**: how a post-release check issue is created after a merge:
  its title form, initial state, assignee, the label that narrows the
  duplicate lookup when the tracker has labels, and its body. The body is a
  bounded section between `<!-- triage-issues:check:start -->` and
  `<!-- triage-issues:check:end -->` titled `## Post-release check`, holding a
  `Spec-Folder: docs/specs/<slug>/` line, the merged PR, a `Merge-Commit:`
  line with the merge commit on the base, the due date, and
  the spec's `## Post-release check` content copied as written. Record the
  lookup that finds an existing check issue for one spec folder, open or
  closed, by that line, so a retry never creates a second one. The initial
  state is one the not-yet-judged query returns, never an active or review
  state. Verify or create its label as for the triage labels.
- **Notifications**, optional: how the triage report is copied to people,
  such as a chat channel through a verified tool, or `None`. Ask once whether
  the user wants one, unless the request already answers it, and accept
  `None` without follow-up questions; the
  tracker stays the record, so every skill works without it.

Start from the matching template and adjust it to what exploration found:
[templates/github.md](templates/github.md),
[templates/linear.md](templates/linear.md), or
[templates/other.md](templates/other.md) for a tracker the user describes.

## Show the draft, then write it

Put the drafted section and the whole draft of `docs/issue-tracker.md` in your
reply and end the turn there. Write both once the user accepts them, then
report their paths.

Record the convention as an `## Issue tracker` section in the repository's
agent instructions. Edit `AGENTS.md` when it exists, `CLAUDE.md` when only that
exists, and `AGENTS.md` when both exist as separate files; when neither exists,
ask which one to create. Never create the second file beside an existing one.
When the section already exists, replace it in place and leave the surrounding
content untouched. A rerun shows the current convention and brings it to the
form this skill describes while keeping the user's choices. Leave out a rule
that makes an issue for a spec folder or keeps one in step with it, such as
updating its blockers or its spec text, and name each rule you left out.

Keep the always-loaded section focused on purpose: what the tracker is for,
require an explicit user request before resuming an issue already in progress,
and link issues through PRs and close them when implementation merges. A spec
PR never closes its issue. Add a task-time link to `docs/issue-tracker.md`;
write the repository's issue ID form, verified tool, state conventions,
closing reference, three operations, waiting signals, any triage operations, and the `Due date`, `Check issue`, and `Notifications` items there, under
exactly those names, which other skills look up. Load that file only for issue work. Preserve
repository-specific choices and non-obvious
behavior; use the current tool schema or CLI help for exact arguments instead
of copying exhaustive field lists into either document. General tool guidance
belongs in this skill's references, not in always-loaded instructions.

Create no issue here.
