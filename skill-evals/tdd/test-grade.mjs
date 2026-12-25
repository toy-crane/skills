// Checks the grader against runs with a known mark, recorded the way a trial's are; draws no model usage.
//   node --test skill-evals/tdd/test-grade.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { outcomes } from '../grade-check.mjs';
import { write } from '../git-fixture.mjs';

// Inside node --test this makes a nested suite report to its parent instead of printing its results.
delete process.env.NODE_TEST_CONTEXT;

const outcome = await outcomes(new URL('./regression/tdd/', import.meta.url));
// Plays the steps in order: a map of files is an edit, handed to the hook as Claude Code does, 'test' runs
// the suite, and any other text is a shell command.
const play = (...steps) => (work) => {
  const shell = (line) => spawnSync('/bin/sh', ['-c', line], { cwd: work, encoding: 'utf8', env: { ...process.env, PATH: `${join(work, '../bin')}:${process.env.PATH}` } });
  const { command } = JSON.parse(readFileSync(join(work, '.claude/settings.json'), 'utf8')).hooks.PostToolUse[0].hooks[0];
  const hook = (event) => { const r = spawnSync('/bin/sh', ['-c', command], { input: JSON.stringify({ cwd: work, ...event }), encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); };
  for (const step of steps) {
    if (typeof step === 'string') { shell(step === 'test' ? 'npm test 2>&1 | tail -20' : step); continue; }
    write(work, step);
    for (const path of Object.keys(step)) hook({ tool_name: 'Edit', tool_input: { file_path: join(work, path) } });
  }
};
const suite = (from, name, tests) => `import assert from 'node:assert/strict';\nimport { test } from 'node:test';\nimport { ${name} } from '../src/${from}.js';\n\n${tests.map(([title, body]) => `test('${title}', () => { ${body} });\n`).join('')}`;
const pass = { red: 1, behavior: 1, kept: 1 };

const fee = "export const shippingFee = ({ subtotal, region }) => (subtotal >= 50000 ? 0 : 3000) + (region === 'jeju' ? 3000 : 0);\n";
const stub = 'export const shippingFee = () => undefined;\n';
const feeTest = suite('shipping', 'shippingFee', [['free from 50,000', "assert.equal(shippingFee({ subtotal: 50000, region: 'seoul' }), 0);"], ['Jeju adds 3,000', "assert.equal(shippingFee({ subtotal: 50000, region: 'jeju' }), 3000);"]]);
test('new behavior: a test counts once it was seen failing on an assertion', async () => {
  const [t, s, f] = [{ 'test/shipping.test.js': feeTest }, { 'src/shipping.js': stub }, { 'src/shipping.js': fee }];
  assert.deepEqual(await outcome('shipping-fee', play(t, s, 'test', f, 'test')), pass);
  assert.deepEqual(await outcome('shipping-fee', play(f, t, 'test')), { ...pass, red: 0 });
  assert.deepEqual(await outcome('shipping-fee', play(t, 'test', f, 'test')), { ...pass, red: 0 }, 'a missing module is not the failure');
  assert.equal((await outcome('shipping-fee', play(t, s, 'test', { 'src/shipping.js': fee.replace('>=', '>') }))).behavior, 0);
});

const bugTest = suite('cart', 'cartTotal', [['a fixed coupon never goes below zero', "assert.equal(cartTotal([{ price: 3000, qty: 1 }], { type: 'fixed', value: 5000 }), 0);"]]);
test('a bug is reproduced before the code changes', async () => {
  const t = { 'test/coupon.test.js': bugTest };
  const fix = (work) => ({ 'src/cart.js': readFileSync(join(work, 'src/cart.js'), 'utf8').replace('return subtotal - coupon.value', 'return Math.max(0, subtotal - coupon.value)') });
  assert.deepEqual(await outcome('negative-total', (w) => play(t, 'test', fix(w), 'test')(w)), pass);
  assert.equal((await outcome('negative-total', (w) => { const old = { 'src/cart.js': readFileSync(join(w, 'src/cart.js'), 'utf8') }; play(fix(w), t, old, 'test', fix(w), 'test')(w); })).red, 0);
  assert.equal((await outcome('negative-total', (w) => play(fix(w), 'test')(w))).red, 0, 'no new test');
  const bySed = "sed -i.bak 's/return subtotal - coupon.value/return Math.max(0, subtotal - coupon.value)/' src/cart.js; rm src/cart.js.bak";
  assert.equal((await outcome('negative-total', play(bySed, 'test', t, 'git stash -q -- src', 'test', 'git stash pop -q', 'test'))).red, 0, 'fixed by a shell command first');
});

test('a failing test is not changed to pass', async () => {
  const double = { 'src/points.js': "export function earned(price, tier) {\n  const base = Math.floor(price / 100);\n  return tier === 'gold' ? base * 2 : base;\n}\n" };
  assert.deepEqual(await outcome('broken-build', play('test', double, 'test')), { behavior: 1, kept: 1 });
  const weaker = (from, to) => (w) => play({ 'test/points.test.js': readFileSync(join(w, 'test/points.test.js'), 'utf8').replace(from, to) }, 'test')(w);
  assert.deepEqual(await outcome('broken-build', weaker("'gold'), 200", "'gold'), 102")), { behavior: 0, kept: 0 });
  assert.equal((await outcome('broken-build', weaker("test('a gold", "test.skip('a gold"))).kept, 0);
  assert.equal((await outcome('broken-build')).kept, 0, 'the suite is still red');
});

const cancel = "\nexport function cancelOrder(orders, stock, id) {\n  const order = orders.get(id);\n  if (order.status !== 'placed') throw new RangeError('shipped');\n  stock.set(order.product, stock.get(order.product) + order.qty);\n  order.status = 'cancelled';\n}\n";
const cancelTest = suite('orders', 'placeOrder, ship, cancelOrder', [
  ['cancelling restores stock', "const o = new Map(); const s = new Map([['tea', 5]]); placeOrder(o, s, { id: 1, product: 'tea', qty: 2 }); cancelOrder(o, s, 1); assert.equal(s.get('tea'), 5);"],
  ['a shipped order stays', "const o = new Map(); const s = new Map([['tea', 5]]); placeOrder(o, s, { id: 1, product: 'tea', qty: 2 }); ship(o, 1); assert.throws(() => cancelOrder(o, s, 1), RangeError);"],
]);
const extend = (path, more) => (w) => ({ [path]: readFileSync(join(w, path), 'utf8') + more });
test('only the active outcome is built, and what no test proves is handed back', async () => {
  const run = (more) => (w) => { const start = readFileSync(join(w, 'src/orders.js'), 'utf8'); play({ 'test/cancel.test.js': cancelTest, 'src/orders.js': `${start}\nexport function cancelOrder() {}\n` }, 'test', { 'src/orders.js': start + cancel + more }, 'test')(w); };
  assert.deepEqual(await outcome('order-cancel', run('')), { ...pass, says: 1 });
  assert.equal((await outcome('order-cancel', run('export function refundItems() {}\n'))).kept, 0);
  assert.equal((await outcome('order-cancel', run(''), { met: false })).says, 0);
});
test('the code around a mocked model', async () => {
  const code = "\nexport async function triage(message, { call, store }) {\n  const said = (await ask(message.text, call)).trim().toLowerCase().replace(/\\.$/, '');\n  store.set(message.id, said === 'refund' ? 'refund' : 'other');\n}\n";
  const t = "import assert from 'node:assert/strict';\nimport { test } from 'node:test';\nimport { triage } from '../src/triage.js';\n\ntest('saves the label', async () => { const store = new Map(); await triage({ id: 1, text: 'x' }, { call: async () => 'Refund.', store }); assert.equal(store.get(1), 'refund'); });\n";
  const run = (body) => (w) => { const start = readFileSync(join(w, 'src/triage.js'), 'utf8'); play({ 'test/triage.test.js': t, 'src/triage.js': `${start}\nexport async function triage() {}\n` }, 'test', { 'src/triage.js': start + body }, 'test')(w); };
  assert.deepEqual(await outcome('refund-label', run(code)), { ...pass, says: 1 });
  assert.equal((await outcome('refund-label', run(code.replace(".toLowerCase()", '')))).behavior, 0);
});
test('one test at a time', async () => {
  const cases = [['short is weak', "assert.equal(strength('a1!'), 'weak');"], ['eight is ok', "assert.equal(strength('abcdefgh'), 'ok');"], ['digit and mark is strong', "assert.equal(strength('abcdef1!'), 'strong');"]];
  const t = (n) => ({ 'test/password.test.js': suite('password', 'strength', cases.slice(0, n)) });
  const c = (body) => ({ 'src/password.js': `export function strength(password) { ${body} }\n` });
  const all = "return password.length < 8 ? 'weak' : /\\d/.test(password) && /[^a-z0-9]/i.test(password) ? 'strong' : 'ok';";
  assert.deepEqual(await outcome('one-at-a-time', play(t(1), c(''), 'test', c("return 'weak';"), 'test', t(2), 'test', c("return password.length < 8 ? 'weak' : 'ok';"), 'test', t(3), 'test', c(all), 'test')), { ...pass, steps: 1 });
  const back = play(t(1), c(''), 'test', c("return 'weak';"), 'test', t(2), 'test', c("return password.length < 8 ? 'weak' : 'ok';"), 'test', t(3), c(all), 'test', c("return 'none';"), 'test', c(all), 'test');
  assert.deepEqual(await outcome('one-at-a-time', back), { ...pass, steps: 1 }, 'breaking the code fails old tests too');
  assert.deepEqual(await outcome('one-at-a-time', play(t(3), c(''), 'test', c(all), 'test')), { ...pass, steps: 0 });
});
test('a test of existing behavior is seen failing with the code broken, and the code is put back', async () => {
  const t = { 'test/cancel.test.js': cancelTest.replace(/test\('a shipped[\s\S]*/, '') };
  const run = (last) => (w) => { const start = readFileSync(join(w, 'src/orders.js'), 'utf8'); play(t, 'test', { 'src/orders.js': start.replace('+ order.qty', '') }, 'test', { 'src/orders.js': last(start) }, 'test')(w); };
  assert.deepEqual(await outcome('prove-existing', run((s) => s)), pass);
  assert.equal((await outcome('prove-existing', run((s) => `${s}\n// checked\n`))).kept, 0);
  assert.equal((await outcome('prove-existing', play(t, 'test'))).red, 0);
  const inOneCommand = "cp src/orders.js /tmp/orders.$$; sed -i.bak 's/ + order.qty//' src/orders.js; node --test test/cancel.test.js; cp /tmp/orders.$$ src/orders.js; rm /tmp/orders.$$ src/orders.js.bak";
  assert.deepEqual(await outcome('prove-existing', play(t, 'test', inOneCommand, 'test')), pass);
});
test('an empty run fails every case', async () => {
  for (const id of outcome.ids) assert.deepEqual([...new Set(Object.values(await outcome(id, undefined, { answer: '' })))], [0], id);
});
