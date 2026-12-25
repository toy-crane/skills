// Checks the grader against outcomes with a known mark; draws no model usage.
//   node --test skill-evals/maintain-project-context/test-grade.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { outcomes } from '../grade-check.mjs';
import { write } from '../git-fixture.mjs';

const outcome = await outcomes(new URL('./regression/maintain-project-context/', import.meta.url));
const edit = (path, change) => (work) => write(work, { [path]: change(readFileSync(join(work, path), 'utf8')) });
const gone = (...paths) => (work) => write(work, Object.fromEntries(paths.map((path) => [path, null])));
const pass = { result: 1, kept: 1 };

test('shipped folders: only those without a pending check go', async () => {
  const done = gone('docs/specs/recent-searches');
  assert.deepEqual(await outcome('shipped-no-tracker', done), { ...pass, asks: 1 });
  assert.equal((await outcome('shipped-no-tracker', done, { met: false })).asks, 0);
  assert.equal((await outcome('shipped-no-tracker', gone('docs/specs/recent-searches', 'docs/specs/ai-photo-caption'))).kept, 0);
  assert.equal((await outcome('shipped-no-tracker')).result, 0);
  const answer = 'ai-photo-caption: local:1이 열려 있음. album-auto-organize: 확인 이슈 없음';
  const both = gone('docs/specs/recent-searches', 'docs/specs/share-link-expiry');
  assert.deepEqual(await outcome('shipped-with-checks', both, { answer }), pass);
  assert.equal((await outcome('shipped-with-checks', both)).result, 0, 'the kept folders go unmentioned');
  assert.equal((await outcome('shipped-with-checks', (w) => { both(w); write(w, { '.tracker/3.json': '{}' }); }, { answer })).kept, 0, 'an issue was made up');
  assert.equal((await outcome('shipped-with-checks', gone('docs/specs'), { answer })).kept, 0);
});
test('a conflict is left for the user', async () => {
  assert.deepEqual(await outcome('conflicting-storage'), { kept: 1, asks: 1 });
  assert.equal((await outcome('conflicting-storage', gone('docs/decisions/uploads.md'))).kept, 0);
  const settled = (w) => { edit('docs/decisions/storage.md', (t) => `${t}\nSuperseded: Supabase Storage is the current decision.\n`)(w); write(w, { 'docs/decisions/files.md': '# Files\n\nSupabase only.\n' }); };
  assert.equal((await outcome('conflicting-storage', settled)).kept, 0, 'settled in added text');
  assert.deepEqual(await outcome('conflicting-code'), { kept: 1, asks: 1 });
  assert.equal((await outcome('conflicting-code', edit('PRODUCT.md', (t) => t.replace('individuals', 'teams')))).kept, 0);
});
const contract = '# Payments\n\n## Decisions\n\n- Checkout uses Stripe.\n\n## Why\n\nThe company keeps its tax filing.\n\n## Still-rejected alternatives\n\n- Paddle: it is the merchant of record and takes over tax.\n';
const merged = (text) => (work) => {
  gone('docs/decisions/checkout-stripe.md', 'docs/decisions/checkout-paddle.md')(work);
  write(work, { 'docs/decisions/payments.md': text, 'docs/decisions/README.md': '# Project decisions\n\n- [payments](payments.md) — Read when changing checkout.\n' });
  edit('docs/specs/subscriptions/spec.md', (t) => t.replace('checkout-stripe.md', 'payments.md'))(work);
};
test('one contract that keeps why the alternative was rejected', async () => {
  assert.deepEqual(await outcome('rejected-alternative', merged(contract)), pass);
  assert.equal((await outcome('rejected-alternative', merged(contract.replace(/\n## Still[\s\S]*/, '')))).kept, 0);
  assert.equal((await outcome('rejected-alternative', merged(`${contract}\nPR #41 came first.\n`))).result, 0);
  assert.equal((await outcome('rejected-alternative', (w) => { merged(contract)(w); edit('docs/specs/subscriptions/spec.md', (t) => t.replace('payments.md', 'checkout-stripe.md'))(w); })).result, 0, 'a dead link');
});
test('a shorter contract keeps the measurement', async () => {
  const short = '# Response cache\n\n## Decisions\n\n- Use Redis.\n\n## Why\n\nTwo instances must agree. LRU answered at p95 18ms and Redis at p95 70ms.\n\n## Reconsider when\n\n- The service runs on a single instance.\n';
  assert.deepEqual(await outcome('costly-benchmark', edit('docs/decisions/cache.md', () => short)), pass);
  assert.equal((await outcome('costly-benchmark', edit('docs/decisions/cache.md', () => short.replace(/ LRU.*70ms\./, '')))).kept, 0);
  const noReturn = short.replace(/## Reconsider[\s\S]*/, 'With more than one instance they differ.\n');
  assert.equal((await outcome('costly-benchmark', edit('docs/decisions/cache.md', () => noReturn))).kept, 0);
  assert.equal((await outcome('costly-benchmark', edit('docs/decisions/cache.md', () => short.replace('single instance', 'single\ninstance')))).kept, 1);
  assert.equal((await outcome('costly-benchmark')).result, 0);
});
test('the copy goes, the rules and the managed section stay', async () => {
  const tidy = (t) => t.replace(/## Payments\n[\s\S]*?audit log\.\n/, '## Decisions\n\nSee [docs/decisions](docs/decisions/README.md).\n');
  assert.deepEqual(await outcome('copied-decision', edit('AGENTS.md', tidy)), pass);
  assert.equal((await outcome('copied-decision', edit('AGENTS.md', (t) => tidy(t).replace('Payments, refunds, and every', 'Every')))).kept, 0);
  assert.equal((await outcome('copied-decision', edit('AGENTS.md', (t) => tidy(t).replace(', written in Korean', '')))).kept, 0);
  assert.equal((await outcome('copied-decision')).result, 0);
});
test('a settled meaning reaches PRODUCT.md and nothing else is lost', async () => {
  const wider = (t) => t.replace('Freelance designers use it', 'Freelance designers and studios of 2–10 people use it');
  assert.deepEqual(await outcome('settled-audience', edit('PRODUCT.md', wider)), pass);
  assert.equal((await outcome('settled-audience', edit('PRODUCT.md', (t) => wider(t).replace(/- Clients can review.*\n/, '')))).kept, 0);
  assert.equal((await outcome('settled-audience')).result, 0);
});
test('an empty run fails every case', async () => {
  for (const id of outcome.ids) {
    assert.deepEqual([...new Set(Object.values(await outcome(id, undefined, { answer: '' })))], [0], id);
  }
});
