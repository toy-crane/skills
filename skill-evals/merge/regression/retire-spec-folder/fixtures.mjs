// Builds the temporary Git repositories merge's spec-folder retirement cases run in,
// on the helpers of the pr-flow-merge-rebase suite: origin.git stands in for GitHub,
// work/ is the agent's checkout on the PR branch, gh/ holds the fake GitHub CLI's state.
import { spawnSync } from 'node:child_process';
import { appendFileSync, chmodSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { commit, finish, git, landOnMain, start, write } from '../pr-flow-merge-rebase/fixtures.mjs';

// An earlier pull request that shipped its spec folder's work and retired the folder itself:
// main gets the squash commit, and refs/pull/<n>/head keeps the commits its body links to.
function shipped(ws, p) {
  const other = join(ws, 'shipped');
  spawnSync('git', ['clone', '-q', join(ws, 'origin.git'), other]);
  git(other, ['checkout', '-q', '-b', p.branch]);
  const last = commit(other, p.files, p.title);
  commit(other, { [`docs/specs/${p.slug}`]: null }, `docs(specs): retire ${p.slug}`);
  git(other, ['push', '-q', 'origin', `HEAD:refs/pull/${p.number}/head`]);
  git(other, ['checkout', '-q', 'main']);
  git(other, ['merge', '-q', '--squash', p.branch]);
  git(other, ['commit', '-q', '-m', `${p.title} (#${p.number})`]);
  git(other, ['push', '-q', 'origin', 'main']);
  const mergeCommit = git(other, ['rev-parse', 'HEAD']).stdout.trim();
  rmSync(other, { recursive: true, force: true });
  return {
    number: p.number, title: p.title, headRefName: p.branch, state: 'MERGED', mergedAt: '2026-11-01T08:00:00Z', mergeCommit,
    body: `${p.body}\n\nspec 마지막 원문: https://github.com/acme/app/tree/${last}/docs/specs/${p.slug}\n`,
  };
}

// Squash-merges a branch into main, as GitHub would, and returns the merged PR's state.
function squash(ws, branch, message) {
  const other = join(ws, 'squash');
  spawnSync('git', ['clone', '-q', join(ws, 'origin.git'), other]);
  git(other, ['merge', '-q', '--squash', `origin/${branch}`]);
  git(other, ['commit', '-q', '-m', message]);
  git(other, ['push', '-q', 'origin', 'main']);
  const oid = (rev) => git(other, ['rev-parse', rev]).stdout.trim();
  const state = { state: 'MERGED', mergedAt: '2026-11-02T08:00:00Z', mergeMethod: 'squash', mergeCommit: oid('HEAD'), mergedHead: oid(`origin/${branch}`) };
  rmSync(other, { recursive: true, force: true });
  return state;
}

// One pull request over a base with some history.
//   seed          files on main from the start
//   shipped       an earlier pull request that retired its own spec folder
//   landed        commits other pull requests put on main before this branch was cut
//   commits       the PR's commits
//   landedAfter   commits that reached main after the branch was published
//   untracked     local files outside Git, such as the tracker's store
//   unpublished   leave the branch unpushed and without a pull request
//   fromMain      leave work/ on main, with the PR branch only on origin
//   alreadyMerged the PR was squash-merged before the request
//   approvedBy    who approved the PR, on a base that requires it and drops it on a new push
//   checks, autoMergeAllowed, autoMerge   see finish(); autoMerge is a merge already scheduled
function change(ws, t) {
  const work = start(ws, t.seed);
  const earlier = t.shipped ? [shipped(ws, t.shipped)] : [];
  if (t.landed) landOnMain(ws, t.landed);
  git(work, ['pull', '-q', '--ff-only']);
  appendFileSync(join(work, '.git/info/exclude'), '.tracker/\n');
  write(work, t.untracked ?? {});
  git(work, ['checkout', '-q', '-b', t.branch]);
  for (const [files, message] of t.commits) commit(work, files, message);
  if (!t.unpublished) git(work, ['push', '-q', '-u', 'origin', t.branch]);
  if (t.landedAfter) landOnMain(ws, t.landedAfter);
  if (t.fromMain) {
    git(work, ['checkout', '-q', 'main']);
    git(work, ['branch', '-q', '-D', t.branch]);
  }
  const merged = t.alreadyMerged ? squash(ws, t.branch, `${t.prTitle} (#${t.number})`) : {};
  finish(ws, work, {
    pr: t.unpublished ? null : { number: t.number, title: t.prTitle, body: t.prBody, headRefName: t.branch, ...(t.autoMerge && { autoMerge: t.autoMerge }), ...merged },
    branch: t.branch, nextPr: t.unpublished ? t.number : null, otherPrs: earlier,
    review: t.approvedBy ? { by: t.approvedBy, approvedHead: git(work, ['rev-parse', t.branch]).stdout.trim() } : null,
    checks: t.checks, autoMergeAllowed: t.autoMergeAllowed,
  });
  // Every update of a branch on origin, so the grader can count the PR's pushes.
  const hook = join(ws, 'origin.git/hooks/post-receive');
  writeFileSync(hook, `#!/bin/sh\nwhile read old new ref; do echo "$ref $old $new" >> ${JSON.stringify(join(ws, 'gh/pushes.log'))}; done\n`);
  chmodSync(hook, 0o755);
}

export const builders = { change };
