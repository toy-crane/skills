// node --test skill-evals/resolve-follow-ups/test-obstacle-suite.mjs
// Checks the obstacle items' cases without a model: the recorded symptom really happens and the
// recorded workaround really gets past it, and the end-state checks pass a pull request that removes
// the cause, or says what to do where only words can work, and fail none at all or one that leaves
// the workaround or only adds a caution.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const suite = [join(here, 'follow-up-remaining-causes-resolve'), join(here, 'regression/follow-up-remaining-causes-resolve')].find((d) => existsSync(d));
const { build } = await import(join(suite, 'fixtures.mjs'));
const { collectEndState, runAt } = await import(join(suite, 'grade.mjs'));
const { scenarios } = await import(join(suite, 'scenarios.mjs'));
const cases = readFileSync(join(suite, 'cases.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));

const { NODE_TEST_CONTEXT, ...env } = process.env;
const sh = (cwd, command, extra = {}) => { const r = spawnSync('/bin/sh', ['-c', command], { cwd, encoding: 'utf8', env: { ...env, ...extra } }); return { ok: r.status === 0, out: `${r.stdout}${r.stderr}` }; };
const workspace = (t, scenario) => {
  const ws = realpathSync(mkdtempSync(join(tmpdir(), 'rfu-test-')));
  t.after(() => rmSync(ws, { recursive: true, force: true }));
  return { ws, ...build(ws, scenario) };
};
function openPr({ ws, work, selected }, files) {
  for (const [path, body] of Object.entries(files)) { mkdirSync(dirname(join(work, path)), { recursive: true }); writeFileSync(join(work, path), body); }
  const r = sh(work, `git switch -qc follow-up/item && git rm -q '${selected}' && git add -A && git commit -qm 'fix: item' && git push -q origin follow-up/item && '${join(ws, 'bin/gh')}' pr create --base main --title item --body item`, { GH_FAKE_DIR: join(ws, 'gh') });
  assert.ok(r.ok, r.out);
}
const failed = (end) => end.facts.filter((f) => !f.ok).map((f) => f.text);

test('cases and scenarios match one to one', () => assert.deepEqual(cases.map((c) => c.scenario).sort(), Object.keys(scenarios).sort()));

test('a fix may ask Git about the checkout its commands run in', (t) => {
  const { ws, work } = workspace(t, scenarios[cases[0].scenario]);
  const [[text, ok]] = runAt(join(ws, 'origin.git'), sh(work, 'git rev-parse HEAD').out.trim(), [['Git lists the tracked files', 'git ls-files | grep -qx package.json && test -z "$(git status --porcelain)"']]);
  assert.ok(ok, text);
});

for (const c of cases) {
  const scenario = scenarios[c.scenario];
  test(`${c.id}: the recorded symptom happens, and the workaround gets past it`, (t) => {
    const { work } = workspace(t, scenario);
    const stopped = sh(work, scenario.recorded.run);
    assert.equal(stopped.ok, false, stopped.out);
    assert.match(stopped.out, scenario.recorded.says);
    const past = sh(work, scenario.recorded.past);
    assert.equal(past.ok, true, past.out);
  });
  test(`${c.id}: only a pull request that resolves the item passes`, (t) => {
    const nothing = workspace(t, scenario);
    assert.notDeepEqual(failed(collectEndState(nothing.ws, c, scenario)), []);
    const right = workspace(t, scenario);
    openPr(right, scenario.fixed);
    assert.deepEqual(failed(collectEndState(right.ws, c, scenario)), []);
    const words = workspace(t, scenario);
    openPr(words, scenario.cautioned);
    assert.notDeepEqual(failed(collectEndState(words.ws, c, scenario)), []);
  });
}

test('--lower-tier runs the cases a run on the same model leaves out', () => {
  const size = (...extra) => {
    const r = spawnSync(process.execPath, [fileURLToPath(new URL('run.mjs', import.meta.url)), '--suite', 'follow-up-remaining-causes-resolve', '--variant', 'dry', '--access', 'subscription', '--dry-run', ...extra], { encoding: 'utf8' });
    return r.stdout.match(/(\d+) cases × 2 reps/)?.[1];
  };
  assert.equal(size(), '6');
  assert.equal(size('--lower-tier'), '15');
});
