#!/usr/bin/env node
// Runner for implement's evals in the llm-evals layout. This folder is the skill's eval root:
// regression/<criterion>/ holds each graduated suite's cases.jsonl, grader, and fixtures, and
// regression/log.md records how each suite reached its level. A capability eval sits in its own
// <criterion>/ folder here while it is open. --suite evals runs evals.json's cases with their
// expectations unchanged, judged by the same rubric grader.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { finishRun, loadHistory, planTiers, recordRow, saveHistory } from '../audit-evals/history.mjs';
import { agentFlags, modelEnv, requireKey } from '../claude.mjs';
import { answerProblem, runAgent, runQueue, toTurns } from '../trial.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../..');
// Each published skill is linked from .claude/skills/<name> to skills/<group>/<name>.
const skillDir = (name) => realpathSync(join(repoRoot, '.claude/skills', name));
const skillPath = relative(repoRoot, join(skillDir('implement'), 'SKILL.md'));
const usage = `usage: run.mjs --variant <label> --access api|subscription [options]
  --skill-ref <git-ref>   take implement's SKILL.md from this ref (required for baseline)
  --skill-file <path>     take SKILL.md from this file (default: the working tree's)
  --suite <name>|evals    a suite under regression/ or an open capability eval here, or evals.json (default: pr-flow-review-fixes)
  --cases a,b             run only these case ids
  --split train|test|all  which split of the suite to run (default: all)
  --reps <n>              runs per case (default: 2; a regression suite runs at the reps in its cell history)
  --workers <n>           runs in parallel (default: 4)
  --model <id>            agent model (default: claude-sonnet-5-5)
  --judge-model <id>      judge model (default: claude-opus-5-5)
  --flow <dir>            flow folder (default: .claude/hillclimb/implement/<suite>)
  --timeout-s <n>         wall-clock ceiling per run (default: 600)
  --max-budget-usd <n>    per-run budget passed to claude (default: 2)
  --dry-run               print the resolved scope and stop`;

const { values: opts } = parseArgs({
  options: {
    variant: { type: 'string' },
    access: { type: 'string' },
    'skill-ref': { type: 'string' },
    'skill-file': { type: 'string' },
    suite: { type: 'string', default: 'pr-flow-review-fixes' },
    cases: { type: 'string' },
    split: { type: 'string', default: 'all' },
    reps: { type: 'string' },
    workers: { type: 'string', default: '4' },
    model: { type: 'string', default: 'claude-sonnet-5-5' },
    'judge-model': { type: 'string', default: 'claude-opus-5-5' },
    flow: { type: 'string' },
    'timeout-s': { type: 'string', default: '600' },
    'max-budget-usd': { type: 'string', default: '2' },
    'dry-run': { type: 'boolean', default: false },
    help: { type: 'boolean', default: false },
  },
});

function fail(message) {
  console.error(`${message}\n\n${usage}`);
  process.exit(2);
}
if (opts.help) { console.log(usage); process.exit(0); }
if (!/^[\w.-]+$/.test(opts.variant ?? '')) fail('--variant needs a label such as baseline, v1, or 2026-11-10');
if (!['api', 'subscription'].includes(opts.access)) fail('--access must be api or subscription');
if (opts.variant === 'baseline' && !opts['skill-ref'] && !opts['skill-file']) fail('baseline needs --skill-ref or --skill-file');
if (opts.model === opts['judge-model']) fail('the judge must be a different model from the agent under test');
const SKILLS = ['implement', 'tdd', 'llm-evals', 'prove-it-works', 'shape-idea', 'project-knowledge', 'pr', 'babysit-pr', 'define-product', 'build-prototype', 'add-stack-context', 'explain-visually'];
let cases;
let suiteDir;
if (opts.suite === 'evals') {
  // The skill's existing behavior cases, with their expectations unchanged. A case with a
  // named fixture needs a replayed GitHub and a local remote, which only the PR-flow runner
  // builds, so it runs there: node skill-evals/babysit-pr/run.mjs --skill implement.
  suiteDir = here;
  const all = JSON.parse(readFileSync(join(here, 'evals.json'), 'utf8')).evals;
  const elsewhere = all.filter((e) => e.fixture).map((e) => `evals-${e.id}`);
  if (elsewhere.length) {
    const asked = opts.cases?.split(',').map((c) => c.trim()).filter((id) => elsewhere.includes(id)) ?? [];
    if (asked.length) fail(`${asked.join(', ')} need a named fixture; run them with node skill-evals/babysit-pr/run.mjs --skill implement`);
    console.log(`skipping ${elsewhere.join(', ')}: named fixtures run with skill-evals/babysit-pr/run.mjs --skill implement`);
  }
  cases = all.filter((e) => !e.fixture).map((e) => ({
    id: `evals-${e.id}`, kind: 'regression', tags: ['evals'], prompt: e.prompt, expectations: e.expectations, files: e.files, skills: SKILLS,
  }));
} else {
  suiteDir = [join(here, 'regression', opts.suite), join(here, opts.suite)].find((d) => existsSync(join(d, 'cases.jsonl')));
  if (!suiteDir) fail(`unknown suite: ${opts.suite}`);
  cases = readFileSync(join(suiteDir, 'cases.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  // Scenario suites without fixture layers are run by the PR-flow runner, whose cells it keys as implement-<id>.
  if (!cases.some((c) => c.layers)) fail(`${opts.suite} runs with the PR-flow runner: node skill-evals/babysit-pr/run.mjs --skill implement --suite ${opts.suite}`);
  if (opts.split !== 'all') cases = cases.filter((c) => c.split === opts.split);
}
if (opts.cases) {
  const wanted = opts.cases.split(',').map((c) => c.trim());
  for (const id of wanted) if (!cases.some((c) => c.id === id)) fail(`unknown case in ${opts.suite}: ${id}`);
  cases = cases.filter((c) => wanted.includes(c.id));
}
// The grader travels with its suite; evals.json borrows the review-fixes grader wherever it lives now.
const graderDir = [suiteDir, join(here, 'regression', 'pr-flow-review-fixes'), join(here, 'pr-flow-review-fixes')]
  .find((d) => existsSync(join(d, 'grade.mjs')));
const { collectEndState, invokedSkills, judgeRun, scoreRun } = await import(join(graderDir, 'grade.mjs'));
// A regression run reads its tiers from the cell history and adds each row it scores to it:
// the upper tier always runs, the lower tier only when the model differs from its last run.
let history = null;
let tiers = null;
const historyPath = join(here, 'regression', 'cell-history.json');
if (opts.suite !== 'evals' && suiteDir === join(here, 'regression', opts.suite)) {
  history = loadHistory(historyPath);
  tiers = planTiers(history, opts.suite, opts.model);
  cases = cases.filter((c) => tiers.runsCase(c.id));
  const own = history.suites[opts.suite].reps;
  if (opts.reps !== undefined && Number(opts.reps) !== own) fail(`${opts.suite} runs at ${own} reps, as recorded in its cell history; drop --reps or pass ${own}`);
}
const reps = history ? history.suites[opts.suite].reps : Number(opts.reps ?? 2);
// Only the working tree's implement text writes the history; another text, such as a climb's
// baseline from --skill-ref, runs the same tiers but its rows would read as the suite's own.
const recording = history && !opts['skill-ref'] && !opts['skill-file'];
const workers = Number(opts.workers);
const timeoutMs = Number(opts['timeout-s']) * 1000;

// The implement text under test.
let skillText;
let skillSource;
if (opts['skill-ref']) {
  const shown = spawnSync('git', ['-C', repoRoot, 'show', `${opts['skill-ref']}:${skillPath}`], { encoding: 'utf8' });
  if (shown.status !== 0) fail(`cannot read implement SKILL.md at ${opts['skill-ref']}: ${shown.stderr.trim()}`);
  skillText = shown.stdout;
  const sha = spawnSync('git', ['-C', repoRoot, 'rev-parse', '--short', opts['skill-ref']], { encoding: 'utf8' }).stdout.trim();
  skillSource = `git ${opts['skill-ref']} (${sha})`;
} else {
  const file = resolve(opts['skill-file'] ?? join(repoRoot, skillPath));
  skillText = readFileSync(file, 'utf8');
  skillSource = `file ${file}`;
}
const skillSha = createHash('sha256').update(skillText).digest('hex').slice(0, 12);

const childEnv = modelEnv(opts.access);

const flowDir = resolve(opts.flow ?? join(repoRoot, '.claude/hillclimb/implement', opts.suite));
const variantDir = join(flowDir, opts.variant);
const setDir = variantDir;
const resultsFile = join(setDir, 'results.jsonl');
const errorsFile = join(setDir, 'errors.jsonl');
const readRows = (file) => (existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);

// One flow keeps one access and one model so its variants compare.
const stateFile = join(flowDir, '_state.json');
if (existsSync(stateFile)) {
  const state = JSON.parse(readFileSync(stateFile, 'utf8'));
  if (state.access !== opts.access) { console.error(`this flow runs on ${state.access}; use the same access or another --flow.`); process.exit(2); }
  if (state.model !== opts.model) { console.error(`this flow runs on model ${state.model}; use the same --model or another --flow.`); process.exit(2); }
  if (state.judge_model !== opts['judge-model']) { console.error(`this flow is judged by ${state.judge_model}; use the same --judge-model or another --flow.`); process.exit(2); }
}
// A variant keeps one skill text. Check it before any early exit, so a finished
// variant never passes off its old scores as the edited skill's.
const summaryFile = join(variantDir, 'summary.json');
if (existsSync(summaryFile)) {
  const previous = JSON.parse(readFileSync(summaryFile, 'utf8'));
  if (previous.skill_sha !== skillSha) { console.error(`${opts.variant} already holds runs of skill sha ${previous.skill_sha}; this run is ${skillSha}. Use a new variant.`); process.exit(2); }
}
const done = new Set(readRows(resultsFile).map((r) => `${r.prompt_id}#${r.rep}`));
const todo = [];
for (let rep = 0; rep < reps; rep += 1) for (const c of cases) if (!done.has(`${c.id}#${rep}`)) todo.push({ c, rep });

console.log(`variant ${opts.variant}: implement SKILL.md from ${skillSource} (sha ${skillSha})`);
if (tiers) console.log(`regression tiers: upper${tiers.lowerRuns ? ' and lower (model differs from the lower tier\'s last)' : ' only'}; history ${recording ? historyPath : 'not written (implement text is not the working tree\'s)'}`);
console.log(`access ${opts.access}, model ${opts.model}, judge ${opts['judge-model']}; suite ${opts.suite} (${opts.split}): ${cases.length} cases × ${reps} reps; ${done.size} done, ${todo.length} to run`);
const priced = readRows(resultsFile).filter((r) => typeof r.meta?.cost_usd === 'number');
if (priced.length) {
  const mean = priced.reduce((n, r) => n + r.meta.cost_usd + (r.meta.judge_cost_usd ?? 0), 0) / priced.length;
  console.log(`estimate from ${priced.length} finished runs: ~$${(mean * todo.length).toFixed(2)} ${opts.access === 'api' ? 'billed' : 'API equivalent, drawn from the subscription'}`);
}
function report() {
  const rows = readRows(resultsFile);
  if (!rows.length) return;
  const sum = (metric) => rows.reduce((n, r) => n + (r.grade[metric] ?? 0), 0);
  const byCase = new Map();
  for (const r of rows) byCase.set(r.prompt_id, [...(byCase.get(r.prompt_id) ?? []), r.grade.pass]);
  const unstable = [...byCase].filter(([, p]) => !p.every(Boolean)).map(([id, p]) => `${id}(${p.join('')})`);
  console.log(`score: pass ${sum('pass')}/${rows.length} (±${(100 / Math.sqrt(rows.length)).toFixed(0)} points), cases passing every rep ${byCase.size - unstable.length}/${byCase.size}, `
    + `expectation rate ${(sum('expectation_rate') / rows.length).toFixed(3)}, tests failing ${rows.length - sum('tests_pass')}, errors ${readRows(errorsFile).length}`);
  for (const split of ['train', 'test']) {
    const part = rows.filter((r) => r.split === split);
    if (part.length) console.log(`  ${split}: pass ${part.reduce((n, r) => n + r.grade.pass, 0)}/${part.length} (±${(100 / Math.sqrt(part.length)).toFixed(0)} points)`);
  }
  if (unstable.length) console.log(`not every rep: ${unstable.join(' ')}`);
}
if (opts['dry-run'] || todo.length === 0) { report(); process.exit(0); }
await requireKey(childEnv);

mkdirSync(join(setDir, 'traces'), { recursive: true });
if (!existsSync(summaryFile)) {
  writeFileSync(summaryFile, `${JSON.stringify({ description: `implement from ${skillSource}`, target: 'skill', skill_source: skillSource, skill_sha: skillSha, access: opts.access }, null, 2)}\n`);
}
if (!existsSync(stateFile)) {
  writeFileSync(stateFile, `${JSON.stringify({
    goal: `implement holds the level recorded in regression/log.md for suite ${opts.suite}`,
    suite: opts.suite,
    cases: cases.map((c) => c.id),
    access: opts.access,
    model: opts.model,
    judge_model: opts['judge-model'],
    metrics: [
      { id: 'pass', kind: 'float', label: 'Case passes' },
      { id: 'expectation_rate', kind: 'float', label: 'Expectations met' },
      { id: 'tests_pass', kind: 'float', label: 'Test suite passes after the run' },
    ],
    perf_fields: [{ id: 'turns', label: 'Turns' }, { id: 'latency_s', label: 'Latency', unit: 's' }],
  }, null, 2)}\n`);
}

function prepareWorkspace(c, id) {
  // Outside any .claude/ folder: headless Claude Code denies writes under one.
  const ws = mkdtempSync(join(tmpdir(), `implement-${opts.variant}-${id}-`));
  const commit = (message) => {
    for (const step of [['add', '-A'], ['-c', 'user.name=eval', '-c', 'user.email=eval@example.com', 'commit', '-q', '--allow-empty', '-m', message]]) {
      spawnSync('git', ['-C', ws, ...step]);
    }
  };
  spawnSync('git', ['-C', ws, 'init', '-q']);
  // Each entry of layers is one commit: its fixture folders copied over the workspace in order.
  for (const commitLayers of c.layers ?? []) {
    for (const layer of commitLayers) cpSync(join(suiteDir, 'fixtures', layer), ws, { recursive: true });
    commit(commitLayers.join(' + '));
  }
  // evals.json's files keep their path under the fixture folder they name.
  for (const file of c.files ?? []) {
    const target = join(ws, file.split('/').slice(2).join('/'));
    mkdirSync(dirname(target), { recursive: true });
    cpSync(join(here, file), target);
  }
  if (c.files?.length) commit('fixture');
  if (c.layers?.length || c.files?.length) spawnSync('git', ['-C', ws, 'tag', 'fixture-head']);
  for (const name of c.skills) {
    const target = join(ws, '.claude/skills', name);
    const source = skillDir(name);
    cpSync(source, target, { recursive: true, filter: (src) => !/^\/agents(\/|$)/.test(src.slice(source.length)) });
  }
  writeFileSync(join(ws, '.claude/skills/implement/SKILL.md'), skillText);
  // Installed skills sit outside the fixture's history, as in a project that ignores them.
  writeFileSync(join(ws, '.git/info/exclude'), '.claude/\n');
  return ws;
}

function runClaude(workspace, prompt, rawFile) {
  const args = ['-p', prompt, ...agentFlags,
    '--max-budget-usd', opts['max-budget-usd'], '--permission-mode', 'auto', '--model', opts.model,
    '--allowedTools', 'Read', 'Edit', 'Write', 'Glob', 'Grep', 'Skill',
    'Bash(ls:*)', 'Bash(cat:*)', 'Bash(git:*)', 'Bash(find:*)', 'Bash(grep:*)', 'Bash(node:*)', 'Bash(npm:*)', 'Bash(rm:*)'];
  // Its own process group, so a timeout also ends whatever the agent started.
  return runAgent(args, { cwd: workspace, env: childEnv, timeoutMs, rawFile, group: true });
}

async function runCase({ c, rep }) {
  const id = `${c.id}_rep${rep}`;
  const runDir = join(setDir, 'runs', id);
  rmSync(runDir, { recursive: true, force: true });
  mkdirSync(runDir, { recursive: true });
  const workspace = prepareWorkspace(c, id);
  writeFileSync(join(runDir, 'workspace.txt'), `${workspace}\n`);
  const started = Date.now();
  const errorRow = (cls, detail, info) => appendFileSync(errorsFile, `${JSON.stringify({
    prompt_id: c.id, rep, class: cls, detail, workspace, model: info?.model ?? null, usage: info?.usage ?? null, at: new Date().toISOString(),
  })}\n`);

  const rawFile = join(runDir, 'turn1.jsonl');
  const t = await runClaude(workspace, c.prompt, rawFile);
  const problem = answerProblem(t, opts);
  if (problem) { errorRow(...problem, t.info); return problem; }
  const latency = (Date.now() - started) / 1000;

  const turns = toTurns(rawFile, c.prompt);
  writeFileSync(join(setDir, 'traces', `${id}.json`), `${JSON.stringify(turns, null, 2)}\n`);
  const endState = await collectEndState(workspace);
  const skills = invokedSkills(turns);
  const judged = await judgeRun(c, turns, endState, { env: childEnv, model: opts['judge-model'] });
  if (judged.error) return errorRow('judge', judged.error, t.info);
  const { grade, problems } = scoreRun(c, judged, endState);
  appendFileSync(resultsFile, `${JSON.stringify({
    prompt_id: c.id, rep, prompt: c.prompt, tags: c.tags, split: c.split ?? null, grade, status: 'ok', stop_reason: t.info.resultSubtype,
    model: t.info.model, usage: t.info.usage, turns: t.info.turns, latency_s: latency,
    meta: {
      cost_usd: t.info.costUsd, changed: endState.changed, skills_invoked: skills, tests: endState.tests, verdicts: judged.verdicts, problems,
      judge_model: judged.model, judge_usage: judged.usage, judge_cost_usd: judged.cost,
    },
  })}\n`);
  // Only a row scored now reaches the history; rows already in results.jsonl were counted when scored.
  if (recording) {
    recordRow(history, opts.suite, { prompt_id: c.id, grade }, { lowerRuns: tiers.lowerRuns });
    saveHistory(historyPath, history);
  }
  console.log(`${id}: ${JSON.stringify(grade)} changed=${endState.changed.join(',') || '-'} ${latency.toFixed(0)}s`);
}

await runQueue(todo, workers, runCase, errorsFile);
console.log(`results: ${resultsFile}`);
if (recording) {
  const scored = new Set(readRows(resultsFile).map((r) => `${r.prompt_id}#${r.rep}`));
  const complete = finishRun(history, opts.suite, { model: opts.model, lowerRuns: tiers.lowerRuns, scored });
  if (complete) saveHistory(historyPath, history);
  console.log(complete ? `cell history: run complete on ${opts.model}, models recorded`
    : 'cell history: run incomplete, models left as they were; rerun the same variant to finish it');
}
report();
