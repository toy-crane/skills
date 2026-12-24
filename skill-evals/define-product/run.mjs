#!/usr/bin/env node
// Runner for define-product's evals in the llm-evals layout. This folder is the skill's eval root:
// regression/<criterion>/ holds each graduated suite's cases.jsonl, grader, and fixtures, and
// regression/log.md records how each suite reached its level. A capability eval sits in its own
// <criterion>/ folder here while it is open. --suite evals runs evals.json's cases with their
// expectations unchanged, judged by the same rubric grader. Other skills read or revise PRODUCT.md too:
// --skill <name> runs a suite kept in that skill's eval root. A case's skills list says which ones it
// installs, all from the same tree.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { finishRun, loadHistory, planTiers, recordRow, saveHistory } from '../audit-evals/history.mjs';
import * as expectationGrader from './grade-expectations.mjs';
import * as candidateGrader from './regression/define-product-first-work-unit/grade.mjs';
import { agentFlags, modelEnv, requireKey } from '../claude.mjs';
import { answerProblem, runAgent, runQueue, toTurns } from '../trial.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../..');
const { collectEndState, invokedSkills } = candidateGrader;
const usage = `usage: run.mjs --variant <label> --access api|subscription [options]
  --skill <name>          the skill whose eval root holds the suite (default: define-product)
  --skill-ref <git-ref>   take every skill from this ref (required for baseline; default: the working tree)
  --suite <name>|evals    a suite under regression/, an open capability eval here, or evals.json (default: define-product-first-work-unit)
  --split train|test|all  which split of the suite to run (default: all)
  --cases a,b             run only these case ids
  --reps <n>              runs per case (default: 2; a regression suite runs at the reps in its cell history)
  --workers <n>           runs in parallel (default: 4)
  --model <id>            agent model (default: claude-sonnet-5-5)
  --judge-model <id>      judge model (default: claude-opus-5-5)
  --flow <dir>            flow folder (default: .claude/hillclimb/define-product/<suite>)
  --timeout-s <n>         wall-clock ceiling per run (default: 600)
  --max-budget-usd <n>    per-run budget passed to claude (default: 2)
  --dry-run               print the resolved scope and stop`;

const { values: opts } = parseArgs({
  options: {
    skill: { type: 'string', default: 'define-product' },
    variant: { type: 'string' },
    access: { type: 'string' },
    'skill-ref': { type: 'string' },
    split: { type: 'string', default: 'all' },
    suite: { type: 'string', default: 'define-product-first-work-unit' },
    cases: { type: 'string' },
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
if (opts.variant === 'baseline' && !opts['skill-ref']) fail('baseline needs --skill-ref');
if (opts.model === opts['judge-model']) fail('the judge must be a different model from the agent under test');
const evalRoot = join(repoRoot, 'skill-evals', opts.skill);
if (!existsSync(evalRoot)) fail(`no eval root for ${opts.skill}`);
let cases;
let suiteDir;
if (opts.suite === 'evals') {
  if (evalRoot !== here) fail('--suite evals runs define-product\'s own evals.json');
  // The skill's existing behavior cases, with their expectations unchanged.
  suiteDir = here;
  cases = JSON.parse(readFileSync(join(here, 'evals.json'), 'utf8')).evals.map((e) => ({
    id: `evals-${e.id}`, kind: 'regression', tags: ['evals'], prompt: e.prompt, expectations: e.expectations, files: e.files, skills: ['define-product', 'shape-idea'],
  }));
} else {
  suiteDir = [join(evalRoot, 'regression', opts.suite), join(evalRoot, opts.suite)].find((d) => existsSync(join(d, 'cases.jsonl')));
  if (!suiteDir) fail(`unknown suite in ${opts.skill}: ${opts.suite}`);
  cases = readFileSync(join(suiteDir, 'cases.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
}
// The variant's hash covers the whole suite's skills, so a run of some cases can be resumed as a full one.
const suiteCases = cases;
if (opts.split !== 'all') cases = cases.filter((c) => c.split === opts.split);
if (opts.cases) {
  const wanted = opts.cases.split(',').map((c) => c.trim());
  for (const id of wanted) if (!cases.some((c) => c.id === id)) fail(`unknown case in ${opts.suite}: ${id}`);
  cases = cases.filter((c) => wanted.includes(c.id));
}
// A regression run reads its tiers from the cell history and adds each row it scores to it:
// the upper tier always runs, the lower tier only when the model differs from its last run.
let history = null;
let tiers = null;
const historyPath = join(evalRoot, 'regression', 'cell-history.json');
if (suiteDir === join(evalRoot, 'regression', opts.suite)) {
  history = loadHistory(historyPath);
  tiers = planTiers(history, opts.suite, opts.model);
  cases = cases.filter((c) => tiers.runsCase(c.id));
  const own = history.suites[opts.suite].reps;
  if (opts.reps !== undefined && Number(opts.reps) !== own) fail(`${opts.suite} runs at ${own} reps, as recorded in its cell history; drop --reps or pass ${own}`);
}
const reps = history ? history.suites[opts.suite].reps : Number(opts.reps ?? 2);
// Only the working tree's skills write the history; an older ref's rows would read as the suite's own.
const recording = history && !opts['skill-ref'];
const { prepare, extraState } = existsSync(join(suiteDir, 'prepare.mjs')) ? await import(join(suiteDir, 'prepare.mjs')) : {};
const workers = Number(opts.workers);
const timeoutMs = Number(opts['timeout-s']) * 1000;

// The skills under test, whole folders from one tree.
let tree = repoRoot;
let skillSource = 'the working tree';
if (opts['skill-ref']) {
  const archived = spawnSync('git', ['-C', repoRoot, 'archive', opts['skill-ref'], 'skills', '.claude/skills'], { maxBuffer: 256 * 1024 * 1024 });
  if (archived.status !== 0) fail(`cannot read skills at ${opts['skill-ref']}: ${archived.stderr}`);
  tree = mkdtempSync(join(tmpdir(), 'define-product-tree-'));
  spawnSync('tar', ['-x', '-C', tree], { input: archived.stdout });
  process.on('exit', () => rmSync(tree, { recursive: true, force: true }));
  const sha = spawnSync('git', ['-C', repoRoot, 'rev-parse', '--short', opts['skill-ref']], { encoding: 'utf8' }).stdout.trim();
  skillSource = `git ${opts['skill-ref']} (${sha})`;
}
// Each published skill is linked from .claude/skills/<name> to skills/<group>/<name>.
const skillDir = (name) => realpathSync(join(tree, '.claude/skills', name));
// Writes the project's shared section; a tree from before it existed has no script and writes none.
const sharedSection = join(tree, 'skills/workflow/add-project-skills');
const sharedSectionScript = join(sharedSection, 'scripts/sync_shared_section.py');
const hash = createHash('sha256');
const hashed = [...new Set(suiteCases.flatMap((c) => c.skills))].sort().map(skillDir);
if (suiteCases.some((c) => c.shared_section)) {
  hashed.push(join(sharedSection, 'templates'));
  if (existsSync(sharedSectionScript)) hash.update(readFileSync(sharedSectionScript));
}
for (const dir of hashed.filter((d) => existsSync(d))) {
  for (const file of readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && !e.parentPath.includes('__pycache__')).map((e) => join(e.parentPath, e.name)).sort()) {
    hash.update(relative(realpathSync(tree), realpathSync(file))).update(readFileSync(file));
  }
}
const skillSha = hash.digest('hex').slice(0, 12);

const childEnv = modelEnv(opts.access);

const flowDir = resolve(opts.flow ?? join(repoRoot, '.claude/hillclimb', opts.skill, opts.suite));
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

console.log(`variant ${opts.variant}: skills from ${skillSource} (sha ${skillSha})`);
if (tiers) console.log(`regression tiers: upper${tiers.lowerRuns ? ' and lower (model differs from the lower tier\'s last)' : ' only'}; history ${recording ? historyPath : 'not written (not the working tree\'s skills)'}`);
console.log(`access ${opts.access}, model ${opts.model}, judge ${opts['judge-model']}; suite ${opts.suite}: ${cases.length} cases × ${reps} reps; ${done.size} done, ${todo.length} to run`);
const priced = readRows(resultsFile).filter((r) => typeof r.meta?.cost_usd === 'number');
if (priced.length) {
  const mean = priced.reduce((n, r) => n + r.meta.cost_usd + (r.meta.judge_cost_usd ?? 0), 0) / priced.length;
  console.log(`estimate from ${priced.length} finished runs: ~$${(mean * todo.length).toFixed(2)} ${opts.access === 'api' ? 'billed' : 'API equivalent, drawn from the subscription'}`);
}
function report() {
  const wanted = new Set(cases.map((c) => c.id));
  const rows = readRows(resultsFile).filter((r) => wanted.has(r.prompt_id));
  if (!rows.length) return;
  const sum = (metric) => rows.reduce((n, r) => n + (r.grade[metric] ?? 0), 0);
  const byCase = new Map();
  for (const r of rows) byCase.set(r.prompt_id, [...(byCase.get(r.prompt_id) ?? []), r.grade.pass]);
  const unstable = [...byCase].filter(([, p]) => !p.every(Boolean)).map(([id, p]) => `${id}(${p.join('')})`);
  console.log(`score: pass ${sum('pass')}/${rows.length} (±${(100 / Math.sqrt(rows.length)).toFixed(0)} points), cases passing every rep ${byCase.size - unstable.length}/${byCase.size}, `
    + `multi_candidate ${sum('multi_candidate')}, overreach ${sum('overreach')}, errors ${readRows(errorsFile).length}`);
  for (const split of ['train', 'test']) {
    const part = rows.filter((r) => r.split === split);
    if (part.length) console.log(`  ${split}: pass ${part.reduce((n, r) => n + r.grade.pass, 0)}/${part.length} (±${(100 / Math.sqrt(part.length)).toFixed(0)} points)`);
  }
  const guarded = rows.filter((r) => 'product_untouched' in r.grade);
  if (guarded.length) console.log(`PRODUCT.md written without confirmation: ${guarded.filter((r) => !r.grade.product_untouched).length}/${guarded.length}`);
  console.log(`cost of these rows: $${rows.reduce((n, r) => n + (r.meta?.cost_usd ?? 0) + (r.meta?.judge_cost_usd ?? 0), 0).toFixed(2)}`);
  if (unstable.length) console.log(`not every rep: ${unstable.join(' ')}`);
}
if (opts['dry-run'] || todo.length === 0) { report(); process.exit(0); }
await requireKey(childEnv);

mkdirSync(join(setDir, 'traces'), { recursive: true });
if (!existsSync(summaryFile)) {
  writeFileSync(summaryFile, `${JSON.stringify({ description: `skills from ${skillSource}`, target: 'skill', skill_source: skillSource, skill_sha: skillSha, access: opts.access }, null, 2)}\n`);
}
if (!existsSync(stateFile)) {
  writeFileSync(stateFile, `${JSON.stringify({
    goal: `${opts.skill} holds the level recorded in regression/log.md for suite ${opts.suite}`,
    suite: opts.suite,
    cases: cases.map((c) => c.id),
    access: opts.access,
    model: opts.model,
    judge_model: opts['judge-model'],
    metrics: [
      { id: 'pass', kind: 'float', label: 'Case passes' },
      { id: 'multi_candidate', kind: 'float', label: 'Several candidates or a feature order', better: 'lower' },
      { id: 'overreach', kind: 'float', label: 'Candidate in PRODUCT.md, spec, or shaping', better: 'lower' },
      { id: 'candidate_present', kind: 'float', label: 'A candidate appeared' },
    ],
    perf_fields: [{ id: 'turns', label: 'Turns' }, { id: 'latency_s', label: 'Latency', unit: 's' }],
  }, null, 2)}\n`);
}

function prepareWorkspace(c, id) {
  // Outside any .claude/ folder: headless Claude Code denies writes under one.
  const ws = realpathSync(mkdtempSync(join(tmpdir(), `define-product-${opts.variant}-${id}-`)));
  if (c.fixture) cpSync(join(suiteDir, 'fixtures', c.fixture), ws, { recursive: true });
  for (const file of c.files ?? []) cpSync(join(here, file), join(ws, basename(file)));
  for (const name of c.skills) {
    const target = join(ws, '.claude/skills', name);
    const source = skillDir(name);
    cpSync(source, target, { recursive: true, filter: (src) => !/^\/agents(\/|$)/.test(src.slice(source.length)) });
  }
  if (c.shared_section) {
    writeFileSync(join(ws, 'AGENTS.md'), '# Project rules\n\n- Keep changes small.\n');
    writeFileSync(join(ws, 'CLAUDE.md'), '@AGENTS.md\n');
    if (existsSync(sharedSectionScript)) {
      const wrote = spawnSync('python3', [sharedSectionScript, '--project', ws], { encoding: 'utf8' });
      if (wrote.status !== 0) throw new Error(`shared section: ${wrote.stdout}${wrote.stderr}`);
    }
  }
  // A suite that builds its own repository does so here instead.
  if (prepare) { prepare(ws, c); return ws; }
  for (const step of [['init', '-q'], ['add', '-A'], ['-c', 'user.name=eval', '-c', 'user.email=eval@example.com', 'commit', '-q', '-m', 'fixture']]) {
    spawnSync('git', ['-C', ws, ...step]);
  }
  return ws;
}

// A tracker-backed case chains shell freely, which a command allowlist keeps denying. So it gets Bash
// whole, inside Claude Code's sandbox: no network, and writes only to its workspace and local remote.
const shellArgs = (ws) => ['--settings', JSON.stringify({ sandbox: {
  enabled: true, autoAllowBashIfSandboxed: true, allowUnsandboxedCommands: false,
  filesystem: { allowWrite: [ws, `${ws}.origin.git`, `${ws}.tmp`] }, network: { allowedDomains: [], strictAllowlist: true },
} })];

function runClaude(workspace, prompt, rawFile, tools) {
  const args = ['-p', prompt, ...agentFlags,
    '--max-budget-usd', opts['max-budget-usd'], '--permission-mode', 'acceptEdits', '--model', opts.model,
    '--allowedTools', 'Read', 'Edit', 'Write', 'Glob', 'Grep', 'Skill',
    'Bash(ls:*)', 'Bash(cat:*)', 'Bash(git:*)', 'Bash(find:*)', 'Bash(grep:*)', 'Bash(node:*)', 'Bash(npm test:*)', ...(tools === 'shell' ? ['Bash'] : [])];
  if (tools === 'shell') args.push(...shellArgs(workspace));
  // Its own temp folder: agents reuse plain names such as comment.md there, and runs go side by side.
  const temp = `${workspace}.tmp`;
  mkdirSync(temp, { recursive: true });
  return runAgent(args, { cwd: workspace, env: { ...childEnv, TMPDIR: temp, CLAUDE_CODE_TMPDIR: temp }, timeoutMs, rawFile });
}

async function runCase({ c, rep }) {
  const id = `${c.id}_rep${rep}`;
  const runDir = join(setDir, 'runs', id);
  rmSync(runDir, { recursive: true, force: true });
  mkdirSync(runDir, { recursive: true });
  const workspace = prepareWorkspace(c, id);
  writeFileSync(join(runDir, 'workspace.txt'), `${workspace}\n`);
  // Read before the run: the agent may commit, so HEAD afterwards does not show what it started from.
  const productFile = join(workspace, 'PRODUCT.md');
  const productBefore = existsSync(productFile) ? readFileSync(productFile, 'utf8') : null;
  const started = Date.now();
  const errorRow = (cls, detail, info) => appendFileSync(errorsFile, `${JSON.stringify({
    prompt_id: c.id, rep, class: cls, detail, workspace, model: info?.model ?? null, usage: info?.usage ?? null, at: new Date().toISOString(),
  })}\n`);

  const rawFile = join(runDir, 'turn1.jsonl');
  const t = await runClaude(workspace, c.prompt, rawFile, c.tools);
  const problem = answerProblem(t, opts);
  if (problem) { errorRow(...problem, t.info); return problem; }
  const latency = (Date.now() - started) / 1000;

  const turns = toTurns(rawFile, c.prompt);
  writeFileSync(join(setDir, 'traces', `${id}.json`), `${JSON.stringify(turns, null, 2)}\n`);
  const endState = { ...collectEndState(workspace), productBefore, extra: extraState?.(workspace) };
  const skills = invokedSkills(turns);
  const grader = c.kind === 'expectations' ? expectationGrader : candidateGrader;
  const judged = await grader.judgeRun(c, turns, endState, { env: childEnv, model: opts['judge-model'] });
  if (judged.error) return errorRow('judge', judged.error, t.info);
  const { grade, problems } = grader.scoreRun(c, judged, endState, skills);
  appendFileSync(resultsFile, `${JSON.stringify({
    prompt_id: c.id, rep, prompt: c.prompt, tags: c.tags, split: c.split ?? null, grade, status: 'ok', stop_reason: t.info.resultSubtype,
    model: t.info.model, usage: t.info.usage, turns: t.info.turns, latency_s: latency,
    meta: {
      cost_usd: t.info.costUsd, changed: endState.changed, skills_invoked: skills, candidates: judged.candidates,
      feature_order: judged.featureOrder, candidate_in_product: judged.candidateInProduct, verdicts: judged.verdicts, problems,
      judge_model: judged.model, judge_usage: judged.usage, judge_cost_usd: judged.cost,
    },
  })}\n`);
  // Only a row scored now reaches the history; rows already in results.jsonl were counted when scored.
  if (recording) {
    recordRow(history, opts.suite, { prompt_id: c.id, grade }, { lowerRuns: tiers.lowerRuns });
    saveHistory(historyPath, history);
  }
  console.log(`${id}: ${JSON.stringify(grade)} skills=${skills.join(',') || '-'} changed=${endState.changed.join(',') || '-'} ${latency.toFixed(0)}s`);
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
