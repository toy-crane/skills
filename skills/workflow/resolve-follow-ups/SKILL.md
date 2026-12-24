---
name: resolve-follow-ups
description: Clear the evidence-backed items recorded in `docs/follow-ups/*.md` without spending a person's attention, by hand or on a schedule. Each is reproduced before any edit, fixed in its own worktree and pull request, and merged only where the repository lets an agent merge. Use when the user or a scheduled run asks to work through, fix, or clear recorded follow-ups, all of them or the ones named. Do not use to invent intended behavior or merely record a newly discovered follow-up.
---

# Resolve Follow-ups

Remove recorded problems without spending a person's attention. Ask a person
only for what that person alone can give: what they want, a fact only they
know, or permission that carries responsibility. Look up and try out whatever
else you do not know. When you ask, choose the question whose one answer
settles the most items, and give your recommendation with it.

This skill requires `project-knowledge`, `babysit-pr`, and `merge`. Before
doing any work, confirm each one is installed. When one is missing, stop and
report it with its install command,
`npx skills@latest add toy-crane/skills --skill <name>`, using the project's
package manager runner where it pins one.

Every run starts with no memory of the last one and ends on its own. What the
next run needs stays in the repository: open pull requests show work in
progress, and each item's own five fields hold what was learned about it.

## Start from the remote

Fetch the remote default branch. When the fetch fails, report every item as
`blocked` and edit nothing, even when asked to work from the local checkout: a
fix built on a stale base is not the verified result the project wants.

List the open pull requests. First finish the ones earlier runs left on
`follow-up/` branches, as in [Finish each pull request](#finish-each-pull-request):
answer what their checks, reviews, or base still need, and change nothing in one
that needs nothing.
Then take the follow-ups the user names, or every `docs/follow-ups/*.md` on
the fetched branch when none is named. An open pull request that only records
what a run learned is part of the backlog: read its version of the items.

- Report a file missing any of the five fields (symptom, observed evidence,
  suspected cause, what was tried, proposed next step) as invalid without
  filling in the gap.
- Skip an item that an open pull request already fixes, and link it, whoever
  opened that pull request.
- Unless the user named the item, skip one whose last recorded attempt did not
  reproduce while the related code and conditions are still the same, and one
  that holds a question with no answer yet.

Settle these skips from the text of the items, before reproducing anything. A
proposed next step that puts a question to a person and recommends an answer is
one an earlier run already asked. With no answer after it, the item waits: leave
its file and its symptom alone, and do not ask, extend, or improve the question,
even when it looks incomplete. A next step that only tells someone to ask or
decide holds no such question, so that item is yours to work.

## Resolve each item

Give each item its own worktree on a new branch `follow-up/<slug>` cut from
the fetched default branch, so an item that stalls or waits for a person holds
up no other. Items that one fix resolves together share one worktree and pull
request. With several independent items, subagents may each carry one up to its
pull request; choosing items, asking, and merging stay with you. Work items
whose scopes overlap one after the other.

1. Reproduce the symptom through the recorded command, route, test, or
   environment before touching product source, and keep the failing output.
   Set up the conditions the item records, such as a fresh checkout, an unset
   variable, or a time zone, and leave out the workaround it tried: a command
   that passes only with the workaround still reproduces the symptom. When it
   does not reproduce, stop the item as `not-reproduced`.
2. Settle the intended result. Take it from current tests, specs, decision
   contracts, documents, or supported behavior, even when the item says to ask
   someone first. Several methods that give people the same result, difficulty,
   or doubt are yours to resolve: choose, and give the reason in the pull
   request. When the choices would give people different results and nothing
   settles which one they want, or a fact or a permission is missing, change no
   product source and stop the item as `needs-answer`. A choice that looks
   safer or more plausible is still theirs to make.
3. Make the smallest fix that makes the reproduction pass under those
   conditions without the workaround, with a regression check through a public
   seam where one exists. Take out a workaround that was committed. For an
   obstacle an earlier session got past, use the first of these that can work,
   whichever one the item proposes: remove the cause, block the mistake, say so
   in the output where the mistake happens. A change that only adds a caution in
   prose resolves the item only when the pull request gives a reason for each of
   the three why it cannot work. Run the affected tests and, for a runtime
   symptom, the runtime path; static checks alone do not close it. When the
   project has a verification skill for the changed part, run it. When attempts
   stop producing new evidence, stop the item as `blocked`.
4. Delete the follow-up file in the same commit series as the fix, push the
   branch, and open one ready-for-review pull request into the default branch
   with the before-and-after reproduction, the checks run, and what they showed.

When reproduction turns up a different defect, leave it out of this item's
fix. Record it through `project-knowledge`, handing it all five fields, from a
worktree of the default branch, and open a pull request that only adds that
record.

## Finish each pull request

Invoke `babysit-pr` with the pull request; it answers checks and review bots
and hands back ready or needs a person. Read what the repository's own
instructions and the documents they link say about an agent merging its own
pull requests. When they allow it, the pull request is ready, and every
condition they set is met, invoke `merge` with it, one pull request at a time.
Leave it open for a person when nothing there allows it, when the change is
one they keep for a person, or when you cannot tell. This skill's own
invocation is not permission to merge.

## Leave what was learned in the items

Continue the text of the item's existing fields in plain sentences, so the item
still has exactly its five fields, with no heading or bold label added:

```markdown
**Proposed next step**: <the text already there> Asked on <date>: <question>
Recommended: <answer>, because <reason>. <What each answer changes.>
```


- `not-reproduced`: under what was tried, what you ran, on which commit, and
  the evidence that would help a later attempt.
- `needs-answer`: under the proposed next step, the question, your
  recommendation, and what each answer changes. When one question covers
  several items, write it once and point the others to it. When the repository
  has an `## Issue tracker` section, hand the item to `project-knowledge`,
  which creates the issue instead.
- An answer you received: beside its question. Then resolve the item.

Put these edits in one pull request for the whole run, on a
`follow-up/records-<date>` branch, and finish it like the others. When an
earlier one is still open, add to it instead. When nothing new was learned,
open none.

## Report

Remove each worktree once its branch is pushed or its item ended without one.
Lead with what a person must do: each question this run wrote, with its
recommendation, each pull request waiting for their merge, and anything that
failed. An item skipped because its earlier question has no answer is one of
the brief lines below, not something to do. Then give the
rest briefly, one line per item with its outcome (`merged`, `pull-request`,
`not-reproduced`, `needs-answer`, `blocked`, `skipped`, or
`invalid-follow-up`) and its link or evidence. When a person has nothing to
do, say so in one line first. Never call an item fixed while its file remains.
