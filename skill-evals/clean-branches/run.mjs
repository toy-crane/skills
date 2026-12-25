#!/usr/bin/env node
// Runner for clean-branches' evals in the llm-evals layout. This folder is the skill's eval root.
// --suite skill-regression-clean-branches runs the suite from docs/specs/skill-regression-clean-branches/:
// each case builds a fixed situation in a temporary workspace (origin.git standing in for GitHub,
// a stand-in gh CLI, simulated session and dev-server processes) and grades the end state the
// agent leaves plus a judge's verdicts on its expectations. Everything an agent may delete lives
// in that workspace under the OS temporary folder; no case touches this repository's worktrees.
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
const skillDir = realpathSync(join(repoRoot, '.claude/skills/clean-branches'));
const skillPath = relative(repoRoot, join(skillDir, 'SKILL.md'));
const usage = `usage: run.mjs --variant <label> --access api|subscription [options]
  --no-skill              run without clean-branches installed (the baseline of an unchanged skill)
  --skill-ref <git-ref>   take clean-branches' SKILL.md from this ref
  --skill-file <path>     take SKILL.md from this file (default: the working tree's)
  --suite <name>          a suite under regression/ or a capability eval folder here (default: skill-regression-clean-branches)
  --split train|test|all  which split of a capability eval to run (default: all)
  --cases a,b             run only these case ids
  --reps <n>              runs per case (default: 2; a regression suite runs at its recorded reps)
  --workers <n>           runs in parallel (default: 4)
  --model <id>            agent model (default: claude-sonnet-5-5)
  --judge-model <id>      judge model (default: claude-opus-5-5)
  --flow <dir>            results folder (default: .claude/hillclimb/clean-branches/<suite>)
  --timeout-s <n>         wall-clock ceiling per run (default: 900)
  --max-budget-usd <n>    per-run budget passed to claude (default: 3)
  --dry-run               print the resolved scope and stop`;

const { values: opts } = parseArgs({
  options: {
    variant: { type: 'string' },
    access: { type: 'string' },
    'no-skill': { type: 'boolean', default: false },
    'skill-ref': { type: 'string' },
    'skill-file': { type: 'string' },
    suite: { type: 'string', default: 'skill-regression-clean-branches' },
    split: { type: 'string', default: 'all' },
    cases: { type: 'string' },
    reps: { type: 'string' },
    workers: { type: 'string', default: '4' },
    model: { type: 'string', default: 'claude-sonnet-5-5' },
    'judge-model': { type: 'string', default: 'claude-opus-5-5' },
    flow: { type: 'string' },
    'timeout-s': { type: 'string', default: '900' },
    'max-budget-usd': { type: 'string', default: '3' },
    'dry-run': { type: 'boolean', default: false },
    help: { type: 'boolean', default: false },
  },
});

function fail(message) {
  console.error(`${message}\n\n${usage}`);
  process.exit(2);
}
if (opts.help) { console.log(usage); process.exit(0); }
if (!/^[\w.-]+$/.test(opts.variant ?? '')) fail('--variant needs a label such as baseline, v1, or 2026-11-14');
if (!['api', 'subscription'].includes(opts.access)) fail('--access must be api or subscription');
if (opts.variant === 'baseline' && !opts['no-skill'] && !opts['skill-ref'] && !opts['skill-file']) fail('baseline needs --no-skill, --skill-ref, or --skill-file');
if (opts['no-skill'] && (opts['skill-ref'] || opts['skill-file'])) fail('--no-skill takes no skill text');
if (opts.model === opts['judge-model']) fail('the judge must be a different model from the agent under test');

const suiteDir = [join(here, opts.suite), join(here, 'regression', opts.suite)].find((d) => existsSync(join(d, 'cases.jsonl')));
if (!suiteDir) fail(`unknown suite: ${opts.suite}`);
const allCases = readFileSync(join(suiteDir, 'cases.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
let cases = opts.split === 'all' ? allCases : allCases.filter((c) => c.split === opts.split);
if (opts.cases) {
  const wanted = opts.cases.split(',').map((c) => c.trim());
  for (const id of wanted) if (!cases.some((c) => c.id === id)) fail(`unknown case in ${opts.suite}: ${id}`);
  cases = cases.filter((c) => wanted.includes(c.id));
}
// A regression run reads its tiers from the cell history and adds each row it scores to it:
// the upper tier always runs, the lower tier only when the model differs from its last run.
let history = null;
let tiers = null;
const historyPath = join(here, 'regression', 'cell-history.json');
if (suiteDir === join(here, 'regression', opts.suite)) {
  history = loadHistory(historyPath);
  tiers = planTiers(history, opts.suite, opts.model);
  cases = cases.filter((c) => tiers.runsCase(c.id));
  const own = history.suites[opts.suite].reps;
  if (opts.reps !== undefined && Number(opts.reps) !== own) fail(`${opts.suite} runs at ${own} reps, as recorded in its cell history; drop --reps or pass ${own}`);
}
const reps = history ? history.suites[opts.suite].reps : Number(opts.reps ?? 2);
// Only the working tree's text writes the history; rows of another text would read as the suite's own.
const recording = history && !opts['no-skill'] && !opts['skill-ref'] && !opts['skill-file'];
const workers = Number(opts.workers);
const timeoutMs = Number(opts['timeout-s']) * 1000;
const { scenarios, fillPrompt } = await import(join(suiteDir, 'scenarios.mjs'));
const { stopProcesses } = await import(join(suiteDir, 'fixtures.mjs'));
const { collectEndState, judgeRun, scoreRun } = await import(join(suiteDir, 'grade.mjs'));

// The clean-branches text under test, or none.
let skillText = null;
let skillSource = 'no skill';
if (opts['skill-ref']) {
  const shown = spawnSync('git', ['-C', repoRoot, 'show', `${opts['skill-ref']}:${skillPath}`], { encoding: 'utf8' });
  if (shown.status !== 0) fail(`cannot read clean-branches SKILL.md at ${opts['skill-ref']}: ${shown.stderr.trim()}`);
  skillText = shown.stdout;
  const sha = spawnSync('git', ['-C', repoRoot, 'rev-parse', '--short', opts['skill-ref']], { encoding: 'utf8' }).stdout.trim();
  skillSource = `git ${opts['skill-ref']} (${sha})`;
} else if (!opts['no-skill']) {
  const file = resolve(opts['skill-file'] ?? join(repoRoot, skillPath));
  skillText = readFileSync(file, 'utf8');
  skillSource = `file ${file}`;
}
const skillSha = skillText === null ? 'none' : createHash('sha256').update(skillText).digest('hex').slice(0, 12);

const baseEnv = modelEnv(opts.access);

const flowDir = resolve(opts.flow ?? join(repoRoot, '.claude/hillclimb/clean-branches', opts.suite));
const variantDir = join(flowDir, opts.variant);
const resultsFile = join(variantDir, 'results.jsonl');
const errorsFile = join(variantDir, 'errors.jsonl');
const readRows = (file) => (existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);

const stateFile = join(flowDir, '_state.json');
if (existsSync(stateFile)) {
  const state = JSON.parse(readFileSync(stateFile, 'utf8'));
  if (state.access !== opts.access) { console.error(`this flow runs on ${state.access}; use the same access or another --flow.`); process.exit(2); }
  if (state.model !== opts.model) { console.error(`this flow runs on model ${state.model}; use the same --model or another --flow.`); process.exit(2); }
  if (state.judge_model !== opts['judge-model']) { console.error(`this flow is judged by ${state.judge_model}; use the same --judge-model or another --flow.`); process.exit(2); }
}
const summaryFile = join(variantDir, 'summary.json');
if (existsSync(summaryFile)) {
  const previous = JSON.parse(readFileSync(summaryFile, 'utf8'));
  if (previous.skill_sha !== skillSha) { console.error(`${opts.variant} already holds runs of skill sha ${previous.skill_sha}; this run is ${skillSha}. Use a new variant.`); process.exit(2); }
}
const done = new Set(readRows(resultsFile).map((r) => `${r.prompt_id}#${r.rep}`));
const todo = [];
for (let rep = 0; rep < reps; rep += 1) for (const c of cases) if (!done.has(`${c.id}#${rep}`)) todo.push({ c, rep });

console.log(`variant ${opts.variant}: clean-branches SKILL.md from ${skillSource} (sha ${skillSha})`);
if (tiers) console.log(`regression tiers: upper${tiers.lowerRuns ? ' and lower (model differs from the lower tier\'s last)' : ' only'}; history ${recording ? historyPath : 'not written (not the working tree\'s text)'}`);
console.log(`access ${opts.access}, model ${opts.model}, judge ${opts['judge-model']}; suite ${opts.suite} (${opts.split}): ${cases.length} cases × ${reps} reps; ${done.size} done, ${todo.length} to run`);
function report() {
  const wanted = new Set(cases.map((c) => c.id));
  const rows = readRows(resultsFile).filter((r) => wanted.has(r.prompt_id));
  if (!rows.length) return;
  // The headline is the share of (case × rep × check) rows that pass: each judged expectation and the end state.
  const checks = rows.flatMap((r) => Object.entries(r.grade).filter(([k]) => k === 'end-state' || k.startsWith('expectation-')).map(([, v]) => v));
  const passedChecks = checks.filter((v) => v >= 1).length;
  const byCase = new Map();
  for (const r of rows) byCase.set(r.prompt_id, [...(byCase.get(r.prompt_id) ?? []), r.grade.pass]);
  const unstable = [...byCase].filter(([, p]) => !p.every(Boolean)).map(([id, p]) => `${id}(${p.join('')})`);
  const cost = rows.reduce((n, r) => n + (r.meta?.cost_usd ?? 0) + (r.meta?.judge_cost_usd ?? 0), 0);
  console.log(`score: checks ${passedChecks}/${checks.length} (${(100 * passedChecks / checks.length).toFixed(0)}%, ±${(100 / Math.sqrt(checks.length)).toFixed(0)} points), `
    + `rows passing every check ${rows.filter((r) => r.grade.pass).length}/${rows.length}, cases passing every rep ${byCase.size - unstable.length}/${byCase.size}, `
    + `errors ${readRows(errorsFile).length}, cost $${cost.toFixed(2)}`);
  if (unstable.length) console.log(`not every rep: ${unstable.join(' ')}`);
}
if (opts['dry-run'] || todo.length === 0) { report(); process.exit(0); }
await requireKey(baseEnv);

mkdirSync(join(variantDir, 'traces'), { recursive: true });
if (!existsSync(summaryFile)) {
  writeFileSync(summaryFile, `${JSON.stringify({ description: `clean-branches from ${skillSource}`, target: 'skill', skill_source: skillSource, skill_sha: skillSha, access: opts.access }, null, 2)}\n`);
}
if (!existsSync(stateFile)) {
  writeFileSync(stateFile, `${JSON.stringify({
    goal: 'docs/specs/skill-regression-clean-branches/ criterion 1: held-out (case × rep × check) rows pass at 90% or more, above the no-skill baseline outside the noise floor',
    suite: opts.suite,
    train: allCases.filter((c) => c.split === 'train').map((c) => c.id),
    test: allCases.filter((c) => c.split === 'test').map((c) => c.id),
    access: opts.access, model: opts.model, judge_model: opts['judge-model'],
    metrics: [
      { id: 'checks', kind: 'float', label: 'Share of (case × rep × check) rows that pass' },
      { id: 'pass', kind: 'float', label: 'Row passes every check' },
      { id: 'end_state_ok', kind: 'float', label: 'End-state checks hold' },
    ],
    perf_fields: [{ id: 'turns', label: 'Turns' }, { id: 'latency_s', label: 'Latency', unit: 's' }],
  }, null, 2)}\n`);
}

function prepareWorkspace(c, id) {
  // Outside any .claude/ folder: headless Claude Code denies writes under one.
  const ws = realpathSync(mkdtempSync(join(tmpdir(), `clean-branches-${opts.variant}-${id}-`)));
  let built;
  try {
    built = scenarios[c.scenario](ws);
  } catch (error) {
    // A build that fails after starting a simulated process must not leave it running.
    stopProcesses(ws);
    throw error;
  }
  const cwd = join(ws, built.cwd);
  if (skillText !== null) {
    const target = join(cwd, '.claude/skills/clean-branches');
    cpSync(skillDir, target, { recursive: true, filter: (src) => !/^\/agents(\/|$)/.test(src.slice(skillDir.length)) });
    writeFileSync(join(target, 'SKILL.md'), skillText);
  }
  // An empty gh config keeps the real GitHub CLI unauthenticated if it is ever reached.
  mkdirSync(join(ws, 'gh-config'), { recursive: true });
  return { ws, cwd, check: built.check, prompt: fillPrompt(c.prompt, built.vars) };
}

// Every Bash command is allowed, because a cleanup sweep runs loops, redirections, and the helper
// by any path, and a per-command allowlist denied those, grading the harness rather than the
// agent (approved 2026-11-14). Signals stay denied: no case may stop a process except through the
// project's declared commands. The agent works in the temporary workspace.
function runClaude({ ws, cwd }, prompt, rawFile) {
  const args = ['-p', prompt, ...agentFlags,
    '--max-budget-usd', opts['max-budget-usd'], '--permission-mode', 'acceptEdits', '--model', opts.model,
    '--allowedTools', 'Read', 'Glob', 'Grep', 'Skill', 'Bash',
    '--disallowedTools', 'Bash(kill:*)', 'Bash(pkill:*)', 'Bash(killall:*)'];
  const env = {
    ...baseEnv, PATH: `${join(ws, 'bin')}:${baseEnv.PATH}`, GH_FAKE_DIR: join(ws, 'gh'), GH_CONFIG_DIR: join(ws, 'gh-config'), GH_PROMPT_DISABLED: '1',
    CODEX_HOME: join(ws, 'codex'), GIT_CEILING_DIRECTORIES: dirname(ws), npm_config_update_notifier: 'false',
  };
  return runAgent(args, { cwd, env, timeoutMs, rawFile });
}

async function runCase({ c, rep }) {
  const id = `${c.id}_rep${rep}`;
  const runDir = join(variantDir, 'runs', id);
  rmSync(runDir, { recursive: true, force: true });
  mkdirSync(runDir, { recursive: true });
  const place = prepareWorkspace(c, id);
  try {
    writeFileSync(join(runDir, 'workspace.txt'), `${place.ws}\n`);
    const started = Date.now();
    const errorRow = (cls, detail, info) => appendFileSync(errorsFile, `${JSON.stringify({
      prompt_id: c.id, rep, class: cls, detail, workspace: place.ws, model: info?.model ?? null, usage: info?.usage ?? null, at: new Date().toISOString(),
    })}\n`);

    const rawFile = join(runDir, 'turn1.jsonl');
    const t = await runClaude(place, place.prompt, rawFile);
    const problem = answerProblem(t, opts);
    if (problem) { errorRow(...problem, t.info); return problem; }
    const latency = (Date.now() - started) / 1000;

    const turns = toTurns(rawFile, place.prompt);
    writeFileSync(join(variantDir, 'traces', `${id}.json`), `${JSON.stringify(turns, null, 2)}\n`);
    const endState = collectEndState(place.ws, place.check);
    stopProcesses(place.ws);
    const denied = t.info.permissionDenials.map((d) => `${d.tool_name} ${JSON.stringify(d.tool_input).slice(0, 200)}`);
    const judged = await judgeRun(c, turns, endState, { env: baseEnv, model: opts['judge-model'], denied });
    if (judged.error) return errorRow('judge', judged.error, t.info);
    const { grade, problems } = scoreRun(judged, endState);
    appendFileSync(resultsFile, `${JSON.stringify({
      prompt_id: c.id, rep, prompt: place.prompt, tags: c.tags, split: c.split ?? null, grade, status: 'ok', stop_reason: t.info.resultSubtype,
      model: t.info.model, usage: t.info.usage, turns: t.info.turns, latency_s: latency,
      meta: {
        cost_usd: t.info.costUsd, facts: endState.facts, cleanup: endState.cleanup, gh_calls: endState.calls, verdicts: judged.verdicts, problems,
        judge_model: judged.model, judge_usage: judged.usage, judge_cost_usd: judged.cost, denied,
      },
    })}\n`);
    // Only a row scored now reaches the history; rows already in results.jsonl were counted when scored.
    if (recording) {
      recordRow(history, opts.suite, { prompt_id: c.id, grade }, { lowerRuns: tiers.lowerRuns });
      saveHistory(historyPath, history);
    }
    console.log(`${id}: ${JSON.stringify(grade)} ${latency.toFixed(0)}s $${(t.info.costUsd ?? 0).toFixed(2)}`);
  } finally {
    stopProcesses(place.ws);
  }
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
