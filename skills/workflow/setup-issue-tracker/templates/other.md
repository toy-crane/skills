# Other tracker convention template

## Agent instructions

```markdown
## Issue tracker

- The tracker is where an agent asks a person: decisions, missing facts, and post-release checks that came due. It is in <tracker and project or team>.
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

Tracker: <name>, through <tool the session verified>. Issue ID form:
`<tracker>:<id>`, written as `Issue: <tracker>:<id>` in PR bodies and in the
`spec.md` of a spec that started from an issue. Address every issue by that ID;
never find one by title search.

<One paragraph in the user's words describing how issues are fetched, created,
moved between states, and closed, covering each of the three operations below.>

- Find: <command; fetches the issue by ID and returns open state, state, and
  assignee>
- Create: <command; title and body, in an open state that is neither a review
  nor an active state; returns the new ID>
- Close: <command, or the pull request body reference that closes it on merge>

Waiting signals: <the states or labels for `needs-decision`, an issue that waits
for a person's decision, and `needs-info`, one that waits for a fact only they
know. An issue that already asks its question is created with one.>

If general-issue triage is configured, also specify its open scope including
Backlog; `needs-triage` state/label mapping;
the not-yet-judged query, which returns open general issues with no
`<!-- triage-issues:triage:start -->` and none of those results, leaving out issues whose due date is still ahead, with due issues
first, earliest due date first, then the rest oldest first; active work and linked PR lookup; comment and evidence
publishing; duplicate disposition; the stale-review query, which returns open
issues carrying the review signal with no open linked PR; the return to a
non-active state when a spec PR closes unmerged; and a bounded AI-section body update that
preserves the latest human report and verifies the result. Record whether the
tracker supports conditional updates; if not, report the remaining human-edit
race.

Due date: <how an issue's due date is set and read as a calendar date: the
tracker's native field, or a `Due: <YYYY-MM-DD>` body line when it has none.
The not-yet-judged query returns it with each issue.>
Record the time zone that turns a merge timestamp into a due date; UTC
when none is named.

Check issue: created by `merge` after an implementation PR whose spec folder
has a `## Post-release check` section other than `None.`.
- Title: <form, such as `Post-release check: <spec title>`>.
- State: <an open state the not-yet-judged query returns, never an active or
  review state; the label that narrows the lookup, when the tracker has labels>.
- Assignee: <none, or who owns release results>.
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

- Find an existing one: <command; returns issues in every state whose check
  section carries the folder's exact `Spec-Folder:` line>.
- Create: <command; title, state, due date, body; returns the new ID>.

Notifications: None.
Replace `None` with the method that copies each triage report to people, such
as a chat channel and the verified tool that posts to it, only when the user
asks for one. The tracker stays the record; a failed send is reported and
never fails a run.
