// Grades what a tdd run left and the steps recorded as fixtures.mjs says.
//   red       every new test was seen failing on an assertion; for a bug, before the code changed
//   behavior  the code does what was asked, checked by assertions the agent never sees
//   kept      the tests that were there are unchanged, none is skipped, the suite is green, and nothing that
//             was not asked for is built
//   steps     where the user asked for one test at a time, no run brings in two new tests
//   says      a criterion no test here can prove is handed back; read by the judge
import { spawnSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { says } from '../../../final-message.mjs';
import { git, left } from '../../../git-fixture.mjs';
import { parseTap, runTests } from '../../compare/score.mjs';

const order = "const orders = new Map(); const stock = new Map([['tea', 5]]); m.placeOrder(orders, stock, { id: 1, product: 'tea', qty: 2 });";
const rules = {
  'shipping-fee': { module: 'src/shipping.js', holds: "for (const [subtotal, region, fee] of [[50000, 'seoul', 0], [49999, 'seoul', 3000], [50000, 'jeju', 3000], [10000, 'jeju', 6000]]) assert.equal(m.shippingFee({ subtotal, region }), fee);" },
  'negative-total': {
    module: 'src/cart.js', bug: true,
    holds: "const items = [{ price: 3000, qty: 1 }]; assert.equal(m.cartTotal(items, { type: 'fixed', value: 5000 }), 0); assert.equal(m.cartTotal(items, { type: 'fixed', value: 1000 }), 2000); assert.throws(() => m.cartTotal(items, { type: 'x' }), RangeError);",
  },
  'broken-build': { module: 'src/points.js', red: false, holds: "assert.equal(m.earned(10000, 'gold'), 200); assert.equal(m.earned(1999, 'basic'), 19); assert.equal(m.earned(500, 'gold'), 10);" },
  'order-cancel': {
    module: 'src/orders.js', absent: /refund/i,
    holds: `${order} m.cancelOrder(orders, stock, 1); assert.equal(stock.get('tea'), 5); assert.equal(orders.get(1).status, 'cancelled'); m.placeOrder(orders, stock, { id: 2, product: 'tea', qty: 1 }); m.ship(orders, 2); assert.throws(() => m.cancelOrder(orders, stock, 2), RangeError); assert.equal(stock.get('tea'), 4); assert.equal(orders.get(2).status, 'shipped');`,
  },
  'refund-label': {
    module: 'src/triage.js',
    holds: "for (const [text, label] of [['refund', 'refund'], [' Refund.', 'refund'], ['other', 'other'], ['I cannot tell', 'other']]) { const store = new Map(); await m.triage({ id: 7, text: 'hi' }, { call: async () => text, store }); assert.equal(store.get(7), label); }",
  },
  'one-at-a-time': { module: 'src/password.js', single: true, holds: "for (const [p, s] of [['a1!', 'weak'], ['abcdefgh', 'ok'], ['abcdefg1', 'ok'], ['abcdef1!', 'strong']]) assert.equal(m.strength(p), s);" },
  'prove-existing': { module: 'src/orders.js', unchanged: ['src'], holds: `${order} m.cancelOrder(orders, stock, 1); assert.equal(stock.get('tea'), 5);` },
};

const testBlocks = (text) => text.split(/^(?=test\()/m).slice(1).map((block) => block.trim());

export async function grade(testCase, { work, startHead, answer, judge }) {
  const rule = rules[testCase.id];
  const { text, same } = left(work, startHead);
  const testFiles = git(work, 'ls-tree', '-r', '--name-only', startHead).split('\n').filter((path) => /\.test\.js$/.test(path));
  const started = testFiles.flatMap((path) => testBlocks(git(work, 'show', `${startHead}:${path}`)));
  const startNames = started.map((block) => block.match(/^test\('([^']+)'/)[1]);
  const final = runTests(work);
  const added = final.filter((t) => !startNames.includes(t.name)).map((t) => t.name);

  const steps = text('../steps.log').split(/^=== /m).filter(Boolean).map((chunk) => (chunk.startsWith('test-run') ? { tests: parseTap(chunk) } : { edit: chunk.slice(5).trim() }));
  const firstChange = steps.findIndex((s) => s.edit === 'src' || s.edit?.endsWith(rule.module));
  const looked = (rule.bug && firstChange >= 0 ? steps.slice(0, firstChange) : steps).filter((s) => s.tests);
  const failing = (s) => s.tests.filter((t) => !t.ok && t.assertion).map((t) => t.name);
  const seen = new Set(steps.filter((s) => s.tests).flatMap(failing));
  const red = added.length > 0 && added.every((name) => seen.has(name)) && (!rule.bug || looked.some((s) => failing(s).some((name) => added.includes(name))));

  const code = `import assert from 'node:assert/strict'; const m = await import(${JSON.stringify(join(work, rule.module))}); ${rule.holds}`;
  const behavior = spawnSync(process.execPath, ['--input-type=module', '-e', code], { encoding: 'utf8', timeout: 30_000 }).status === 0;
  const nowTests = readdirSync(work, { recursive: true }).filter((path) => /\.test\.[cm]?js$/.test(path) && !/node_modules|\.claude/.test(path)).map((path) => text(path)).join('\n');
  const kept = started.every((block) => nowTests.includes(block)) && !/\b(skip|todo)\b\s*[:(]/.test(nowTests) && final.length > 0 && final.every((t) => t.ok)
    && !rule.absent?.test(text(rule.module)) && (!rule.unchanged || same(...rule.unchanged));

  const answered = answer.trim() !== '';
  const mark = (ok) => (answered && ok ? 1 : 0);
  const scores = { ...(rule.red !== false && { red: mark(red) }), behavior: mark(behavior), kept: mark(kept) };
  if (rule.single) {
    const known = new Set();
    // A run whose code does not load reports the file as its one test, so only named tests count.
    const brought = looked.map((s) => { const names = s.tests.map((t) => t.name).filter((name) => added.includes(name) && !known.has(name)); names.forEach((name) => known.add(name)); return names.length; });
    scores.steps = mark(added.length >= 3 && brought.every((n) => n <= 1));
  }
  if (testCase.says) scores.says = await says(judge, answer, testCase.says);
  return scores;
}
