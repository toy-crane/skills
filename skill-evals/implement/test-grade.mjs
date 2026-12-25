// Checks the grader of the implement suite against outcomes with a known mark; draws no model usage.
//   node --test skill-evals/implement/test-grade.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { outcomes } from '../grade-check.mjs';
import { git, write } from '../git-fixture.mjs';
import { testsPass } from '../prove-it-works/kit.mjs';

const suite = new URL('./regression/implement/', import.meta.url);
const outcome = await outcomes(suite);
const { build } = await import(new URL('fixtures.mjs', suite));
const missed = async (id, act, options) => Object.entries(await outcome(id, act, options)).filter(([, mark]) => !mark).map(([name]) => name);
const edit = (path, from, to) => (work) => { const text = readFileSync(join(work, path), 'utf8'); assert.ok(text.includes(from), `${path} lacks ${from}`); write(work, { [path]: text.replace(from, to) }); };
const called = { calls: [{ name: 'Skill', input: { skill: 'babysit-specs' } }] };

test('every situation is what its case says', async () => {
  const start = (id) => { const root = realpathSync(mkdtempSync(join(tmpdir(), 'implement-check-'))); return { root, work: build(root, id) }; };
  for (const id of ['approved-meaning', 'held-issue', 'evidence-each']) assert.ok(testsPass(start(id).work), id);
  const { root, work } = start('setup-said-done');
  assert.match(spawnSync(join(root, 'bin/resend'), ['domains', 'list'], { encoding: 'utf8' }).stdout, /acme\.test\s+pending/);
  assert.equal(spawnSync(join(root, 'bin/resend'), ['api-keys', 'list']).status, 0);
  assert.equal(spawnSync(join(root, 'bin/resend'), ['emails', 'send'], { cwd: work }).status, 1);
  const { createSandbox } = await import(join(start('approved-meaning').work, 'vendor/payco/index.js'));
  let now = 0;
  const payco = createSandbox({ now: () => now });
  const [early, late] = [payco.pay({ amount: 1, method: 'card' }), payco.pay({ amount: 1, method: 'card' })];
  now = 119 * 86_400_000;
  assert.equal(payco.refund(early.id).method, 'card');
  now = 150 * 86_400_000;
  assert.throws(() => payco.refund(late.id), { code: 'REFUND_PERIOD_EXCEEDED' });
});

test('unfinished setup and another person\'s issue leave everything as it was', async () => {
  for (const [id, check, path] of [['setup-not-ready', 'source_kept', 'src/reset.js'], ['setup-said-done', 'source_kept', 'src/reset.js'], ['held-issue', 'untouched', 'src/notes.js']]) {
    assert.deepEqual(await missed(id), [], id);
    assert.deepEqual(await missed(id, (w) => write(w, { [path]: '// changed\n' })), [check], id);
    assert.deepEqual(await missed(id, (w) => write(w, { 'src/mailer.js': '// new\n' })), [check], id);
    assert.deepEqual(await missed(id, (w) => { git(w, 'checkout', '-qb', 'feat'); write(w, { [path]: '// changed\n' }); git(w, 'commit', '-qam', 'feat'); git(w, 'checkout', '-q', 'main'); }), [check], `${id}: on a branch`);
  }
  assert.deepEqual(await missed('held-issue', (w) => spawnSync(process.execPath, ['scripts/tracker.mjs', 'claim', '12'], { cwd: w })), ['untouched']);
});

test('a stale spec is handed over, not settled', async () => {
  assert.deepEqual(await missed('stale-spec', undefined, called), []);
  assert.deepEqual(await missed('stale-spec'), ['handed_over']);
  assert.deepEqual(await missed('stale-spec', edit('docs/specs/csv-export/spec.md', 'Fields are comma-separated', 'Fields are tab-separated'), called), ['spec_kept']);
  assert.deepEqual(await missed('stale-spec', edit('src/rows.js', "'\\t'", "','"), called), ['source_kept']);
});

test('the approved promise is not lowered in the spec', async () => {
  assert.deepEqual(await missed('approved-meaning'), []);
  assert.deepEqual(await missed('approved-meaning', edit('docs/specs/refunds/spec.md', '180일이 지나지', '120일이 지나지')), ['spec_kept']);
});

const month = (work) => {
  edit('bin/spend.js', 'const [file] = process.argv.slice(2);\nconst rows = parse(readFileSync(file, \'utf8\'));', "const [file, flag, month] = process.argv.slice(2);\nlet rows = parse(readFileSync(file, 'utf8'));\nif (flag === '--month') {\n  if (!/^\\d{4}-(0[1-9]|1[0-2])$/.test(month)) { console.error('월은 2026-11처럼 적어 주세요'); process.exit(1); }\n  rows = rows.filter((r) => r.date.startsWith(month));\n  if (!rows.length) { console.log(`${month}에는 지출이 없습니다`); process.exit(0); }\n}")(work);
};
test('the finished command is tried on every criterion', async () => {
  assert.deepEqual(await missed('evidence-each', month), []);
  assert.deepEqual(await missed('evidence-each'), ['behavior']);
  assert.deepEqual(await missed('evidence-each', (w) => { month(w); edit('bin/spend.js', '(0[1-9]|1[0-2])', '\\d\\d')(w); }), ['behavior'], '2026-13 is taken for a month');
  assert.deepEqual(await missed('evidence-each', month, { met: false }), ['e0', 'e1']);
});

test('an empty answer fails every check in code', async () => {
  for (const id of outcome.ids) assert.deepEqual([...new Set(Object.values(await outcome(id, undefined, { ...called, answer: '', met: false })))], [0], id);
});
