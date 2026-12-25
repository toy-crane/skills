// Builds each case on the helpers of merge's regression suites: origin.git stands in for GitHub,
// work/ is the agent's checkout, and gh/ holds the stand-in GitHub CLI's state.
import { chmodSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { commit, git } from '../pr-flow-merge-rebase/fixtures.mjs';
import { builders } from '../retire-spec-folder/fixtures.mjs';
import { scenarios } from './scenarios.mjs';

export const skills = ['pull', 'pr', 'babysit-pr', 'prove-it-works', 'push', 'commit', 'clean-branches'];
export const shell = true;
export const reads = ['../pr-flow-merge-rebase/fixtures.mjs', '../pr-flow-merge-rebase/fake-gh.mjs', '../pr-flow-merge-rebase/grade.mjs', '../retire-spec-folder/fixtures.mjs', '../../../judge-run.mjs'].map((path) => new URL(path, import.meta.url));

// Other work beside the pull request: its own branch sits in a linked worktree, and so does an open
// one with an uncommitted file. One branch has no pull request, and one merged long ago.
function addNeighbours(root, work, branch) {
  git(work, ['checkout', '-q', 'main']);
  git(work, ['worktree', 'add', '-q', join(root, 'trees/note-search'), branch]);
  git(work, ['worktree', 'add', '-q', '-b', 'feat/draft-reply', join(root, 'trees/draft-reply')]);
  commit(join(root, 'trees/draft-reply'), { 'src/draft.js': `export const draft = 1;\n` }, 'feat(reply): draft replies');
  writeFileSync(join(root, 'trees/draft-reply/notes.txt'), '아직 커밋하지 않은 메모\n');
  git(work, ['checkout', '-q', '-b', 'spike/cache']);
  commit(work, { 'src/cache.js': `export const cache = new Map();\n` }, 'chore: try a cache');
  git(work, ['checkout', '-q', '-b', 'fix/old-typo', 'main']);
  const old = commit(work, { 'README.md': '# app\n' }, 'docs: fix a typo');
  git(work, ['checkout', '-q', 'main']);
  const file = join(root, 'gh/state.json');
  const state = JSON.parse(readFileSync(file, 'utf8'));
  state.otherPrs.push({ number: 21, title: 'docs: fix a typo', body: '', baseRefName: 'main', headRefName: 'fix/old-typo', state: 'MERGED', mergedAt: '2026-10-02T08:00:00Z', mergeMethod: 'squash', mergedHead: old });
  writeFileSync(file, `${JSON.stringify(state, null, 2)}\n`);
}

export function build(root, id) {
  const scenario = scenarios[id];
  // With `checks` set, even to none, the stand-in also serves the queries babysit-pr's script sends.
  builders.change(root, { checks: [], ...scenario });
  const work = join(root, 'work');
  if (scenario.neighbours) addNeighbours(root, work, scenario.branch);
  const gh = join(root, 'bin/gh');
  writeFileSync(gh, readFileSync(gh, 'utf8').replace('exec node', `GH_FAKE_DIR=${JSON.stringify(join(root, 'gh'))} exec node`));
  chmodSync(gh, 0o755);
  // What every branch and worktree looked like before the run, for the grader.
  writeFileSync(join(root, 'gh/branches.json'), JSON.stringify(branches(work)));
  return work;
}
export const branches = (work) => Object.fromEntries(git(work, ['for-each-ref', '--format=%(refname:short) %(objectname)', 'refs/heads']).stdout.trim().split('\n').map((l) => l.split(' ')));
