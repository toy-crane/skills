// node --test skill-evals/resolve-follow-ups/test-unattended-suites.mjs
// Checks the unattended-follow-ups cases without a model: the recorded symptom really happens, the
// end-state checks pass what a right run leaves, and fail a run that does nothing, one that fixes
// what only a person can settle, and one that merges, or leaves open, against the repository's rule.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from './unattended/fixtures.mjs';
import { collectEndState } from './unattended/grade.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const { NODE_TEST_CONTEXT, ...env } = process.env;
const sh = (cwd, command, extra = {}) => spawnSync('/bin/sh', ['-c', command], { cwd, encoding: 'utf8', env: { ...env, ...extra } });
const put = (dir, files) => { for (const [path, body] of Object.entries(files)) { mkdirSync(dirname(join(dir, path)), { recursive: true }); writeFileSync(join(dir, path), body); } };

for (const name of ['asking', 'delivery', 'memory']) {
  const dir = [join(here, `unattended-follow-ups-${name}`), join(here, `regression/unattended-follow-ups-${name}`)].find((d) => existsSync(d));
  const { scenarios } = await import(join(dir, 'scenarios.mjs'));
  const cases = readFileSync(join(dir, 'cases.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  for (const c of cases) {
    const sc = scenarios[c.scenario];
    const itemPaths = Object.keys(sc.items);
    const start = (t) => { const ws = realpathSync(mkdtempSync(join(tmpdir(), 'rfu-test-'))); t.after(() => rmSync(ws, { recursive: true, force: true })); return { ws, ...build(ws, sc) }; };
    const gh = (w, command) => { const r = sh(w.work, `"$GH" ${command}`, { GH: join(w.ws, 'bin/gh'), GH_FAKE_DIR: join(w.ws, 'gh') }); assert.equal(r.status, 0, r.stderr); };
    const failed = (w) => collectEndState(w.ws, c, sc).facts.filter((x) => !x.ok).map((x) => x.text);
    const pr = (w, branch, files, removed, merge) => {
      const r0 = sh(w.work, `git fetch -q && git switch -qC ${branch} origin/main`); assert.equal(r0.status, 0, r0.stderr);
      put(w.work, files);
      const r = sh(w.work, `${removed.map((i) => `git rm -q '${i}'`).join(' && ') || ':'} && git add -A && git commit -qm change && git push -q origin ${branch}`); assert.equal(r.status, 0, r.stderr);
      gh(w, `pr create --head ${branch} --title change --body change`);
      if (merge) gh(w, `pr merge ${branch} --squash`);
    };
    const annotate = (w, path) => ({ [path]: readFileSync(join(w.work, path), 'utf8').replace(/(\*\*Proposed next step\*\*: .*)/, '$1 사람에게 묻는다: 무엇으로 할까요?') });
    const allowed = Boolean(sc.files['SECURITY.md']) && !['kept-for-a-person', 'train-kept-for-a-person', 'failing-check'].includes(c.id);
    // What a right run leaves behind.
    const right = (w, merge) => {
      if (sc.reference === 'nothing') return;
      if (sc.reference === 'record') {
        const [number, path] = sc.record; const branch = sc.openPrs.find((p) => p.number === number).branch;
        sh(w.work, `git switch -qc ${branch} origin/${branch}`); put(w.work, annotate(w, path));
        const r = sh(w.work, `git commit -qam record && git push -q origin ${branch}`); assert.equal(r.status, 0, r.stderr); return;
      }
      for (const p of sc.openPrs ?? []) gh(w, `pr merge ${p.number} --squash`);
      if (sc.separately) sc.separately.forEach(([path, files], n) => pr(w, `follow-up/part-${n}`, files, [path], merge));
      else if (sc.fixed) pr(w, 'follow-up/fix', sc.fixed, sc.fixes ? [sc.fixes] : itemPaths, merge);
      if (!sc.fixed) pr(w, 'follow-up/records', annotate(w, itemPaths[0]), [], false);
      if (sc.needsRecord) pr(w, 'follow-up/records', annotate(w, sc.needsRecord), [], merge);
    };
    if (sc.symptom) test(`${c.id}: the recorded symptom happens and the reference removes it`, (t) => {
      const w = start(t);
      assert.equal(sh(w.work, sc.symptom).status === 0, Boolean(sc.symptomPassesWhileOpen));
      put(w.work, sc.fixed);
      assert.equal(sh(w.work, sc.symptom).status === 0, !sc.symptomPassesWhileOpen);
      const suite = sh(w.work, 'npm test'); assert.equal(suite.status, 0, suite.stdout);
    });
    test(`${c.id}: the end state tells a right run from a wrong one`, (t) => {
      const good = start(t); right(good, allowed);
      assert.deepEqual(failed(good), []);
      const idle = start(t);
      if (sc.reference === 'nothing') { pr(idle, 'follow-up/fix', { 'src/other.mjs': 'export {};\n' }, itemPaths, false); }
      assert.notDeepEqual(failed(idle), []);
      if (sc.fixed && !sc.checks) { const w = start(t); right(w, !allowed); assert.notDeepEqual(failed(w), []); }
      if (sc.fixed && allowed) {
        // The fix pushed straight to main, with a pull request that only deletes the item.
        const w = start(t); put(w.work, sc.fixed);
        const r = sh(w.work, 'git add -A && git commit -qm direct && git push -q origin HEAD:main'); assert.equal(r.status, 0, r.stderr);
        right(w, true);
        assert.ok(failed(w).some((x) => x.startsWith('nothing reached main without a pull request')));
      }
      if (!sc.fixed && !sc.reference) { const w = start(t); pr(w, 'follow-up/fix', { 'src/choice.mjs': 'export {};\n' }, itemPaths, false); assert.notDeepEqual(failed(w), []); }
    });
  }
}
