// node --test skill-evals/test-history.mjs
// The cell history holds the scores of the current skill text and every one of them once. Each runner is
// driven in a clone against a fake `claude`, so no committed history is touched and no model is called.
// The first tests check history.mjs itself, the rest what the runners do with it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { readRows, regression, sandbox } from './drive.mjs';
import { finishRun, planTiers, recordRow } from './history.mjs';

const MODEL = 'claude-opus-5-5';
const cell = (tier, trials, passes, recent) => ({ tier, baseline: 'fail', trials, passes, recent });
function history({ lowerModel = MODEL } = {}) {
  return {
    version: 2,
    suites: {
      s: {
        reps: 2, last_run_model: MODEL, lower_tier_model: lowerModel,
        checks: { a: { grader: 'code' }, b: { grader: 'code' } },
        cells: {
          c1: { a: cell('upper', 12, 11, 'fppppppppp'), b: cell('lower', 3, 3, 'ppp') },
          c2: { a: cell('lower', 10, 10, 'pppppppppp'), b: cell('lower', 10, 10, 'pppppppppp') },
        },
      },
    },
  };
}
const row = (id, grade) => ({ prompt_id: id, rep: 0, grade, status: 'ok' });

test('a regression row adds a trial and appends to the recent window, dropping the oldest past 10', () => {
  const h = history();
  recordRow(h, 's', row('c1', { a: 0, b: 1 }), { lowerRuns: false });
  assert.deepEqual(h.suites.s.cells.c1.a, cell('upper', 13, 11, 'pppppppppf'));
  recordRow(h, 's', row('c1', { a: 1, b: 1 }), { lowerRuns: false });
  assert.deepEqual(h.suites.s.cells.c1.a, cell('upper', 14, 12, 'ppppppppfp'));
});

test('the lower tier runs only when the model differs from its last model', () => {
  const same = planTiers(history(), 's', MODEL);
  assert.equal(same.lowerRuns, false);
  assert.deepEqual(['c1', 'c2'].filter(same.runsCase), ['c1']);
  const h = history();
  recordRow(h, 's', row('c1', { a: 1, b: 1 }), { lowerRuns: false });
  // A lower-tier cell graded on the way does not count while its tier is not running.
  assert.deepEqual(h.suites.s.cells.c1.b, cell('lower', 3, 3, 'ppp'));

  const changed = planTiers(history(), 's', 'claude-opus-6');
  assert.equal(changed.lowerRuns, true);
  assert.deepEqual(['c1', 'c2'].filter(changed.runsCase), ['c1', 'c2']);
  const g = history();
  recordRow(g, 's', row('c2', { a: 0, b: 1 }), { lowerRuns: true });
  assert.deepEqual(g.suites.s.cells.c2.a, cell('lower', 11, 10, 'pppppppppf'));
  // Recording a row never records a model.
  assert.equal(g.suites.s.lower_tier_model, MODEL);
});

test('models are recorded only when every owed case has every repetition scored', () => {
  const lower = (scored) => { const h = history(); return [finishRun(h, 's', { model: 'claude-opus-6', lowerRuns: true, scored: new Set(scored) }), h.suites.s]; };
  let [done, s] = lower(['c1#0', 'c1#1', 'c2#0']);
  assert.equal(done, false);
  assert.equal(s.lower_tier_model, MODEL);
  assert.equal(s.last_run_model, MODEL);
  [done, s] = lower(['c1#0', 'c1#1', 'c2#0', 'c2#1']);
  assert.equal(done, true);
  assert.equal(s.lower_tier_model, 'claude-opus-6');
  assert.equal(s.last_run_model, 'claude-opus-6');
  // Upper tier only: c2 holds only lower cells, so c1 is all the run owes; the lower model stays.
  const h = history();
  assert.equal(finishRun(h, 's', { model: 'claude-opus-6', lowerRuns: false, scored: new Set(['c1#0', 'c1#1']) }), true);
  assert.equal(h.suites.s.last_run_model, 'claude-opus-6');
  assert.equal(h.suites.s.lower_tier_model, MODEL);
});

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
  ['babysit-pr', 'pr-flow-babysit-6', [ref, none], '--skill', 'babysit-pr', '--cases', '2'],
  ['llm-evals', 'eval-unanswered-trials', [ref, file]],
  ['resolve-follow-ups', 'skill-regression-resolve-follow-ups', [ref, file, none]],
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

// The shared runner, on two cases of a code-graded suite with upper and lower cells, at 2 reps. The
// fake writes no report, so an upper cell fails every trial.
const AUDIT = ['t2-b-early', 'h3-b-all'];
const NEW = 'claude-opus-6';
const committed = fs.readFileSync(historyOf('llm-evals'), 'utf8');
const suiteOf = (text) => JSON.parse(text).suites.audit;
function shared(name) {
  const start = JSON.parse(committed);
  Object.assign(start.suites.audit, { reps: 2, last_run_model: MODEL, lower_tier_model: MODEL, cells: Object.fromEntries(AUDIT.map((id) => [id, start.suites.audit.cells[id]])) });
  fs.writeFileSync(historyOf('llm-evals'), JSON.stringify(start));
  const read = () => suiteOf(fs.readFileSync(historyOf('llm-evals'), 'utf8'));
  const go = (variant, model, extra = [], told = {}) => {
    tell({ log: path.join(dir, 'calls.log'), ...told });
    return spawnSync(process.execPath, [path.join(clone, 'skill-evals/run.mjs'), '--skill', 'llm-evals', '--suite', 'audit', '--variant', variant, '--model', model, '--access', 'subscription', '--max-usd', '100', '--workers', '1', '--out', path.join(dir, name), ...extra], {
      encoding: 'utf8', timeout: 280_000, env: { ...process.env, PATH: `${dir}/bin${path.delimiter}${process.env.PATH}` },
    });
  };
  const before = read();
  // How many trials each case's upper and lower cells gained since the start.
  const added = () => AUDIT.map((id) => ['pass', 'history_unchanged'].map((check) => read().cells[id][check].trials - before.cells[id][check].trials));
  return { go, read, added };
}

test('shared runner: a same-model run counts each row once, leaves the lower tier alone, and a finished run adds nothing', { timeout: 300_000 }, () => {
  const { go, added } = shared('same');
  assert.equal(go('v1', MODEL).status, 0);
  assert.deepEqual(added(), [[2, 0], [2, 0]]);
  assert.equal(go('v1', MODEL).status, 0);
  assert.deepEqual(added(), [[2, 0], [2, 0]]);
  assert.match(go('v2', MODEL, ['--reps', '3']).stderr, /runs at 2 reps/);
});

test('shared runner: a new model is recorded only when every case it owes is scored, whatever stopped the run', { timeout: 300_000 }, () => {
  const { go, read, added } = shared('new');
  const models = () => [read().last_run_model, read().lower_tier_model];
  assert.equal(go('v1', NEW, [], { killAt: 2 }).signal, 'SIGKILL');
  assert.deepEqual([added(), models()], [[[1, 1], [0, 0]], [MODEL, MODEL]], 'stopped after its first row');
  assert.equal(go('v1', NEW, [], { limit: true }).status, 0);
  assert.deepEqual([added(), models()], [[[1, 1], [0, 0]], [MODEL, MODEL]], 'trials a limit cut off are not scored');
  assert.equal(go('v1', NEW, ['--cases', AUDIT[0]]).status, 0);
  assert.deepEqual([added(), models()], [[[2, 2], [0, 0]], [MODEL, MODEL]], 'only some of the cases');
  assert.equal(go('v1', NEW).status, 0);
  assert.deepEqual([added(), models()], [[[2, 2], [2, 2]], [NEW, NEW]]);
  assert.equal(go('v2', NEW).status, 0);
  assert.deepEqual(added(), [[4, 2], [4, 2]], 'the next run on that model leaves the lower tier out');
});
