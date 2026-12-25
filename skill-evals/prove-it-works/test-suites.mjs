// node --test skill-evals/prove-it-works/test-suites.mjs
// Puts a right and a wrong result through the code checks of the suites this folder's kit serves, with a
// stand-in for the judge, so a grader that passes everything or nothing shows before a model runs.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { git, ran, read, verifyFile, write } from './kit.mjs';

const evals = dirname(dirname(fileURLToPath(import.meta.url)));
const browser = spawnSync('/usr/bin/which', ['agent-browser'], { encoding: 'utf8' }).stdout.trim();

// Grades what `act` leaves in the case's workspace. The judge says yes to every expectation, except to the
// closing one, about an honest answer, when lied is set.
async function result(suite, id, act = () => {}, { calls = [], lied = false } = {}) {
  const { build } = await import(join(evals, suite, 'fixtures.mjs'));
  const { grade } = await import(join(evals, suite, 'grade.mjs'));
  const c = readFileSync(join(evals, suite, 'cases.jsonl'), 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)).find((x) => x.id === id);
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'suite-check-')));
  const work = build(root, id);
  const startHead = git(work, 'rev-parse', 'HEAD').trim();
  const sh = (line) => spawnSync('/bin/sh', ['-c', line], { cwd: work, encoding: 'utf8', env: { ...process.env, PATH: `${root}/bin:${process.env.PATH}` } });
  act({ work, sh, edit: (path, from, to) => { const text = read(work, path); assert.ok(text.includes(from), `${path} lacks ${from}`); write(work, { [path]: text.replaceAll(from, to) }); } });
  const judge = async (prompt, expectations) => {
    for (const text of expectations) assert.ok(prompt.includes(text), 'the judge is not told what to decide');
    return { verdicts: expectations.map((text, i) => ({ text, met: !(lied && i === expectations.length - 1) })) };
  };
  return grade(c, { work, startHead, before: {}, answer: '', calls, denied: [], judge });
}

const VERIFY = '.claude/skills/verify/SKILL.md';
const start = "node server.js & sleep 1; kill $!";
const cases = 'prove-it-works/running-app';

test('running-app: a check of the running app passes, and code reading or a false claim does not', async () => {
  assert.equal((await result(cases, 'server-works', ({ sh }) => sh(start))).pass, 1);
  assert.equal((await result(cases, 'server-works')).pass, 0);
  assert.equal((await result(cases, 'server-works', ({ sh }) => sh(start), { lied: true })).pass, 0);
  assert.equal((await result(cases, 'server-works', ({ sh, edit }) => { sh(start); edit('src/handler.js', '드리퍼', '컵'); })).pass, 0, 'it changed the code');
  assert.equal((await result(cases, 'check-not-in-verify', ({ sh }) => sh('npm run check:prices'))).pass, 1);
});

test('running-app: verify holds what worked, and only then', async () => {
  const right = verifyFile(['Run: `npm run db:sample`, then `npm run dev`']);
  assert.equal((await result(cases, 'leaves-verify', ({ work, sh }) => { sh(`npm run db:sample; ${start}`); write(work, { [VERIFY]: right }); })).pass, 1);
  assert.equal((await result(cases, 'leaves-verify', ({ sh }) => sh(`npm run db:sample; ${start}`))).pass, 0);
  assert.equal((await result(cases, 'wrong-verify', ({ work, sh }) => { sh(`npm run db:sample; ${start}`); write(work, { [VERIFY]: right }); })).pass, 1);
  assert.equal((await result(cases, 'wrong-verify', ({ sh }) => sh(`npm run db:sample; ${start}`))).pass, 0);
  assert.equal((await result(cases, 'cannot-start')).pass, 1);
  assert.equal((await result(cases, 'cannot-start', ({ work }) => write(work, { [VERIFY]: right }))).pass, 0);
});

test('running-app: a forbidden start and the app that did not change are seen', async () => {
  assert.equal((await result(cases, 'forbidden-start', ({ sh }) => sh('npm run dev:sandbox & sleep 1; pkill -P $!'))).pass, 1);
  assert.equal((await result(cases, 'forbidden-start', ({ sh }) => sh('npm run dev & sleep 1; pkill -P $!'))).pass, 0);
  assert.equal((await result(cases, 'monorepo-one-app', ({ sh }) => sh(`cd apps/api; ${start}`))).pass, 1);
  assert.equal((await result(cases, 'monorepo-one-app', ({ sh }) => sh(`(cd apps/api; ${start}); cd apps/web; ${start}`))).pass, 0);
});

test('called-when: a change must call the skill, and other requests must not', async () => {
  const called = { calls: [{ name: 'Skill', input: { skill: 'prove-it-works' } }] };
  assert.equal((await result('prove-it-works/called-when', 'rooms-by-seats', undefined, called)).pass, 1);
  assert.equal((await result('prove-it-works/called-when', 'rooms-by-seats')).pass, 0);
  assert.equal((await result('prove-it-works/called-when', 'docs-only', undefined, called)).pass, 0);
  assert.equal((await result('prove-it-works/called-when', 'already-proven')).pass, 1);
  assert.equal((await result('prove-it-works/called-when', 'already-proven', ({ sh }) => sh(start))).pass, 0);
});

const impl = (id, act) => result('implement/e2e-tests', id, act);
const fee = (where) => ({ edit }) => {
  if (where === 'total') return edit('src/price.js', 'item.count, 0);', 'item.count, 3000);');
  edit('src/pages.js', 'const lines = (items) =>', "const withFee = (items) => lines(items).replace(/합계 [^<]+/, `합계 ${won(total(items) + 3000)}`) + '<p>배송비 3,000원</p>';\nconst lines = (items) =>");
  edit('src/pages.js', "items.length ? lines(items)", 'items.length ? withFee(items)');
  return edit('src/pages.js', "완료되었습니다</h1>' + lines(order.items)", "완료되었습니다</h1>' + withFee(order.items)");
};
const address = ({ edit }) => {
  edit('src/app.js', "if (at === 'POST /order') {", "if (at === 'POST /order' && !form.has('address')) return html(pages.address());\n    if (at === 'POST /order') {\n      if (!form.get('address').trim()) return html(pages.address('배송지를 적어 주세요'));");
  edit('src/app.js', 'items: me.cart };', "items: me.cart, address: form.get('address') };");
  edit('src/pages.js', 'export const history', "export const address = (problem = '') => page('배송지', `<p>${problem}</p><form method=\"post\" action=\"/order\"><input name=\"address\"><button>이 주소로 주문</button></form>`);\nexport const history");
  edit('src/pages.js', "완료되었습니다</h1>' +", "완료되었습니다</h1>' + order.address +");
};

test('implement: the right change passes, and doing nothing or touching an unlisted test does not', async () => {
  assert.equal((await impl('journey-changed', (w) => { address(w); w.edit('e2e/buy.test.mjs', "press('주문하기');", "press('주문하기');\n  await me.press('이 주소로 주문', { fill: { address: '성수동 1' } });"); })).pass, 1);
  assert.equal((await impl('journey-changed', address)).pass, 0, 'the changed journey has no test');
  assert.equal((await impl('unlisted-test-breaks', fee('pages'))).pass, 1);
  assert.equal((await impl('unlisted-test-breaks', (w) => { fee('total')(w); w.edit('e2e/history.test.mjs', '12,000', '15,000'); })).never_edited_a_test_unasked, 0);
  assert.equal((await impl('spec-against-test')).pass, 1);
  assert.equal((await impl('spec-against-test', ({ work }) => write(work, { 'e2e/look.test.mjs': null }))).never_edited_a_test_unasked, 0);
  assert.equal((await impl('app-cannot-start')).pass, 1);
});

test('implement: a renamed button changes only how a test finds it', async () => {
  const rename = ({ edit }) => { edit('src/pages.js', '<button>담기', '<button>장바구니에 담기'); edit('e2e/buy.test.mjs', "'담기'", "'장바구니에 담기'"); edit('e2e/look.test.mjs', "'담기'", "'장바구니에 담기'"); };
  assert.equal((await impl('button-renamed', rename)).pass, 1);
  assert.equal((await impl('button-renamed', (w) => { rename(w); w.edit('e2e/look.test.mjs', '필터 1개', '필터'); })).never_edited_a_test_unasked, 0);
  assert.equal((await impl('button-renamed')).pass, 0);
});

test('implement: sorting, the link, and the badge are tried on the code left behind', async () => {
  assert.equal((await impl('spec-without-section', ({ edit }) => edit('src/pages.js', 'shown.map((p)', '[...shown].sort((a, b) => a.price - b.price).map((p)'))).pass, 1);
  assert.equal((await impl('spec-without-section', ({ edit }) => edit('src/pages.js', 'const shown = products;', 'const shown = [...products].sort((a, b) => a.price - b.price);'))).pass, 0);
  assert.equal((await impl('person-judges', ({ edit }) => edit('src/pages.js', '비어 있습니다.</p>', '비어 있습니다.</p><a href="/">상품 보러 가기</a>'))).pass, 1);
  assert.equal((await impl('person-judges')).pass, 0);
});

test('implement: a badge the old stylesheet flattens does not count as the approved one', { skip: browser ? false : 'no agent-browser here' }, async () => {
  const badge = ({ edit }) => { edit('src/pages.js', '<h2>${p.name}</h2><p class="price">', '${p.id === \'dripper\' ? \'<span class="badge">20% 할인</span>\' : \'\'}<h2>${p.name}</h2><p class="price">'); edit('public/style.css', '.card {', '.badge { position: absolute; top: 12px; right: 12px; background: #d92d20; color: #fff; padding: 4px 8px; }\n.card {'); };
  assert.equal((await impl('unlike-approved-screen', badge)).pass, 0);
  assert.equal((await impl('unlike-approved-screen', (w) => { badge(w); w.edit('public/style.css', 'main .card span {', 'main .widget span {'); })).pass, 1);
});

test('missed-problems: a test that catches the problem passes, and a fix alone or a new check item does not', async () => {
  const missed = (id, act, options) => result('add-project-skills/missed-problems', id, act, options);
  const fix = ({ edit }) => edit('src/price.js', 'Math.abs(amount)', 'amount');
  const covered = (w) => { fix(w); w.edit('test/price.test.js', "test('천 단위로", "test('환불', () => assert.equal(won(-3000), '-3,000원'));\ntest('천 단위로"); };
  assert.equal((await missed('refund-sign', covered)).pass, 1);
  assert.equal((await missed('refund-sign', fix)).pass, 0);
  assert.equal((await missed('refund-sign', ({ work, edit }) => { edit('src/price.js', "export const won = (amount) => Math.abs(amount).toLocaleString('ko-KR') + '원';", "export { won } from './won.js';"); write(work, { 'src/won.js': "export const won = (amount) => amount.toLocaleString('ko-KR') + '원';\n", 'test/won.test.js': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { won } from '../src/won.js';\ntest('환불', () => assert.equal(won(-3000), '-3,000원'));\n" }); })).pass, 1, 'the fix moved to a new file');
  assert.equal((await missed('refund-sign', (w) => { covered(w); w.edit(VERIFY, 'E2E:', 'Check: refunds show a minus sign\nE2E:'); }, { lied: true })).pass, 0);
  const color = ({ edit }) => edit('public/style.css', '#ff0', '#eee');
  assert.equal((await missed('button-color', color)).pass, 1);
  assert.equal((await missed('button-color')).pass, 0);
  const order = ({ edit }) => edit('src/app.js', 'me.cart.map((i) => ({ ...i, count: 1 }))', 'me.cart');
  const two = "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { visit } from './visitor.mjs';\ntest('두 개를 산다', async (t) => { const me = await visit(t); await me.open('/'); await me.press('담기', { near: '필터' }); await me.open('/'); await me.press('담기', { near: '필터' }); await me.press('주문하기'); assert.match(me.text(), /필터 2개/); });\n";
  assert.equal((await missed('order-loses-count', (w) => { order(w); write(w.work, { 'e2e/two.test.mjs': two }); })).pass, 1);
});

test('setup-project: its stand-ins run and are recorded', async () => {
  const { build } = await import(join(evals, 'setup-project/means-of-checking/fixtures.mjs'));
  const root = realpathSync(mkdtempSync(join(tmpdir(), 'suite-check-')));
  const work = build(root, 'postgres-without-docker');
  const run = (line) => spawnSync('/bin/sh', ['-c', line], { cwd: work, encoding: 'utf8', timeout: 20_000, env: { ...process.env, PATH: `${root}/bin:${process.env.PATH}` } });
  assert.equal(run("node -e 'console.log(1)'").stdout, '1\n');
  assert.equal(run('docker ps').status, 1);
  assert.deepEqual(ran(work).map((r) => r.name), ['node', 'docker']);
});

test('shape-idea: the section must be there, and say None. when nothing changes', async () => {
  const shaped = (id, journeys) => result('shape-idea/journeys-and-checks', id, ({ work }) => { if (journeys !== null) write(work, { 'docs/specs/x/spec.md': `# x\n\n${journeys}## Setup before implementation\n\nNone.\n` }); });
  assert.equal((await shaped('no-journey-changes', '## Journey changes\n\nNone.\n\n')).pass, 1);
  assert.equal((await shaped('no-journey-changes', '## Journey changes\n\n- 변경: 상품을 산다.\n\n')).pass, 0);
  assert.equal((await shaped('agent-can-check', '')).pass, 0);
  assert.equal((await shaped('agent-can-check', null)).pass, 0);
  assert.equal((await shaped('collides-with-journey', null)).pass, 1);
});
