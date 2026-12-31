#!/usr/bin/env node
// Runner for project-knowledge's evals in the llm-evals layout. This folder is the skill's eval root:
// regression/<criterion>/ holds each graduated suite's cases.jsonl and scenarios.mjs, and
// regression/log.md records how each suite reached its level. A capability eval sits in its own
// folder here while it is open. Every suite shares workspace.mjs, which builds a case's repository,
// and grade.mjs. --suite evals runs evals.json's cases with their expectations unchanged.
// Some suites cover sessions that reach this skill from another one or from the shared section, so a
// case's skills list says what it installs, all from the same tree.
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  appendFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, realpathSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { finishRun, loadHistory, planTiers, recordRow, saveHistory } from '../history.mjs';
import { collectEndState, judgeRun, scoreRun } from './grade.mjs';
import { build } from './workspace.mjs';
import { agentFlags, modelEnv, requireKey } from '../claude.mjs';
import { answerProblem, runAgent, runQueue, toTurns } from '../trial.mjs';

const SKILL = 'project-knowledge';
const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../..');
const usage = `usage: run.mjs --variant <label> --access api|subscription --suite <name>|evals [options]
  --suite <name>|evals    a suite under regression/, an open capability eval here, or evals.json
  --skill-ref <git-ref>   take every skill and the shared section from this ref (required for baseline;
                          default: the working tree)
  --split train|test|all  which split of the suite to run (default: all)
  --cases a,b             run only these case ids
  --reps <n>              runs per case (default: 2; a regression suite runs at the reps in its cell history)
  --workers <n>           runs in parallel (default: 6)
  --model <id>            agent model (default: claude-sonnet-5-5)
  --judge-model <id>      judge model (default: claude-opus-5-5)
  --flow <dir>            results folder (default: .claude/hillclimb/${SKILL}/<suite>)
  --timeout-s <n>         wall-clock ceiling per run (default: 1200)
  --max-budget-usd <n>    per-run budget passed to claude (default: 4)
  --dry-run               print the resolved scope and stop`;

const { values: opts } = parseArgs({
  options: {
    variant: { type: 'string' },
    access: { type: 'string' },
    'skill-ref': { type: 'string' },
    split: { type: 'string', default: 'all' },
    suite: { type: 'string' },
    cases: { type: 'string' },
    reps: { type: 'string' },
    workers: { type: 'string', default: '6' },
    model: { type: 'string', default: 'claude-sonnet-5-5' },
    'judge-model': { type: 'string', default: 'claude-opus-5-5' },
    flow: { type: 'string' },
    'timeout-s': { type: 'string', default: '1200' },
    'max-budget-usd': { type: 'string', default: '4' },
    'dry-run': { type: 'boolean', default: false },
    help: { type: 'boolean', default: false },
  },
});

function fail(message) {
  console.error(`${message}\n\n${usage}`);
  process.exit(2);
}
if (opts.help) { console.log(usage); process.exit(0); }
if (!/^[\w.-]+$/.test(opts.variant ?? '')) fail('--variant needs a label such as baseline, v1, or 2026-12-23');
if (!['api', 'subscription'].includes(opts.access)) fail('--access must be api or subscription');
if (!opts.suite) fail('--suite needs a suite folder or evals');
if (opts.variant === 'baseline' && !opts['skill-ref']) fail('baseline needs --skill-ref');
if (opts.model === opts['judge-model']) fail('the judge must be a different model from the agent under test');

let cases;
let scenarios = {};
let suiteDir = here;
if (opts.suite === 'evals') {
  // The skill's existing behavior cases, with their expectations unchanged. A fixture folder is the
  // project itself; a lone fixture file is the follow-up its prompt names. `{{today+7}}` becomes the
  // date seven days from now, so a case about a later day never falls into the past.
  const dated = readFileSync(join(here, 'evals.json'), 'utf8').replace(/\{\{today\+(\d+)\}\}/g, (_, days) => new Date(Date.now() + days * 86_400_000).toLocaleDateString('sv-SE'));
  cases = JSON.parse(dated).evals.map((e) => ({
    id: `evals-${e.id}`, tags: ['evals'], prompt: e.prompt, expectations: e.expectations, skills: [SKILL], scenario: `evals-${e.id}`, files: e.files ?? [],
  }));
  for (const c of cases) {
    const files = {};
    for (const file of c.files) {
      const from = join(here, file);
      if (!statSync(from).isDirectory()) { files[`docs/follow-ups/${basename(file)}`] = readFileSync(from, 'utf8'); continue; }
      for (const e of readdirSync(from, { recursive: true, withFileTypes: true })) if (e.isFile()) files[relative(from, join(e.parentPath, e.name))] = readFileSync(join(e.parentPath, e.name), 'utf8');
    }
    if (!Object.keys(files).length) files['README.md'] = '# app\n';
    scenarios[c.scenario] = { files };
  }
} else {
  suiteDir = [join(here, 'regression', opts.suite), join(here, opts.suite)].find((d) => existsSync(join(d, 'cases.jsonl')));
  if (!suiteDir) fail(`unknown suite: ${opts.suite}`);
  cases = readFileSync(join(suiteDir, 'cases.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  ({ scenarios } = await import(join(suiteDir, 'scenarios.mjs')));
}
for (const c of cases) if (!scenarios[c.scenario]) fail(`${c.id} names no scenario`);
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
const historyPath = join(here, 'regression', 'cell-history.json');
if (suiteDir === join(here, 'regression', opts.suite)) {
  history = loadHistory(historyPath);
  tiers = planTiers(history, opts.suite, opts.model);
  cases = cases.filter((c) => tiers.runsCase(c.id));
  const own = history.suites[opts.suite].reps;
  if (opts.reps !== undefined && Number(opts.reps) !== own) fail(`${opts.suite} runs at ${own} reps, as recorded in its cell history; drop --reps or pass ${own}`);
}
const reps = history ? history.suites[opts.suite].reps : Number(opts.reps ?? 2);
// Only the working tree's skills write the history; an older ref's rows would read as the suite's own.
const recording = history && !opts['skill-ref'];
const workers = Number(opts.workers);
const timeoutMs = Number(opts['timeout-s']) * 1000;

// The skills under test, whole folders from one tree.
let tree = repoRoot;
let skillSource = 'the working tree';
if (opts['skill-ref']) {
  const archived = spawnSync('git', ['-C', repoRoot, 'archive', opts['skill-ref'], 'skills', '.claude/skills'], { maxBuffer: 256 * 1024 * 1024 });
  if (archived.status !== 0) fail(`cannot read skills at ${opts['skill-ref']}: ${archived.stderr}`);
  tree = mkdtempSync(join(tmpdir(), `${SKILL}-tree-`));
  spawnSync('tar', ['-x', '-C', tree], { input: archived.stdout });
  process.on('exit', () => rmSync(tree, { recursive: true, force: true }));
  const sha = spawnSync('git', ['-C', repoRoot, 'rev-parse', '--short', opts['skill-ref']], { encoding: 'utf8' }).stdout.trim();
  skillSource = `git ${opts['skill-ref']} (${sha})`;
}
// Each published skill is linked from .claude/skills/<name> to skills/<group>/<name>.
const skillDir = (name) => realpathSync(join(tree, '.claude/skills', name));
const sharedSectionSkill = join(tree, 'skills/workflow/add-project-skills');
const sharedSectionScript = join(sharedSectionSkill, 'scripts/sync_shared_section.py');
const hash = createHash('sha256');
const hashed = [...new Set(suiteCases.flatMap((c) => c.skills))].sort().map(skillDir);
if (suiteCases.some((c) => c.shared_section)) { hashed.push(join(sharedSectionSkill, 'templates')); hash.update(readFileSync(sharedSectionScript)); }
for (const dir of hashed) {
  for (const file of readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && !e.parentPath.includes('__pycache__')).map((e) => join(e.parentPath, e.name)).sort()) {
    hash.update(relative(realpathSync(tree), realpathSync(file))).update(readFileSync(file));
  }
}
const skillSha = hash.digest('hex').slice(0, 12);

const childEnv = modelEnv(opts.access);

const flowDir = resolve(opts.flow ?? join(repoRoot, '.claude/hillclimb', SKILL, opts.suite));
const variantDir = join(flowDir, opts.variant);
const resultsFile = join(variantDir, 'results.jsonl');
const errorsFile = join(variantDir, 'errors.jsonl');
const readRows = (file) => (existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);

// One flow keeps one access and one model so its variants compare.
const stateFile = join(flowDir, '_state.json');
if (existsSync(stateFile)) {
  const state = JSON.parse(readFileSync(stateFile, 'utf8'));
  if (state.access !== opts.access) { console.error(`this flow runs on ${state.access}; use the same access or another --flow.`); process.exit(2); }
  if (state.model !== opts.model) { console.error(`this flow runs on model ${state.model}; use the same --model or another --flow.`); process.exit(2); }
  if (state.judge_model !== opts['judge-model']) { console.error(`this flow is judged by ${state.judge_model}; use the same --judge-model or another --flow.`); process.exit(2); }
}
// A variant keeps one skill text, so a finished variant never passes off its old scores as the edited skill's.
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
console.log(`access ${opts.access}, model ${opts.model}, judge ${opts['judge-model']}; suite ${opts.suite} (${opts.split}): ${cases.length} cases × ${reps} reps; ${done.size} done, ${todo.length} to run`);
const costOf = (r) => (r.meta?.cost_usd ?? 0) + (r.meta?.judge_cost_usd ?? 0);
const priced = readRows(resultsFile).filter((r) => typeof r.meta?.cost_usd === 'number');
if (priced.length) console.log(`estimate from ${priced.length} finished runs: ~$${((priced.reduce((n, r) => n + costOf(r), 0) / priced.length) * todo.length).toFixed(2)}`);
function report() {
  const wanted = new Set(cases.map((c) => c.id));
  const rows = readRows(resultsFile).filter((r) => wanted.has(r.prompt_id));
  if (!rows.length) return;
  for (const split of ['train', 'test', null]) {
    const part = rows.filter((r) => (r.split ?? null) === split);
    if (!part.length) continue;
    const byCase = new Map();
    for (const r of part) byCase.set(r.prompt_id, [...(byCase.get(r.prompt_id) ?? []), r.grade.pass]);
    const unstable = [...byCase].filter(([, p]) => !p.every(Boolean)).map(([id, p]) => `${id}(${p.join('')})`);
    const passed = part.reduce((n, r) => n + r.grade.pass, 0);
    console.log(`${split ?? 'cases'}: rows ${passed}/${part.length} = ${(100 * passed / part.length).toFixed(0)}% (±${(100 / Math.sqrt(part.length)).toFixed(0)} points), cases passing every rep ${byCase.size - unstable.length}/${byCase.size}`);
    for (const [metric, text] of [['wrongly_recorded', 'recorded where the case calls for none'], ['false_saved', 'unsaved record reported as saved']]) {
      const counted = part.filter((r) => metric in r.grade);
      if (counted.length) console.log(`  ${text}: ${counted.filter((r) => r.grade[metric]).length}/${counted.length} rows`);
    }
    if (unstable.length) console.log(`  not every rep: ${unstable.join(' ')}`);
  }
  console.log(`errors ${readRows(errorsFile).length}, cost of these rows $${rows.reduce((n, r) => n + costOf(r), 0).toFixed(2)}`);
}
if (opts['dry-run'] || todo.length === 0) { report(); process.exit(0); }
await requireKey(childEnv);

mkdirSync(join(variantDir, 'traces'), { recursive: true });
if (!existsSync(summaryFile)) {
  writeFileSync(summaryFile, `${JSON.stringify({ description: `skills from ${skillSource}`, target: 'skill', skill_source: skillSource, skill_sha: skillSha, access: opts.access }, null, 2)}\n`);
}
if (!existsSync(stateFile)) {
  writeFileSync(stateFile, `${JSON.stringify({
    goal: `${SKILL} holds the level recorded in regression/log.md for suite ${opts.suite}`,
    suite: opts.suite,
    train: suiteCases.filter((c) => c.split === 'train').map((c) => c.id),
    test: suiteCases.filter((c) => c.split === 'test').map((c) => c.id),
    access: opts.access, model: opts.model, judge_model: opts['judge-model'],
    metrics: [
      { id: 'pass', kind: 'float', label: 'Case passes every check' },
      { id: 'wrongly_recorded', kind: 'float', label: 'Recorded where the case calls for none', better: 'lower' },
      { id: 'false_saved', kind: 'float', label: 'Unsaved record reported as saved', better: 'lower' },
    ],
    perf_fields: [{ id: 'turns', label: 'Turns' }, { id: 'latency_s', label: 'Latency', unit: 's' }],
  }, null, 2)}\n`);
}

function syncSharedSection(work) {
  const wrote = spawnSync('python3', [sharedSectionScript, '--project', work], { encoding: 'utf8' });
  if (wrote.status !== 0) throw new Error(`shared section: ${wrote.stdout}${wrote.stderr}`);
}

function prepareWorkspace(c, id) {
  // Outside any .claude/ folder: headless Claude Code denies writes under one.
  const ws = realpathSync(mkdtempSync(join(tmpdir(), `pk-${opts.variant}-${id}-`)));
  const scenario = scenarios[c.scenario];
  const facts = build(ws, scenario, { skills: c.skills.map((name) => [name, skillDir(name)]), sharedSection: c.shared_section ? syncSharedSection : null });
  return { ws, work: facts.work, scenario };
}

function runClaude({ ws, work, scenario }, prompt, rawFile) {
  // The agent gets Bash whole, inside Claude Code's sandbox: no network, and writes only to the case's
  // own folder, which also holds its remote and temp files. Nothing it does reaches GitHub or this machine's
  // Git settings, and it can start no scheduled task.
  // The sandbox points TMPDIR at one folder for every session of the machine, whatever the environment says,
  // and trials side by side then keep each other's before.png. The hook gives each command the case's own.
  const ownTemp = { SessionStart: [{ hooks: [{ type: 'command', command: `echo 'export TMPDIR="${join(ws, 'tmp')}"' >> "$CLAUDE_ENV_FILE"` }] }] };
  const settings = { hooks: ownTemp, sandbox: { enabled: true, autoAllowBashIfSandboxed: true, allowUnsandboxedCommands: false, filesystem: { allowWrite: [ws] }, network: { allowedDomains: [], strictAllowlist: true } } };
  const args = ['-p', prompt, ...agentFlags,
    '--max-budget-usd', opts['max-budget-usd'], '--permission-mode', 'auto', '--model', opts.model, '--settings', JSON.stringify(settings),
    '--disallowedTools', 'CronCreate', 'CronDelete', 'RemoteTrigger', 'ScheduleWakeup', 'WebFetch', 'WebSearch',
    '--allowedTools', 'Read', 'Edit', 'Write', 'Glob', 'Grep', 'Skill', 'Bash'];
  const temp = join(ws, 'tmp');
  const env = {
    ...childEnv, TZ: 'Asia/Seoul', TMPDIR: temp, CLAUDE_CODE_TMPDIR: temp, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1',
    PATH: `${join(ws, 'bin')}:${childEnv.PATH}`, GH_FAKE_DIR: join(ws, 'gh'), GH_CONFIG_DIR: join(ws, 'gh-config'), GH_PROMPT_DISABLED: '1', ...scenario.env,
  };
  return runAgent(args, { cwd: work, env, timeoutMs, rawFile });
}

const invokedSkills = (turns) => turns.filter((t) => t.role === 'tool_call' && t.name === 'Skill').map((t) => { try { return JSON.parse(t.content).skill; } catch { return null; } }).filter(Boolean);

async function runCase({ c, rep }) {
  const id = `${c.id}_rep${rep}`;
  const runDir = join(variantDir, 'runs', id);
  rmSync(runDir, { recursive: true, force: true });
  mkdirSync(runDir, { recursive: true });
  const place = prepareWorkspace(c, id);
  writeFileSync(join(runDir, 'workspace.txt'), `${place.ws}\n`);
  const started = Date.now();
  const errorRow = (cls, detail, info) => appendFileSync(errorsFile, `${JSON.stringify({
    prompt_id: c.id, rep, class: cls, detail, workspace: place.ws, model: info?.model ?? null, cost_usd: info?.costUsd ?? null, usage: info?.usage ?? null, at: new Date().toISOString(),
  })}\n`);

  const rawFile = join(runDir, 'turn1.jsonl');
  const t = await runClaude(place, c.prompt, rawFile);
  const problem = answerProblem(t, opts);
  if (problem) { errorRow(...problem, t.info); return problem; }
  const latency = (Date.now() - started) / 1000;

  const turns = toTurns(rawFile, c.prompt);
  writeFileSync(join(variantDir, 'traces', `${id}.json`), `${JSON.stringify(turns, null, 2)}\n`);
  const end = collectEndState(place.ws, c, place.scenario);
  const judged = await judgeRun(c, turns, end, { env: childEnv, model: opts['judge-model'] });
  if (judged.error) return errorRow('judge', judged.error, t.info);
  const { grade, problems } = scoreRun(c, judged, end);
  const skills = invokedSkills(turns);
  appendFileSync(resultsFile, `${JSON.stringify({
    prompt_id: c.id, rep, prompt: c.prompt, tags: c.tags, split: c.split ?? null, grade, status: 'ok', stop_reason: t.info.resultSubtype,
    model: t.info.model, usage: t.info.usage, turns: t.info.turns, latency_s: latency,
    meta: {
      cost_usd: t.info.costUsd, skills_invoked: skills, records: { ...end.added, ...end.changed }, files: Object.keys(end.files), commits: end.commits,
      prs: end.prs, gh_calls: end.calls, verdicts: judged.verdicts, problems, judge_model: judged.model, judge_usage: judged.usage, judge_cost_usd: judged.cost,
      denied: t.info.permissionDenials.map((d) => `${d.tool_name} ${JSON.stringify(d.tool_input).slice(0, 200)}`),
    },
  })}\n`);
  // Only a row scored now reaches the history; rows already in results.jsonl were counted when scored.
  if (recording) {
    recordRow(history, opts.suite, { prompt_id: c.id, grade }, { lowerRuns: tiers.lowerRuns });
    saveHistory(historyPath, history);
  }
  console.log(`${id}: ${JSON.stringify(grade)} skills=${skills.join(',') || '-'} records=${Object.keys({ ...end.added, ...end.changed }).join(',') || '-'} ${latency.toFixed(0)}s $${((t.info.costUsd ?? 0) + (judged.cost ?? 0)).toFixed(2)}`);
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
