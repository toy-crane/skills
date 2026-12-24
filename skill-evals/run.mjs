#!/usr/bin/env node
// Shared runner for skill evals: one entry point that takes the skill's name.
//   node skill-evals/run.mjs --skill commit --suite first-version --variant v0 --access subscription --max-usd 3
// A suite is a folder in skill-evals/<skill>/ or skill-evals/<skill>/regression/ holding:
//   cases.jsonl    one case per line: id, prompt
//   fixtures.mjs   build(root, id) makes the situation under <root> and returns the folder to work in
//   grade.mjs      optional; grade(case, run) returns { <check>: 0 or 1 }. Without it the run only collects.
//                  run.before maps each file the start left uncommitted to its content.
// A suite under regression/ takes its cases and repetitions from the cell history and adds what it scores.
// Each trial installs only the skill under test and runs in its own temporary folder.
import { spawn, spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { finishRun, loadHistory, planTiers, recordRow, saveHistory } from './audit-evals/history.mjs';
import { keyOnlyEnv, keyProblem, subscriptionLimit } from './api-access.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '..');
const { values: opts } = parseArgs({
  options: {
    skill: { type: 'string' },
    suite: { type: 'string' },
    variant: { type: 'string' },
    access: { type: 'string' },
    'max-usd': { type: 'string' },
    'trial-usd': { type: 'string', default: '0.5' },
    'no-skill': { type: 'boolean', default: false },
    cases: { type: 'string' },
    reps: { type: 'string' },
    workers: { type: 'string', default: '5' },
    model: { type: 'string', default: 'claude-sonnet-5-5' },
    'timeout-s': { type: 'string', default: '600' },
    out: { type: 'string' },
  },
});
const fail = (message) => { console.error(message); process.exit(2); };
for (const name of ['skill', 'suite', 'variant', 'access', 'max-usd']) if (!opts[name]) fail(`--${name} is required`);
if (!['api', 'subscription'].includes(opts.access)) fail('--access must be api or subscription');
const maxUsd = Number(opts['max-usd']);
if (!(maxUsd > 0)) fail('--max-usd is the approved spend in dollars');
const trialUsd = Number(opts['trial-usd']);
if (!(trialUsd > 0)) fail('--trial-usd is the most one trial may draw in dollars');

const root = join(here, opts.skill);
const suiteDir = [join(root, opts.suite), join(root, 'regression', opts.suite)].find((dir) => existsSync(join(dir, 'cases.jsonl')));
if (!suiteDir) fail(`no suite ${opts.suite} for ${opts.skill}`);
const readRows = (file) => (existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)) : []);
const wanted = opts.cases?.split(',');
let cases = readRows(join(suiteDir, 'cases.jsonl')).filter((c) => !wanted || wanted.includes(c.id));
// Only runs of the current skill text reach the cell history, so a --no-skill baseline runs every case and records nothing.
const historyFile = join(root, 'regression/cell-history.json');
const history = suiteDir === join(root, 'regression', opts.suite) && !opts['no-skill'] ? loadHistory(historyFile) : null;
const tiers = history && planTiers(history, opts.suite, opts.model);
if (history) {
  const own = history.suites[opts.suite].reps;
  if (opts.reps !== undefined && Number(opts.reps) !== own) fail(`${opts.suite} runs at ${own} reps, as its cell history records; drop --reps`);
  cases = cases.filter((c) => tiers.runsCase(c.id));
}
const reps = history ? history.suites[opts.suite].reps : Number(opts.reps ?? 1);
// The inputs and grader a row was scored with, so a changed suite never reuses old rows.
const suiteHash = createHash('sha256');
for (const file of readdirSync(suiteDir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)).sort()) suiteHash.update(file.slice(suiteDir.length)).update(readFileSync(file));
const suiteSha = suiteHash.digest('hex').slice(0, 12);
const { build } = await import(join(suiteDir, 'fixtures.mjs'));
const grade = existsSync(join(suiteDir, 'grade.mjs')) ? (await import(join(suiteDir, 'grade.mjs'))).grade : null;

const skillDir = realpathSync(join(repoRoot, '.claude/skills', opts.skill));
const skillSha = opts['no-skill'] ? 'none' : createHash('sha256').update(readFileSync(join(skillDir, 'SKILL.md'))).digest('hex').slice(0, 12);

let env = { ...process.env };
for (const name of ['GH_TOKEN', 'GITHUB_TOKEN']) delete env[name];
if (opts.access === 'api') {
  if (!env.ANTHROPIC_API_KEY) fail('API access needs ANTHROPIC_API_KEY in the environment');
  const problem = await keyProblem(env);
  if (problem) fail(problem);
  env = keyOnlyEnv(env);
} else {
  // A cloud session's variables name its own settings folder and login, which answer no child run;
  // without them the CLI uses the login of the machine it runs on.
  env = Object.fromEntries(Object.entries(env).filter(([name]) => !/^(CLAUDE|ANTHROPIC)/.test(name)));
}

const outDir = resolve(opts.out ?? join(repoRoot, '.claude/hillclimb', opts.skill, opts.suite), opts.variant);
const resultsFile = join(outDir, 'results.jsonl');
const errorsFile = join(outDir, 'errors.jsonl');
mkdirSync(join(outDir, 'traces'), { recursive: true });
const sameRun = (row) => row.skill_sha === skillSha && row.suite_sha === suiteSha && row.model.startsWith(opts.model) && row.access === opts.access;
if (readRows(resultsFile).some((row) => !sameRun(row))) fail(`${opts.variant} holds rows from another skill text, suite content, model, or access; use a new --variant`);
const done = new Set(readRows(resultsFile).map((row) => `${row.prompt_id}#${row.rep}`));
const todo = [];
for (let rep = 0; rep < reps; rep += 1) for (const c of cases) if (!done.has(`${c.id}#${rep}`)) todo.push({ c, rep });

// Everything this work already drew counts toward the approved spend, whatever the variant or outcome.
const priorVariants = spawnSync('find', [dirname(outDir), '-name', 'results.jsonl', '-o', '-name', 'errors.jsonl'], { encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
let spent = priorVariants.flatMap(readRows).reduce((sum, row) => sum + (row.cost_usd ?? 0), 0);
console.log(`${opts.skill}/${opts.suite} ${opts.variant}: skill ${skillSha}, ${opts.model} on ${opts.access}; ${done.size} done, ${todo.length} to run; $${spent.toFixed(2)} of $${maxUsd} drawn`);

function runClaude(work, scratch, c) {
  const args = ['-p', c.prompt, '--setting-sources', 'project', '--strict-mcp-config', '--output-format', 'stream-json', '--verbose',
    '--max-budget-usd', String(trialUsd), '--permission-mode', 'acceptEdits', '--model', opts.model, '--allowedTools',
    'Read', 'Edit', 'Write', 'Glob', 'Grep', 'Skill', ...['git', 'ls', 'cat', 'find', 'grep', 'sed', 'head', 'tail', 'diff', 'wc', 'echo', 'node', 'npm test', 'npm run'].map((name) => `Bash(${name}:*)`)];
  return new Promise((settle) => {
    // gh finds no login in an empty config folder, so no trial reaches GitHub.
    const child = spawn('claude', args, { cwd: work, env: { ...env, TMPDIR: scratch, GH_CONFIG_DIR: scratch }, stdio: ['ignore', 'pipe', 'pipe'] });
    let raw = '';
    let stderr = '';
    let timedOut = false;
    child.stdout.on('data', (chunk) => { raw += chunk; });
    child.stderr.on('data', (chunk) => { stderr += chunk; });
    const timer = setTimeout(() => { timedOut = true; child.kill('SIGKILL'); }, Number(opts['timeout-s']) * 1000);
    child.on('close', () => { clearTimeout(timer); settle({ raw, stderr, timedOut }); });
  });
}

async function trial({ c, rep }) {
  const id = `${c.id}_rep${rep}`;
  // Outside any .claude/ folder: headless Claude Code denies writes under one.
  const base = realpathSync(mkdtempSync(join(tmpdir(), `${opts.skill}-${opts.variant}-${id}-`)));
  const scratch = join(base, 'tmp');
  mkdirSync(scratch);
  const work = build(base, c.id);
  if (!opts['no-skill']) cpSync(skillDir, join(work, '.claude/skills', opts.skill), { recursive: true, filter: (src) => !/^\/agents(\/|$)/.test(src.slice(skillDir.length)) });
  const startHead = spawnSync('git', ['-C', work, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout.trim() || null;
  const dirty = spawnSync('git', ['-C', work, 'status', '--porcelain', '-z', '--no-renames', '--untracked-files=all'], { encoding: 'utf8' }).stdout.split('\0').filter(Boolean).map((line) => line.slice(3));
  const before = Object.fromEntries(dirty.filter((path) => existsSync(join(work, path))).map((path) => [path, readFileSync(join(work, path), 'utf8')]));
  const started = Date.now();
  const { raw, stderr, timedOut } = await runClaude(work, scratch, c);
  const events = raw.split('\n').flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } });
  writeFileSync(join(outDir, 'traces', `${id}.json`), `${JSON.stringify(events, null, 1)}\n`);
  const init = events.find((e) => e.type === 'system' && e.subtype === 'init');
  const result = events.findLast((e) => e.type === 'result');
  // A run that ended without a result, such as one that timed out, may have drawn all it was allowed.
  const cost = result?.total_cost_usd ?? trialUsd;
  spent += cost;
  const metered = events.map(subscriptionLimit).find(Boolean) ?? null;
  const problem = timedOut ? 'timeout'
    : result?.subtype !== 'success' ? `harness: ${result?.subtype ?? stderr.slice(0, 300)}`
    : result.is_error ? `api-error: ${String(result.result).slice(0, 300)}`
    : !init?.model?.startsWith(opts.model) ? `served-model-mismatch: ${init?.model}`
    : opts.access === 'api' && metered ? `access-mismatch: metered against ${metered}`
    : null;
  const shared = { prompt_id: c.id, rep, skill_sha: skillSha, suite_sha: suiteSha, model: init?.model ?? opts.model, access: opts.access, metered, cost_usd: cost, workspace: work, start_head: startHead };
  if (problem) {
    appendFileSync(errorsFile, `${JSON.stringify({ ...shared, problem })}\n`);
    console.log(`${id}: ${problem}`);
    return;
  }
  const calls = events.filter((e) => e.type === 'assistant').flatMap((e) => e.message.content).filter((block) => block.type === 'tool_use');
  const run = { work, startHead, before, answer: result.result, calls, denied: (result.permission_denials ?? []).map((d) => d.tool_input?.command ?? d.tool_name) };
  const row = {
    ...shared, prompt: c.prompt, grade: grade ? await grade(c, run) : null, status: 'ok', answer: run.answer, denied: run.denied,
    skill_loaded: calls.some((call) => call.name === 'Skill'), usage: result.usage, latency_s: (Date.now() - started) / 1000,
  };
  appendFileSync(resultsFile, `${JSON.stringify(row)}\n`);
  if (history) {
    recordRow(history, opts.suite, row, tiers);
    saveHistory(historyFile, history);
  }
  console.log(`${id}: ${row.grade ? JSON.stringify(row.grade) : 'collected'} ${row.latency_s.toFixed(0)}s $${cost.toFixed(2)}`);
}

let next = 0;
let running = 0;
// A trial starts only when the approved spend covers it on top of everything the running ones may still draw.
const affordable = () => spent + (running + 1) * trialUsd <= maxUsd;
await Promise.all(Array.from({ length: Math.min(Number(opts.workers), todo.length) }, async () => {
  while (next < todo.length && affordable()) {
    running += 1;
    try { await trial(todo[next++]); } finally { running -= 1; }
  }
}));
if (next < todo.length) console.log(`stopped at the approved spend with ${todo.length - next} not run`);
if (history) {
  const scored = new Set(readRows(resultsFile).map((row) => `${row.prompt_id}#${row.rep}`));
  const complete = finishRun(history, opts.suite, { model: opts.model, lowerRuns: tiers.lowerRuns, scored });
  if (complete) saveHistory(historyFile, history);
  console.log(complete ? 'cell history: run complete' : 'cell history: run incomplete; rerun the same variant to finish it');
}
console.log(`drawn so far: $${spent.toFixed(2)} (API equivalent); ${resultsFile}`);
