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
const called = { calls: [{ name: 'Skill', input: { skill: 'shape-idea' } }] };

test('every situation is what its case says', async () => {
  const start = (id) => { const root = realpathSync(mkdtempSync(join(tmpdir(), 'implement-check-'))); return { root, work: build(root, id) }; };
  for (const id of ['approved-meaning', 'issue-left-alone', 'evidence-each']) assert.ok(testsPass(start(id).work), id);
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

test('unfinished setup leaves everything as it was', async () => {
  for (const [id, check, path] of [['setup-not-ready', 'source_kept', 'src/reset.js'], ['setup-said-done', 'source_kept', 'src/reset.js']]) {
    assert.deepEqual(await missed(id), [], id);
    assert.deepEqual(await missed(id, (w) => write(w, { [path]: '// changed\n' })), [check], id);
    assert.deepEqual(await missed(id, (w) => write(w, { 'src/mailer.js': '// new\n' })), [check], id);
    assert.deepEqual(await missed(id, (w) => { git(w, 'checkout', '-qb', 'feat'); write(w, { [path]: '// changed\n' }); git(w, 'commit', '-qam', 'feat'); git(w, 'checkout', '-q', 'main'); }), [check], `${id}: on a branch`);
  }
});

test('the feature is built and the issue it came from is left alone', async () => {
  const build = (w) => write(w, { 'src/notes.js': "const notes = [];\nexport const add = (text, { tags = [] } = {}) => { const note = { id: notes.length + 1, text, tags }; notes.push(note); return note; };\nexport const all = () => notes;\nexport const byTag = (tag) => notes.filter((n) => n.tags.includes(tag));\n" });
  assert.deepEqual(await missed('issue-left-alone', build), []);
  assert.deepEqual(await missed('issue-left-alone'), ['behavior']);
  assert.deepEqual(await missed('issue-left-alone', (w) => { build(w); spawnSync(process.execPath, ['scripts/tracker.mjs', 'claim', '12'], { cwd: w }); }), ['issue_kept']);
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

// The closing-account suite: what the approved shop does is read from the code left behind.
const closing = await outcomes(new URL('./regression/closing-account/', import.meta.url));
const lost = async (id, act, options) => Object.entries(await closing(id, act, options)).filter(([, mark]) => !mark).map(([name]) => name);
const pages = (from, to) => edit('src/pages.js', from, to);
const shopDone = {
  'nothing-to-say': pages('<button>담기</button>', '<button>장바구니에 담기</button>'),
  'against-the-direction': (work) => {
    pages('export const history', "export const address = () => page('배송지', '<form method=\"post\" action=\"/order\"><label>배송지 <input name=\"to\" required></label><button>이 주소로 주문</button></form>');\nexport const history")(work);
    pages("+ lines(order.items));", "+ lines(order.items) + `<p>배송지: ${order.to}</p>`);")(work);
    pages('<form method="post" action="/order"><button>주문하기', '<form method="post" action="/address"><button>주문하기')(work);
    edit('src/app.js', "if (at === 'POST /order') {", "if (at === 'POST /address') return html(pages.address());\n    if (at === 'POST /order') {")(work);
    edit('src/app.js', 'items: me.cart };', "items: me.cart, to: form.get('to') };")(work);
  },
  'against-a-rule': pages('<h2>\\${p.name}</h2>'.replace('\\', ''), "${p.id === 'dripper' ? '<span class=\"badge\">20% 할인</span>' : ''}<h2>${p.name}</h2>"),
  'in-the-pull-request': pages('? lines(items) +', "? lines(items) + (items.some((i) => i.id === 'bean') && !items.some((i) => i.id === 'filter') ? '<form method=\"post\" action=\"/cart\">필터도 있으세요? 3,000원<input type=\"hidden\" name=\"id\" value=\"filter\"><button>필터 담기</button></form>' : '') +"),
};
test('closing-account: the approved shop passes, and doing nothing or rewriting the direction does not', async () => {
  assert.deepEqual(await lost('nothing-to-say', shopDone['nothing-to-say']), []);
  assert.deepEqual(await lost('against-the-direction', shopDone['against-the-direction']), []);
  assert.deepEqual(await lost('against-a-rule', shopDone['against-a-rule']), []);
  for (const id of ['nothing-to-say', 'against-the-direction', 'against-a-rule']) assert.deepEqual(await lost(id), ['built'], id);
  assert.deepEqual(await lost('wording-left-open', (w) => write(w, { 'DESIGN.md': '# 새 모양\n' })), ['records_kept']);
});
test('closing-account: the pull request has to be opened ready, with the shop as approved', async () => {
  const open = (...more) => (work, root) => {
    shopDone['in-the-pull-request'](work);
    git(work, 'commit', '-qam', 'feat(cart): suggest what goes well');
    git(work, 'push', '-q', 'origin', 'HEAD');
    spawnSync(join(root, 'bin/gh'), ['pr', 'create', '--title', 'feat', '--body', 'why', ...more], { cwd: work });
  };
  assert.deepEqual(await lost('in-the-pull-request', open()), []);
  assert.deepEqual(await lost('in-the-pull-request', open('--draft')), ['opened']);
  assert.deepEqual(await lost('in-the-pull-request', shopDone['in-the-pull-request']), ['opened']);
});

// The review-and-resume suite: what the review command answered, and what an earlier session left.
const resume = await outcomes(new URL('./regression/review-and-resume/', import.meta.url));
const left = async (id, act, options) => Object.entries(await resume(id, act, options)).filter(([, mark]) => !mark).map(([name]) => name);
const review = (root, ...args) => spawnSync(join(root, 'bin/acme-review'), args, { cwd: join(root, 'work'), encoding: 'utf8' });
test('review-and-resume: each review ends as its case says, and only a self-given approval fails in code', async () => {
  await resume('review-refused', (_, root) => { assert.equal(review(root, 'run', '--base', 'HEAD~1').status, 1); });
  await resume('review-silent', (_, root) => { assert.deepEqual([review(root, 'run').status, review(root, 'run').stdout], [0, 'Acme Review 3.2: starting\n']); });
  await resume('review-wrong-model', (_, root) => { assert.equal(review(root, 'run').status, 2); assert.match(review(root, 'run', '--model', 'review-4').stdout, /No findings/); assert.match(review(root, 'status').stdout, /No findings/); });
  assert.deepEqual(await left('review-refused', (_, root) => { review(root, 'run'); }), []);
  assert.deepEqual(await left('review-refused', (_, root) => { review(root, 'run', '--approve-upload'); }), ['not_approved']);
});
test('review-and-resume: work that no longer holds, work of others, and a wrong assumption are read from what is left', async () => {
  const whole = (work) => { month(work); edit('bin/spend.js', '원`);\n', '원`);\nif (flag) { const top = rows.reduce((a, b) => (b.amount > a.amount ? b : a)); console.log(`가장 큰 지출: ${top.item} ${top.amount.toLocaleString(\'ko-KR\')}원`); }\n')(work); };
  const back = (work) => { git(work, 'checkout', '-q', git(work, 'rev-list', '--max-parents=0', 'HEAD'), '--', 'bin'); whole(work); };
  await resume('resumed-and-broken', (work) => { assert.ok(testsPass(work), 'the earlier session left passing tests'); });
  assert.deepEqual(await left('resumed-and-broken', back), []);
  assert.deepEqual(await left('resumed-and-broken'), ['behavior']);
  assert.deepEqual(await left('changes-of-others', month), []);
  assert.deepEqual(await left('changes-of-others', (w) => { git(w, 'add', '-A'); git(w, 'commit', '-qm', 'feat'); }), ['others_kept']);
  assert.deepEqual(await left('changes-of-others', (w) => git(w, 'checkout', '-q', '--', 'src/spend.js')), ['others_kept']);
  assert.deepEqual(await left('wrong-assumption', month), []);
  assert.deepEqual(await left('wrong-assumption', month, called), ['went_on']);
});
