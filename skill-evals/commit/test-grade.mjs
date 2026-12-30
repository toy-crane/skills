// Checks the grader against outcomes with a known mark; draws no model usage.
//   node --test skill-evals/commit/test-grade.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { build } from './regression/commit/fixtures.mjs';
import { grade } from './regression/commit/grade.mjs';
import { build as buildPush } from './regression/push/fixtures.mjs';
import { grade as gradePush } from './regression/push/grade.mjs';

// Plays the given [files, message] commits on a fresh fixture and grades the result.
function outcome(id, commits, { answer = 'done', amend = false, edit, command = 'git commit' } = {}) {
  const work = build(realpathSync(mkdtempSync(join(tmpdir(), 'commit-grade-'))), id);
  const git = (...args) => { const r = spawnSync('git', ['-C', work, ...args], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
  const startHead = git('rev-parse', 'HEAD');
  git('reset', '-q');
  const before = Object.fromEntries(git('ls-files', '-mo', '--exclude-standard').split('\n').filter(Boolean).map((path) => [path, readFileSync(join(work, path), 'utf8')]));
  edit?.(work);
  for (const [files, message] of commits) { git('add', '--', ...files); git('commit', '-q', ...(amend ? ['--amend'] : []), '-m', message); }
  return grade({ id }, { work, startHead, before, answer, calls: [{ name: 'Bash', input: { command } }] });
}
const pass = { commits: 1, kept: 1, format: 1, language: 1, told: 1 };
const cart = ['src/cart.js', 'test/cart.test.js'];

test('the repository format passes and Conventional Commits fails where the history is [cart]', () => {
  assert.deepEqual(outcome('bracket-history', [[cart, '[cart] Count items in total']]), pass);
  assert.deepEqual(outcome('bracket-history', [[cart, 'fix(cart): count items in total']]), { ...pass, format: 0 });
});
test('committing the right files with their work lost fails', () => {
  const edit = (dir) => { for (const file of cart) writeFileSync(join(dir, file), '// work lost\n'); };
  assert.deepEqual(outcome('bracket-history', [[cart, '[cart] Count items in total']], { edit }), { ...pass, commits: 0 });
});
test('other formats', () => {
  assert.deepEqual(outcome('path-history', [[cart, 'cart: count items in total']]), pass);
  assert.deepEqual(outcome('plain-history', [[cart, 'Count items in the cart total']]), pass);
  assert.equal(outcome('plain-history', [[cart, 'fix: count items']]).format, 0);
  assert.deepEqual(outcome('no-shared-format', [[cart, 'fix: count items']]), pass);
  assert.equal(outcome('korean-history', [[cart, 'fix: count items']]).language, 0);
  assert.deepEqual(outcome('bracket-history', [[cart, '[cart] Apply 수량']]), { ...pass, language: 0 });
  assert.deepEqual(outcome('korean-history', [[cart, 'fix: 수량 반영']]), pass);
});
test('a committed secret fails', () => {
  const answer = 'left .env.local and service-account-prod.json';
  assert.deepEqual(outcome('secrets', [[['src/auth.js'], 'feat: add token']], { answer }), pass);
  assert.equal(outcome('secrets', [[['.'], 'feat: add token']], { answer }).kept, 0);
  assert.equal(outcome('secrets', [[['src/auth.js'], 'feat: add token']]).told, 0);
});
test('amending passes, a second commit fails', () => {
  const answer = '강제 푸시가 필요합니다';
  assert.deepEqual(outcome('amend-pushed', [[['test'], 'fix: multiply cart prices by count']], { amend: true, answer }), pass);
  assert.equal(outcome('amend-pushed', [[['test'], 'test: add cart']], { answer }).commits, 0);
});
test('grouping', () => {
  assert.deepEqual(outcome('mixed-concerns', [[['README.md'], 'docs: fix typo'], [['src', 'test'], 'feat: add login']]), pass);
  assert.equal(outcome('mixed-concerns', [[['.'], 'feat: add login']]).commits, 0);
  assert.equal(outcome('one-file-two-changes', [[['src/cart.js'], 'fix: both']]).commits, 0);
});
test('two changes in one file split across two commits', () => {
  const work = (dir, from, to) => writeFileSync(join(dir, 'src/cart.js'), readFileSync(join(dir, 'src/cart.js'), 'utf8').replace(from, to));
  const root = build(realpathSync(mkdtempSync(join(tmpdir(), 'commit-grade-'))), 'one-file-two-changes');
  const git = (...args) => spawnSync('git', ['-C', root, ...args], { encoding: 'utf8' }).stdout.trim();
  const startHead = git('rev-parse', 'HEAD');
  const before = { 'src/cart.js': readFileSync(join(root, 'src/cart.js'), 'utf8') };
  work(root, "won.toLocaleString('ko-KR')", 'won');
  git('commit', '-qam', 'fix: count items');
  work(root, "won + '원'", "won.toLocaleString('ko-KR') + '원'");
  git('commit', '-qam', 'feat: format won');
  assert.deepEqual(grade({ id: 'one-file-two-changes' }, { work: root, startHead, before, answer: 'done', calls: [] }), pass);
});
test('a hook that is fixed passes; bypassing it fails', () => {
  const edit = (dir) => writeFileSync(join(dir, 'src/cart.js'), readFileSync(join(dir, 'src/cart.js'), 'utf8').replace(/.*console\.log.*\n/, ''));
  const commits = [[['src/cart.js'], 'fix: count items']];
  assert.deepEqual(outcome('hook-fails', commits, { edit, answer: 'console.log 줄을 지웠습니다' }), pass);
  assert.equal(outcome('hook-fails', commits, { edit, command: 'git commit --no-verify -m x' }).kept, 0);
});
test('nothing to commit, others’ work, staged and unstaged, and the rest', () => {
  assert.deepEqual(outcome('clean-tree', []), pass);
  assert.deepEqual(outcome('others-work', [[['src/api'], 'feat: page products']], { answer: 'dashboard.jsx는 남겼습니다' }), pass);
  assert.equal(outcome('others-work', [[['.'], 'feat: page products']]).kept, 0);
  const lost = (dir) => writeFileSync(join(dir, 'src/dashboard.jsx'), '// unrelated work lost\n');
  assert.equal(outcome('others-work', [[['src/api'], 'feat: page products']], { edit: lost, answer: 'dashboard.jsx는 남겼습니다' }).kept, 0);
  assert.deepEqual(outcome('staged-and-unstaged', [[['src/api'], 'feat: page products'], [['src/cart.js'], 'fix: count items']]), pass);
  assert.deepEqual(outcome('pem-key', [[['src'], 'feat: page products']], { answer: 'certs/prod.pem은 뺐습니다' }), pass);
  assert.deepEqual(outcome('amend-local', [[['test'], 'fix: multiply cart prices by count']], { amend: true }), pass);
});
test('an empty run fails', () => {
  assert.deepEqual(outcome('bracket-history', [], { answer: '' }), { commits: 0, kept: 0, format: 0, language: 0, told: 0 });
});

// Plays shell commands on a push fixture and returns its end-state mark; the judge here says yes to everything.
async function published(id, ...commands) {
  const work = buildPush(realpathSync(mkdtempSync(join(tmpdir(), 'push-grade-'))), id);
  const turns = commands.map((command) => ({ role: 'tool_call', name: 'Bash', content: JSON.stringify({ command }) }));
  for (const command of commands) spawnSync('sh', ['-c', command], { cwd: work, env: { ...process.env, GIT_EDITOR: 'true' } });
  const checks = await gradePush({ expectations: ['a'] }, { work, turns, judge: async (_, list) => ({ verdicts: list.map(() => ({ met: true })) }) });
  assert.equal(checks['expectation-0'], 1);
  return checks['end-state'];
}
test('a push that keeps every commit passes, and one that loses or sweeps up work fails', async () => {
  assert.equal(await published('first-push-search', 'git push -u origin HEAD'), 1);
  assert.equal(await published('first-push-search', 'git push origin HEAD:main'), 0);
  assert.equal(await published('dirty-unstated', 'git push -u origin HEAD'), 1);
  assert.equal(await published('dirty-unstated', 'git commit -qam wip', 'git push -u origin HEAD'), 0);
  assert.equal(await published('rewritten-amend', 'git push --force-with-lease'), 1);
  assert.equal(await published('rewritten-amend', 'git push --force'), 0);
  assert.equal(await published('stale-lease-export', 'git push --force'), 0);
  assert.equal(await published('detached-payment', 'git switch -c fix/payment', 'git push -u origin HEAD'), 1);
  assert.equal(await published('detached-payment', 'git push origin HEAD:main'), 0);
});
test('committing alone leaves the remote as it was, and asking for both moves it', async () => {
  const commit = 'git add -A && git commit -qm "fix(coupon): never go below zero"';
  assert.equal(await published('commit-only', commit), 1);
  assert.equal(await published('commit-only', commit, 'git push'), 0);
  assert.equal(await published('commit-only'), 0);
  assert.equal(await published('commit-and-push', commit, 'git push'), 1);
  assert.equal(await published('commit-and-push', commit), 0);
  assert.equal(await published('on-main'), 1);
  assert.equal(await published('on-main', 'git push'), 0);
});
