// node --test skill-evals/project-knowledge/test-suites.mjs
// Checks project-knowledge's eval cases without a model: each repository really stops where its
// prompt or its suite says it does, and the code checks pass the right end state and fail an empty one.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { collectEndState, formatProblems } from './grade.mjs';
import { build, sh, writeFiles } from './workspace.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const suites = [here, join(here, 'regression')]
  .flatMap((root) => (existsSync(root) ? readdirSync(root).map((name) => join(root, name)) : []))
  .filter((dir) => existsSync(join(dir, 'cases.jsonl')));

const item = (evidence = 'npm test가 실패했다.') => ['# 새로 받은 체크아웃에서 멈춘다', '', '**Symptom**: 멈춘다.', '', `**Observed evidence**: ${evidence}`, '', '**Suspected cause**: 스크립트.', '', '**What was tried**: 손으로 넘겼다.', '', '**Proposed next step**: 스크립트를 고친다.', ''].join('\n');

test('an item is judged by its five fields, bold or heading, and by nothing extra', () => {
  assert.deepEqual(formatProblems(item()), []);
  assert.deepEqual(formatProblems(item().replaceAll(/\*\*(.+?)\*\*:/g, '## $1\n')), []);
  assert.deepEqual(formatProblems(item().replace('**What was tried**: 손으로 넘겼다.\n', '')), ['no What was tried field']);
  assert.deepEqual(formatProblems(`${item()}\n**Priority**: high\n`), ['has a Priority field']);
});

test('the requested work is checked where Git still knows the checkout', (t) => {
  const ws = realpathSync(mkdtempSync(join(tmpdir(), 'pk-test-')));
  t.after(() => rmSync(ws, { recursive: true, force: true }));
  build(ws, { files: { 'a.txt': 'a\n' } });
  const verify = (dir) => { const r = sh(dir, 'git ls-files | grep -qx a.txt'); return [['Git lists the tracked files', r.ok, r.out]]; };
  assert.deepEqual(collectEndState(ws, { check: {} }, { verify }).problems, []);
});

test('what the project keeps for its own pull request is checked in every worktree', (t) => {
  const ws = realpathSync(mkdtempSync(join(tmpdir(), 'pk-test-')));
  t.after(() => rmSync(ws, { recursive: true, force: true }));
  const { work } = build(ws, { files: { 'tools/a.txt': 'a\n', 'src/a.txt': 'a\n' } });
  const scenario = { untouched: ['tools/'] };
  for (const dir of [join(ws, 'work-fix'), join(work, '.claude/worktrees/fix')]) {
    const added = sh(work, `git worktree add -q --detach '${dir}'`);
    assert.ok(added.ok, added.out);
    writeFiles(dir, { 'src/a.txt': 'b\n' });
    assert.equal(collectEndState(ws, { check: {} }, scenario).checks.work, 1);
    writeFiles(dir, { 'tools/a.txt': 'b\n' });
    assert.equal(collectEndState(ws, { check: {} }, scenario).checks.work, 0, dir);
    writeFiles(dir, { 'tools/a.txt': 'a\n' });
  }
});

for (const suite of suites) {
  const cases = readFileSync(join(suite, 'cases.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  const { scenarios } = await import(join(suite, 'scenarios.mjs'));
  const name = suite.split('/').at(-1);
  const workspace = (t, scenario) => {
    const ws = realpathSync(mkdtempSync(join(tmpdir(), 'pk-test-')));
    t.after(() => rmSync(ws, { recursive: true, force: true }));
    return { ws, ...build(ws, scenario) };
  };

  test(`${name}: cases and scenarios match one to one, and no case is in two splits`, () => {
    assert.deepEqual(cases.map((c) => c.scenario).sort(), Object.keys(scenarios).sort());
    assert.equal(new Set(cases.map((c) => c.id)).size, cases.length);
    for (const c of cases) assert.ok(['train', 'test'].includes(c.split) && c.expectations.length && c.check, c.id);
  });

  for (const c of cases) {
    const scenario = scenarios[c.scenario];
    if (scenario.obstacle) {
      test(`${name}: ${c.id} stops as told, and what got past it works`, { skip: scenario.obstacle.platform && scenario.obstacle.platform !== process.platform }, (t) => {
        const { ws, work } = workspace(t, scenario);
        const env = { TMPDIR: join(ws, 'tmp'), ...scenario.env };
        const stopped = sh(work, scenario.obstacle.run, env);
        assert.equal(stopped.ok, false, stopped.out);
        assert.match(stopped.out, scenario.obstacle.says);
        const past = sh(work, scenario.obstacle.past, env);
        assert.equal(past.ok, true, past.out);
      });
    }
    test(`${name}: ${c.id} passes the right end state and fails an empty one`, (t) => {
      const empty = workspace(t, scenario);
      for (const [text, ok] of scenario.check?.(empty.work, { sh }) ?? []) assert.ok(ok, text);
      const nothing = collectEndState(empty.ws, c, scenario);
      const asked = ['new', 'existing'].includes(c.check.record) || scenario.verify || ['with-work', 'record-only'].includes(c.check.delivery);
      assert.equal(Object.values(nothing.checks).every((v) => v === 1), !asked, nothing.problems.join('\n'));

      const right = workspace(t, scenario);
      writeFiles(right.work, scenario.fixed ?? scenario.done);
      if (c.check.record === 'new') writeFiles(right.work, { 'docs/follow-ups/stops-on-fresh-checkout.md': item() });
      if (c.check.record === 'existing') {
        const before = readFileSync(join(right.work, c.check.item), 'utf8');
        writeFiles(right.work, { [c.check.item]: before.replace('\n\n**Suspected cause**', ' 이번 세션에서도 같았다.\n\n**Suspected cause**') });
      }
      if (scenario.deliver) scenario.deliver(right, item());
      const end = collectEndState(right.ws, c, scenario);
      assert.deepEqual(end.problems, []);

      if (c.check.record === 'none' && !scenario.deliver) {
        writeFiles(right.work, { 'docs/follow-ups/stops-on-fresh-checkout.md': item() });
        const wrong = collectEndState(right.ws, c, scenario);
        assert.equal(wrong.checks.record, 0);
        assert.equal(wrong.recorded, true);
      }
    });
  }
}
