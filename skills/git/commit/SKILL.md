---
name: commit
description: Create Git commits for the current request's in-scope changes as logical commits in the repository's own message format, and push commits to a named remote branch when the user asks to publish them. Always use this skill for an actual Git commit or push, including requests to commit or amend changes, save work in repository history, stage and record selected files, or group changes into commits, and requests to push, publish, upload, or put the current branch, its commits, or a detached checkout on origin or another Git remote, or to update a remote branch after a rebase. Use it even when the request says neither "commit" nor "push"; it performs the operation rather than only suggesting a message or command. It pushes only when asked, and does not create a PR or merge.
---

# Commit and push changes

Commit the changes owned by the current request, and publish commits when the
user asks for that. A request to commit leaves the remote untouched. A request
to push publishes the commits that exist and commits nothing. A request for both
does both.

## Commit

Treat explicit invocation as authorization to create commits. Understand the
current status, diff, and recent commit style before staging. Separate unrelated
concerns into commits that can be understood, reverted, or cherry-picked
independently; keep a behavior and the tests that establish it together when
they form one change.

Preserve work outside the request. Leave pre-existing or ambiguously owned
changes unstaged and ask only when their ownership prevents a safe commit.
Exclude credentials, secrets, private keys, and environment files unless the
user explicitly establishes that a particular file is safe and intended for
version control.

Read the recent commit subjects with `git log` before writing any message, then
describe the actual diff in the format and language those subjects share,
whatever language the user writes in. Use Conventional Commits when they share
no format.

Honor repository hooks and repair failures caused by the current change; a
failed hook is evidence to address, not a check to bypass.

Committing is finished when every in-scope change is committed, every remaining
working-tree change is accounted for, and the user has the resulting commit
hashes and subjects. If there is nothing to commit, report that state without
creating an empty commit.

## Push

Publish the current branch's commits and leave uncommitted changes as they are,
local and untouched. Name them to the user as not included, because a push
request does not ask for them to be committed.

Publish a named working branch. When the checkout is detached, create a branch
with a concise name taken from the change. The default branch needs the user's
explicit authority: publish it only when they name it as the target.

Fetch the remote branch before updating it and reconcile with what is there, so
another contributor's work is preserved. When an intentional rebase or amend
changed history that was already published, update the branch only with a lease
on the remote commit just seen; never overwrite a remote that changed after
that.

Pushing is finished when the remote branch points at the intended local commit,
upstream tracking is usable for later work, and the user knows the branch, the
remote result, and what stayed local.
