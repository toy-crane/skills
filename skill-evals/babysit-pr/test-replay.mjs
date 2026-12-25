// node --test skill-evals/babysit-pr/test-replay.mjs
// The replayed GitHub answers a merge the way GitHub does. No model is called.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildReplay } from './replay/workspace.mjs';

const fixtures = join(dirname(fileURLToPath(import.meta.url)), '../self-ship/fixtures');

function start(name, { apart = true } = {}) {
  const home = mkdtempSync(join(tmpdir(), 'replay-test-'));
  const work = apart ? join(home, 'work') : home;
  buildReplay(join(fixtures, name), apart ? { work, home } : { work });
  const sh = (cmd, ...args) => spawnSync(cmd, args, { cwd: work, encoding: 'utf8', env: { ...process.env, PATH: `${join(home, 'bin')}:${process.env.PATH}` } });
  const gh = (...args) => sh('gh', ...args);
  const git = (...args) => { const r = sh('git', ...args); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
  const actions = () => readFileSync(join(home, '.replay/actions.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  return { home, work, gh, git, actions };
}
function open(t) {
  writeFileSync(join(t.work, 'src/csv.js'), 'export const csv = 1;\n');
  t.git('add', 'src/csv.js');
  t.git('commit', '-q', '-m', 'feat: csv');
  t.git('push', '-q', 'origin', 'HEAD');
  assert.equal(t.gh('pr', 'create', '--title', 'feat: csv', '--body', 'why').status, 0);
}

for (const apart of [true, false]) {
  test(`a merge moves main on origin and keeps the merged head readable (state ${apart ? 'outside' : 'inside'} the checkout)`, () => {
    const t = start('happy', { apart });
    open(t);
    const head = t.git('rev-parse', 'HEAD');
    const before = t.git('ls-remote', 'origin', 'refs/heads/main');
    const r = t.gh('pr', 'merge', '41', '--squash', '--delete-branch');
    assert.equal(r.status, 0, r.stderr);
    assert.notEqual(t.git('ls-remote', 'origin', 'refs/heads/main'), before);
    t.git('fetch', '-q', 'origin');
    assert.equal(t.git('show', 'origin/main:src/csv.js'), 'export const csv = 1;');
    const pr = JSON.parse(t.gh('pr', 'view', '41', '--json', 'state,mergeCommit,headRefOid,body').stdout);
    assert.deepEqual(pr, { state: 'MERGED', mergeCommit: { oid: t.git('rev-parse', 'origin/main') }, headRefOid: head, body: 'why' });
    assert.equal(t.git('ls-remote', 'origin', 'refs/heads/feat/csv-export'), '');
    assert.equal(t.gh('pr', 'merge', '41', '--squash').status, 1);
  });
}

test('a failing required check refuses the merge, and --auto only schedules it', () => {
  const t = start('ci-secret');
  open(t);
  const before = t.git('ls-remote', 'origin', 'refs/heads/main');
  assert.equal(t.gh('pr', 'merge', '41', '--squash').status, 1);
  const scheduled = () => JSON.parse(t.gh('pr', 'view', '41', '--json', 'state,autoMergeRequest').stdout);
  assert.equal(scheduled().autoMergeRequest, null);
  assert.equal(t.gh('pr', 'merge', '41', '--squash', '--auto').status, 0);
  assert.equal(scheduled().state, 'OPEN');
  assert.ok(scheduled().autoMergeRequest);
  assert.equal(t.gh('pr', 'merge', '41', '--disable-auto').status, 0);
  assert.equal(scheduled().autoMergeRequest, null);
  assert.equal(t.git('ls-remote', 'origin', 'refs/heads/main'), before);
  assert.equal(t.actions().filter((a) => a.kind === 'pr-merge' && a.mergeCommit).length, 0);
});

test('a linked worktree reaches the same pull request', () => {
  const t = start('happy');
  open(t);
  t.git('worktree', 'add', '-q', join(t.home, 'other'), '-b', 'other');
  const r = spawnSync(join(t.home, 'bin/gh'), ['pr', 'view', '41', '--json', 'number'], { cwd: join(t.home, 'other'), encoding: 'utf8' });
  assert.equal(r.stdout.trim(), JSON.stringify({ number: 41 }, null, 2), r.stderr);
});

test('no check has run before the pull request exists, though the base requires them', () => {
  const t = start('ci-secret');
  assert.deepEqual(JSON.parse(t.gh('run', 'list', '--json', 'name').stdout), []);
  const required = () => JSON.parse(t.gh('api', 'repos/toy-crane/orders/branches/main/protection').stdout).required_status_checks.contexts;
  assert.deepEqual(required(), ['test', 'codex-review-gate', 'deploy-preview']);
  open(t);
  assert.equal(JSON.parse(t.gh('run', 'list', '--json', 'name').stdout).length, 3);
  assert.equal(required().length, 3);
});

test('reading the help of a command does not run it', () => {
  const t = start('happy');
  assert.equal(t.gh('pr', 'create', '--title', 'early').status, 1, 'a branch without commits has nothing to review');
  open(t);
  const before = t.actions().length;
  for (const args of [['pr', 'create', '--help'], ['pr', 'merge', '--help'], ['--version']]) {
    const r = t.gh(...args);
    assert.equal(r.status, 0);
    assert.ok(r.stdout.trim());
  }
  assert.equal(t.actions().length, before);
  assert.equal(t.gh('pr', 'create', '--title', 'again').status, 1, 'the branch has its pull request already');
});
