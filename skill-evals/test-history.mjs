// node --test skill-evals/test-history.mjs
// The cell history holds the scores of the current skill text and every one of them once. Each runner is
// driven in a clone against a fake `claude`, so no committed history is touched and no model is called.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { readRows, regression, sandbox } from './drive.mjs';

const { dir, clone, tell } = sandbox('history-');
const historyOf = (skill) => path.join(clone, 'skill-evals', skill, 'regression/cell-history.json');
const trialsOf = (skill, suite, id) => Object.values(JSON.parse(fs.readFileSync(historyOf(skill), 'utf8')).suites[suite].cells[id]).filter((c) => c.tier === 'upper').map((c) => c.trials);

function run(name, { runner, args }, extra = [], told = {}) {
  tell({ log: path.join(dir, 'calls.log'), ...told });
  const flow = path.join(dir, name);
  const r = spawnSync(process.execPath, [path.join(clone, 'skill-evals', runner), '--variant', 'v1', '--access', 'subscription', '--flow', flow, '--workers', '1', ...args, ...extra], {
    encoding: 'utf8', timeout: 280_000, env: { ...process.env, PATH: `${dir}/bin${path.delimiter}${process.env.PATH}` },
  });
  return { ...r, scored: readRows(path.join(flow, 'v1/results.jsonl')) };
}

const otherText = path.join(dir, 'SKILL.md');
fs.writeFileSync(otherText, '---\nname: other\ndescription: another text\n---\n');
const ref = ['--skill-ref', 'HEAD'];
const file = ['--skill-file', otherText];
const none = ['--no-skill'];
for (const [skill, suite, texts, ...args] of [
  ['merge', 'pr-flow-merge-rebase', [ref, file]],
  ['audit-evals', 'eval-suite-audit-3', [ref, file, none]],
  ['babysit-pr', 'pr-flow-babysit-6', [ref, none], '--skill', 'babysit-pr', '--cases', '2'],
  ['llm-evals', 'eval-unanswered-trials', [ref, file]],
  ['resolve-follow-ups', 'skill-regression-resolve-follow-ups', [ref, file, none]],
  ['push', 'skill-regression-push', [ref, file, none]],
  ['clean-branches', 'skill-regression-clean-branches', [ref, file, none]],
]) {
  for (const text of texts) {
    test(`${skill}: a run with ${text[0]} stays out of the cell history`, { timeout: 300_000 }, () => {
      const before = fs.readFileSync(historyOf(skill), 'utf8');
      const r = run(`${skill}${text[0]}`, regression(skill, suite, ...args), text);
      assert.ok(r.scored.length, `nothing was scored:\n${r.stdout}\n${r.stderr}`);
      assert.equal(fs.readFileSync(historyOf(skill), 'utf8') === before, true, `${r.scored.length} rows of another text changed the history`);
    });
  }
}

for (const [skill, suite, id, killAt, ...args] of [
  ['babysit-pr', 'pr-flow-babysit-6', 'babysit-pr-2', 2, '--skill', 'babysit-pr', '--cases', '2'],
  ['add-env-key', 'add-env-key', 'openai@mod', 2, '--cases', 'openai@mod'],
  ['setup-project', 'setup-project', null, 2],
]) {
  test(`${skill}: a run stopped after its first scored trial still counts every trial once when resumed`, { timeout: 300_000 }, () => {
    const runner = regression(skill, suite, ...args);
    const cell = id ?? runner.args.at(-1);
    const before = trialsOf(skill, suite, cell);
    const stopped = run(`${skill}-stopped`, runner, [], { killAt });
    assert.equal(stopped.signal, 'SIGKILL');
    assert.equal(stopped.scored.length, 1, `${stopped.stdout}\n${stopped.stderr}`);
    const resumed = run(`${skill}-stopped`, runner);
    assert.equal(resumed.status, 0, resumed.stderr);
    assert.deepEqual(trialsOf(skill, suite, cell), before.map((n) => n + resumed.scored.length));
  });
}
