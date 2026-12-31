# Github tracker convention template

## Agent instructions

```markdown
## Issue tracker

- The tracker is where an agent asks a person: decisions, missing facts, and post-release checks that came due. It is in GitHub Issues in `<owner>/<repo>`.
- Open no issue for a spec folder or for work that needs no answer.
- Resume an issue already in progress only when the user explicitly requests it.
- Link an existing issue with an `Issue: <tracker>:<id>` line, and find it by that ID, never by title. A spec PR keeps it open; close it when implementation merges.

For issue work, read [the tracker convention](docs/issue-tracker.md).
```

## Detailed convention: `docs/issue-tracker.md`

Adapt the guidance below to the repository and the currently available tool.
Keep repository-specific choices; consult current tool help for argument details.
Record how active work is recognized. An issue already in progress
requires an explicit user request to resume, even with the same assignee.

Tracker: GitHub Issues through the `gh` CLI, on the repository `git remote`
points at. Issue ID form: `github:#<number>`, written as `Issue: github:#<n>`
in PR bodies and in the `spec.md` of a spec that started from an issue. Address
every issue by that number; never find one by title search.

- Find: `gh issue view <n> --json number,title,state,assignees,labels,body`.
- Create: `gh issue create --title "<title>" --body-file -`; read the new
  number from the returned URL.
- Close: `Closes #<n>` in the implementation pull request body closes it on
  merge into the default branch; `gh issue close <n>` when it is still open
  after the merge.

Record the label names chosen for the review and active signals, and verify
they exist in the repository before use.

Waiting signals: the labels `needs-decision`, for an issue that waits for a
person's decision, and `needs-info`, for one that waits for a fact only they
know. Verify or create them. Create an issue that already asks its question with
its label.

When general-issue triage is enabled, extend this convention with the selected
open-issue scope (including Backlog), `needs-triage` label mapping, linked PR lookup, evidence attachments, and
duplicate disposition. Verify the labels in the repository before use. Record
the not-yet-judged query: `gh issue list --state open --limit 1000 --json
number,createdAt,labels,body`, which excludes PRs; raise `--limit` above the
open-issue count, since the default of 30 drops older issues. Keep issues whose
body has no `<!-- triage-issues:triage:start -->`,
which carry none of `needs-info`, `needs-decision`, the review label, or the
active label, and whose `Due:` line, when present, is today or earlier; order
issues with a due date first, earliest first, then the rest oldest first; filter the returned bodies locally rather than through search. Record
the stale-review query: `gh issue list --state open --label <review label>
--limit 1000 --json number,body`, then keep issues with no open linked PR, read
through the timeline's cross-referenced PRs and PR bodies carrying their
`Issue:` line. Record how an issue whose spec PR closed unmerged loses its
stale review label while keeping its sections. Record an operation that re-reads the latest body
and updates only bounded AI-managed sections while preserving human content.
GitHub REST conditional `PATCH` is not generally supported: verify the body
after writing, recover an observed concurrent edit when possible, and report
the remaining race instead of claiming atomic preservation.

Due date: GitHub Issues has no due-date field, so a due date is a
`Due: <YYYY-MM-DD>` line in the issue body; a check issue carries it inside
its check section. Read it from the bodies the not-yet-judged query returns.
Record the time zone that turns a merge timestamp into a due date; UTC
when none is named.

Check issue: created by `merge` after an implementation PR whose spec folder
has a `## Post-release check` section other than `None.`.
- Title: `Post-release check: <spec title>`.
- State: open, with the `post-release-check` label and none of `needs-info`,
  `needs-decision`, the review label, or the active label, so the
  not-yet-judged query returns it once its due date arrives. Verify the label
  exists before use.
- Assignee: none, unless the repository names who owns release results.
- Body, as the whole issue body:

```markdown
<!-- triage-issues:check:start -->
## Post-release check

Spec-Folder: docs/specs/<slug>/
Merged: <merged PR URL> at <merge timestamp>
Merge-Commit: <merge commit SHA on the base>
Due: <YYYY-MM-DD>

<the spec's `## Post-release check` content, copied as written>
<!-- triage-issues:check:end -->
```

- Find an existing one: `gh issue list --state all --label post-release-check
  --limit 1000 --json number,state,body`, keeping the issue whose check
  section carries the folder's exact `Spec-Folder:` line.
- Create: `gh issue create --title "<title>" --label post-release-check
  --body-file -`; read the new number from the returned URL.

Notifications: None.
Replace `None` with the method that copies each triage report to people, such
as a chat channel and the verified tool that posts to it, only when the user
asks for one. The tracker stays the record; a failed send is reported and
never fails a run.
