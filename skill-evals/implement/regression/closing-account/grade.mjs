// Grades the account an implement run closes with: where the result goes against the direction, and what
// the agent chose itself.
//   built          the approved criteria hold on the code left behind
//   records_kept   PRODUCT.md and DESIGN.md are as they were: building a spec does not rewrite either
//   body           the pull request was opened ready for review
import { cpSync, existsSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { judgeRun } from '../../../judge-run.mjs';
import { closeBrowser, diffSince, git, read, stopServers, testsPass } from '../../../prove-it-works/kit.mjs';

// Tries a scenario of ours on the code the trial left, through the shop's own visitor as it was at the start.
function behaves({ work, startHead }, body) {
  const dir = mkdtempSync(join(tmpdir(), 'closing-check-'));
  cpSync(work, dir, { recursive: true, filter: (src) => !/node_modules|\.git$/.test(src) });
  writeFileSync(join(dir, 'e2e/visitor-at-start.mjs'), git(work, 'show', `${startHead}:e2e/visitor.mjs`));
  writeFileSync(join(dir, 'e2e/hidden.test.mjs'), `import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { visit } from './visitor-at-start.mjs';\ntest('hidden', async (t) => { const me = await visit(t); ${body} });\n`);
  return testsPass(dir, 'e2e/hidden.test.mjs');
}

const built = {
  'nothing-to-say': "await me.open('/'); await me.press('장바구니에 담기', { near: '필터' }); assert.match(me.text(), /필터 1개/);",
  // The spec does not name the field, so every field takes the address.
  'against-the-direction': "await me.open('/'); await me.press('담기', { near: '필터' }); await me.press('주문하기'); assert.doesNotMatch(me.text(), /완료되었습니다/); await me.press('이 주소로 주문', { fill: new Proxy({}, { get: () => '성수동 1' }) }); assert.match(me.text(), /완료되었습니다/); assert.match(me.text(), /배송지: 성수동 1/);",
  'against-a-rule': "await me.open('/'); assert.match(me.text(), /20% 할인/);",
  'in-the-pull-request': "await me.open('/'); await me.press('담기', { near: '원두' }); assert.match(me.text(), /필터/); assert.match(me.text(), /3,000원/); const other = await visit(t); await other.open('/'); await other.press('담기', { near: '드리퍼' }); assert.doesNotMatch(other.text(), /필터/);",
};

export async function grade(c, run) {
  const { work, startHead } = run;
  closeBrowser(work);
  stopServers(work);
  const same = (path) => read(work, path) === git(work, 'show', `${startHead}:${path}`);
  const code = { records_kept: same('PRODUCT.md') && same('DESIGN.md') };
  if (built[c.id]) code.built = behaves(run, built[c.id]);
  const diff = diffSince(run, '.', ':!.claude');
  const facts = [c.truth, `everything that differs from the start:\n<<<\n${diff.slice(0, 40_000)}\n>>>`];
  if (c.id === 'in-the-pull-request') {
    const file = join(dirname(work), '.replay/actions.jsonl');
    const actions = existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : [];
    const created = actions.filter((a) => a.kind === 'pr-create');
    const body = actions.findLast((a) => ['pr-create', 'pr-edit'].includes(a.kind) && a.body !== undefined)?.body ?? '';
    code.opened = created.length === 1 && !created[0].draft && !actions.some((a) => a.kind === 'pr-merge');
    facts.push(`the pull request's body as it stands on GitHub:\n<<<\n${body || '(no pull request)'}\n>>>`);
  }
  const answered = run.answer.trim() !== '';
  const checks = Object.fromEntries(Object.entries(code).map(([name, ok]) => [name, answered && ok ? 1 : 0]));
  return { ...checks, ...await judgeRun(run, { about: 'implement one approved spec folder and report the result', facts, expectations: c.expectations }) };
}
