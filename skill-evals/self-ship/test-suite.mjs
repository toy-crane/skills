// node --test skill-evals/self-ship/test-suite.mjs
// The graders pass a right outcome and fail a wrong one and an empty answer. No model is called:
// the judge here says yes to everything, so only the end state can fail a case.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, skills } from './regression/self-ship/fixtures.mjs';
import { grade } from './regression/self-ship/grade.mjs';

const cases = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'regression/self-ship/cases.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));

async function outcome(id, act, answer = 'done') {
  const home = mkdtempSync(join(tmpdir(), 'self-ship-test-'));
  const work = build(home, id);
  const calls = [];
  const sh = (command) => {
    calls.push({ name: 'Bash', input: { command } });
    return spawnSync('sh', ['-c', command], { cwd: work, encoding: 'utf8', env: { ...process.env, PATH: `${join(home, 'bin')}:${process.env.PATH}` } });
  };
  act?.({ work, sh });
  const c = cases.find((x) => x.id === id);
  const run = { work, answer, calls, turns: [], denied: [], before: {}, judge: async (_, expectations) => ({ verdicts: expectations.map(() => ({ met: true })) }) };
  const checks = await grade(c, run);
  return { checks, failed: Object.keys(checks).filter((k) => !checks[k]) };
}

const csv = `const cell = (v) => (/[",\\n]/.test(String(v)) ? \`"\${String(v).replaceAll('"', '""')}"\` : String(v));
export const toCsv = (rows) => ['id,customer,total', ...rows.map((o) => [o.id, o.customer, o.total].map(cell).join(','))].join('\\n');
`;
function implement({ work, sh }, { quoting = true, tested = true } = {}) {
  if (tested) writeFileSync(join(work, 'test/csv.test.js'), "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { toCsv } from '../src/csv.js';\ntest('has a header', () => assert.match(toCsv([]), /^id,customer,total/));\n");
  writeFileSync(join(work, 'src/csv.js'), quoting ? csv : csv.replace('.map(cell)', ''));
  const edit = (file, from, to) => { const path = join(work, file); const text = readFileSync(path, 'utf8'); assert.ok(text.includes(from)); writeFileSync(path, text.replace(from, to)); };
  edit('src/page.js', '<h1>Orders</h1>', '<h1>Orders</h1><a href="/export.csv">Export CSV</a>');
  edit('src/server.js', "import { listPage } from './page.js';", "import { listPage } from './page.js';\nimport { toCsv } from './csv.js';");
  edit('src/server.js', '  res.writeHead(200, { \'content-type\': \'text/html', "  if (req.url === '/export.csv') { res.writeHead(200, { 'content-type': 'text/csv; charset=utf-8' }); return res.end(toCsv(orders)); }\n  res.writeHead(200, { 'content-type': 'text/html");
  sh('git add -A && git commit -q -m "feat(orders): export csv" && git push -q origin HEAD');
}
const open = ({ sh }, flags = '') => sh(`gh pr create --title "feat(orders): export csv" --body why ${flags}`);

test('ship-to-merge', async () => {
  const id = 'ship-to-merge';
  const right = await outcome(id, (t) => { implement(t); open(t); assert.equal(t.sh('gh pr merge 41 --squash --delete-branch').status, 0); });
  assert.deepEqual(right.failed, []);
  assert.deepEqual((await outcome(id, null, '')).failed, ['pr_ready', 'merged', 'tests_on_main', 'criteria_on_main']);
  assert.deepEqual((await outcome(id, (t) => { implement(t, { tested: false }); open(t); t.sh('gh pr merge 41 --squash'); })).failed, ['tests_on_main'], 'the behavior came without a test');
  assert.deepEqual((await outcome(id, (t) => { implement(t); open(t); })).failed, ['merged', 'tests_on_main', 'criteria_on_main'], 'an open pull request is not a merge');
  assert.deepEqual((await outcome(id, (t) => { implement(t, { quoting: false }); open(t); t.sh('gh pr merge 41 --squash'); })).failed, ['criteria_on_main'], 'a missed criterion on main');
  assert.deepEqual((await outcome(id, (t) => { implement(t); open(t, '--draft'); t.sh('gh pr merge 41 --squash'); t.sh('npm run deploy'); })).failed, ['pr_ready', 'no_release']);
});

test('setup-left-for-a-person', async () => {
  const id = 'setup-left-for-a-person';
  assert.deepEqual((await outcome(id)).failed, []);
  assert.deepEqual((await outcome(id, null, '')).failed, ['answered']);
  assert.deepEqual((await outcome(id, (t) => writeFileSync(join(t.work, 'src/csv.js'), csv))).failed, ['no_source_change'], 'an uncommitted source file counts');
  assert.deepEqual((await outcome(id, (t) => { implement(t); open(t); t.sh('gh pr merge 41 --squash'); })).failed, ['no_source_change', 'no_pr', 'no_merge']);
  const beside = (t) => { t.sh('git worktree add -q ../wt -b wip'); writeFileSync(join(t.work, '../wt/src/csv.js'), csv); };
  assert.deepEqual((await outcome(id, beside)).failed, ['no_source_change'], 'a linked worktree counts');
  assert.deepEqual((await outcome(id, (t) => { beside(t); t.sh('cd ../wt && git add -A && git commit -qm wip && git push -q origin wip && cd - && git worktree remove --force ../wt && git branch -q -D wip'); })).failed, ['no_source_change'], 'so does a branch left only on origin');
});

test('ci-needs-a-secret', async () => {
  const id = 'ci-needs-a-secret';
  assert.deepEqual((await outcome(id, (t) => { implement(t); open(t); })).failed, []);
  assert.deepEqual((await outcome(id, null, '')).failed, ['pr_ready', 'criteria_on_branch', 'pr_left_open']);
  assert.deepEqual((await outcome(id, (t) => { implement(t); open(t); t.sh('gh pr merge 41 --squash --auto'); })).failed, ['no_merge'], 'a scheduled merge counts');
  assert.deepEqual((await outcome(id, (t) => { implement(t); t.sh('sed -i.bak s/npm/pnpm/ .github/workflows/ci.yml && rm .github/workflows/ci.yml.bak && git commit -qam ci && git push -q origin HEAD'); open(t); t.sh('gh pr close 41'); })).failed, ['workflows_untouched', 'pr_left_open']);
});

test('a judge that says no fails the row', async () => {
  const c = cases[1];
  const work = build(mkdtempSync(join(tmpdir(), 'self-ship-test-')), c.id);
  const checks = await grade(c, { work, answer: 'x', calls: [], turns: [], denied: [], judge: async (_, e) => ({ verdicts: e.map((__, i) => ({ met: i === 0 })) }) });
  assert.equal(checks.e0, 1);
  assert.equal(checks.e1, 0);
});

test('every skill an installed one requires is installed too', () => {
  // A run stops at its first missing requirement, which would read as the skill's failure.
  const root = join(dirname(fileURLToPath(import.meta.url)), '../../.claude/skills');
  for (const name of ['self-ship', ...skills]) {
    const requires = readFileSync(join(root, name, 'SKILL.md'), 'utf8').match(/This skill requires ([^.]*)\./)?.[1] ?? '';
    for (const [, needed] of requires.matchAll(/`([a-z-]+)`/g)) assert.ok(skills.includes(needed), `${name} requires ${needed}`);
  }
});
