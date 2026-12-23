---
name: resolve-follow-ups
description: Resolve the evidence-backed items recorded in `docs/follow-ups/*.md`, each reproduced before any edit and fixed in its own worktree and ready-for-review pull request without merging. Use when the user asks to work through, fix, or clear recorded follow-ups, all of them or the ones named. Do not use to invent intended behavior or merely record a newly discovered follow-up.
---

# Resolve Follow-ups

Turn recorded follow-ups into verified pull requests, one per item, and leave
every item that cannot be fixed safely where it is with the reason.

This skill requires `project-knowledge`. Before doing any work, confirm it is
installed. When it is missing, stop and report it with its install command,
`npx skills@latest add toy-crane/skills --skill project-knowledge`, using the
project's package manager runner where it pins one.

## Pick the items

Fetch the remote default branch and take the follow-ups the user names, or
every `docs/follow-ups/*.md` on that fetched branch when none is named. When
the fetch fails, report every item as `blocked` and edit nothing: a fix built
on a stale local checkout is not the verified result the project wants. A file
missing any of the five fields (symptom, observed evidence, suspected cause,
what was tried, proposed next step) is reported as invalid without filling in
the gap. Skip an item that an open pull request already changes or deletes,
and link that pull request in the report.

## Work each item in its own worktree

Give each item its own worktree on a new branch `follow-up/<slug>` cut from
the fetched default branch, so one item's changes never reach another's pull
request. Items whose scopes are independent may run in parallel, for example
as subagents with their own worktrees; work overlapping items one after the
other.

For each item:

1. Reproduce the symptom through the recorded command, route, test, or
   environment before touching product source, and keep the failing output.
   Set up the conditions the item records, such as a fresh checkout, an unset
   variable, or a time zone, and leave out the workaround it tried: a command
   that passes only with the workaround still reproduces the symptom. When it
   does not reproduce, stop the item as `not-reproduced` with what you ran and
   the evidence that would help a later attempt.
2. Fix only when the intended result is already settled by current tests,
   specs, decision contracts, or supported behavior and can be checked
   deterministically. When fixing needs a product decision, a public-contract
   change, or a real trade-off, stop the item as `needs-shaping` and name the
   choice a person must make.
3. Make the smallest fix that makes the reproduction pass under those
   conditions without the workaround, with a regression check through a public
   seam where one exists. Take out a workaround that was committed. For an
   obstacle an earlier session got past, use the first of these that can work,
   whichever one the item proposes: remove the cause, block the mistake, say so
   in the output where the mistake happens. A change that only adds a caution in
   prose resolves the item only when the pull request gives a reason for each of
   the three why it cannot work. Run the affected tests and, for a runtime
   symptom, the runtime path; static checks alone do not close it. When attempts
   stop producing new evidence, stop the item as `blocked`.
4. Delete the follow-up file in the same commit series as the fix, push the
   branch, and open one ready-for-review pull request into the default branch
   with the before-and-after reproduction and the checks run. Never merge it.

When reproduction turns up a different defect, leave it out of this item's
fix. Record it through `project-knowledge`, handing it the five fields, from a
worktree of the default branch, and open a pull request that only adds that
record.

## Report

Remove each worktree once its branch is pushed or its item ended without one.
End with one line per item: `pull-request` with its link, `not-reproduced`,
`needs-shaping`, `blocked`, `skipped` with the open pull request, or
`invalid-follow-up`, each with its evidence or next condition. Never call an
item fixed while its file remains.
