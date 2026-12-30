#!/usr/bin/env node
// Shared runner for skill evals: one entry point that takes the skill's name.
//   node skill-evals/run.mjs --skill commit --suite first-version --variant v0 --access subscription --max-usd 3
// A suite is a folder in skill-evals/<skill>/ or skill-evals/<skill>/regression/ holding:
//   cases.jsonl    one case per line: id, prompt, and baseline_prompt, optional, the same request in words
//                  for --no-skill, where dropping the command leaves too little
//   fixtures.mjs   build(root, id) makes the situation under <root> and returns the folder to work in.
//                  Commands it puts in <root>/bin run in place of the real ones and are allowed.
//                  `skills`, optional, names other skills of this repository to install beside the one
//                  under test, with --no-skill too. `reads`, optional, lists the URLs of files and folders
//                  outside the suite that it or its grader uses, so changing one never reuses old rows.
//                  `permission`, optional, is the trial's permission mode. acceptEdits, the default, refuses
//                  every write under .claude/; auto has each one reviewed, and a trial it refuses a write is
//                  not scored. `settings`, optional, holds environment variables for the trial's Claude Code.
//                  `shell`, optional, true lets the agent run any command and use the trial's temporary
//                  folder, for a skill whose own steps chain commands freely.
//   grade.mjs      optional; grade(case, run) returns { <check>: 0 or 1 }. Without it the run only collects.
//                  run.before maps each file the start left uncommitted to its content, and run.turns is
//                  the whole exchange, as toTurns in trial.mjs gives it.
//                  run.judge(prompt, expectations, extra) asks the judge model, as judgeExpectations in
//                  judge.mjs does; what it draws counts toward --max-usd, so --trial-usd must cover it.
//                  run.session(prompt) starts a new agent in the folder the trial left, on what remains of
//                  --trial-usd, and returns { answer, calls }; what it draws counts the same way.
// --known-failures runs a suite's known-failures.jsonl, the cases that did not graduate, and records nothing.
// A suite under regression/ takes its cases and repetitions from the cell history and adds what it scores.
// Each trial installs only those skills and runs in its own temporary folder. A prompt may start with
// /<skill>; --no-skill drops that, because Claude Code answers an unknown command without calling the model.
import { spawnSync } from 'node:child_process';
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, statSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { finishRun, loadHistory, planTiers, recordRow, saveHistory } from './history.mjs';
import { answerProblem, runAgent, runQueue, toTurns } from './trial.mjs';
import { agentFlags, modelEnv, requireKey } from './claude.mjs';
import { judgeExpectations } from './judge.mjs';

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
    'known-failures': { type: 'boolean', default: false },
    reps: { type: 'string' },
    workers: { type: 'string', default: '5' },
    model: { type: 'string', default: 'claude-sonnet-5-5' },
    'judge-model': { type: 'string' },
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
if (!(trialUsd > 0)) fail('--trial-usd is the most one trial may draw in dollars, its judge included');

opts['judge-model'] ??= opts.model === 'claude-opus-5-5' ? 'claude-sonnet-5-5' : 'claude-opus-5-5';
if (opts.model === opts['judge-model']) fail('the judge must be a different model from the agent under test');

const root = join(here, opts.skill);
const casesFile = opts['known-failures'] ? 'known-failures.jsonl' : 'cases.jsonl';
const suiteDir = [join(root, opts.suite), join(root, 'regression', opts.suite)].find((dir) => existsSync(join(dir, casesFile)));
if (!suiteDir) fail(`no suite ${opts.suite} for ${opts.skill}`);
const readRows = (file) => (existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line)) : []);
const wanted = opts.cases?.split(',');
let cases = readRows(join(suiteDir, casesFile)).filter((c) => !wanted || wanted.includes(c.id));
// Only runs of the current skill text reach the cell history, so a --no-skill baseline runs every case and records nothing.
const historyFile = join(root, 'regression/cell-history.json');
const history = suiteDir === join(root, 'regression', opts.suite) && !opts['no-skill'] && !opts['known-failures'] ? loadHistory(historyFile) : null;
const tiers = history && planTiers(history, opts.suite, opts.model);
if (history) {
  const own = history.suites[opts.suite].reps;
  if (opts.reps !== undefined && Number(opts.reps) !== own) fail(`${opts.suite} runs at ${own} reps, as its cell history records; drop --reps`);
  cases = cases.filter((c) => tiers.runsCase(c.id));
}
const reps = history ? history.suites[opts.suite].reps : Number(opts.reps ?? 1);
// The inputs and grader a row was scored with, so a changed suite never reuses old rows.
const suiteHash = createHash('sha256');
const hashFolder = (dir, hash = suiteHash) => { for (const file of readdirSync(dir, { recursive: true, withFileTypes: true }).filter((f) => f.isFile()).map((f) => join(f.parentPath, f.name)).sort()) hash.update(file.slice(dir.length)).update(readFileSync(file)); return hash; };
hashFolder(suiteDir);
const { build, skills: companions = [], reads = [], shell = false, permission = 'acceptEdits', settings = {} } = await import(join(suiteDir, 'fixtures.mjs'));
const skillFolder = (name) => realpathSync(join(repoRoot, '.claude/skills', name));
for (const name of companions) hashFolder(skillFolder(name));
for (const path of reads.map((url) => fileURLToPath(url))) if (statSync(path).isDirectory()) hashFolder(path); else suiteHash.update(readFileSync(path));
const suiteSha = suiteHash.digest('hex').slice(0, 12);
const grade = existsSync(join(suiteDir, 'grade.mjs')) ? (await import(join(suiteDir, 'grade.mjs'))).grade : null;

// The whole folder: a skill keeps part of its text in templates and references.
const skillSha = opts['no-skill'] ? 'none' : hashFolder(skillFolder(opts.skill), createHash('sha256')).digest('hex').slice(0, 12);

const env = modelEnv(opts.access);

const outDir = resolve(opts.out ?? join(repoRoot, '.claude/hillclimb', opts.skill, opts.suite), opts.variant);
const resultsFile = join(outDir, 'results.jsonl');
const errorsFile = join(outDir, 'errors.jsonl');
mkdirSync(join(outDir, 'traces'), { recursive: true });
const sameRun = (row) => row.skill_sha === skillSha && row.suite_sha === suiteSha && row.model.startsWith(opts.model) && row.access === opts.access && (row.judge_model ?? opts['judge-model']) === opts['judge-model'];
if (readRows(resultsFile).some((row) => !sameRun(row))) fail(`${opts.variant} holds rows from another skill text, suite content, model, or access; use a new --variant`);
const done = new Set(readRows(resultsFile).map((row) => `${row.prompt_id}#${row.rep}`));
const todo = [];
for (let rep = 0; rep < reps; rep += 1) for (const c of cases) if (!done.has(`${c.id}#${rep}`)) todo.push({ c, rep });

// Everything this work already drew counts toward the approved spend, whatever the variant or outcome.
const priorVariants = spawnSync('find', [dirname(outDir), '-name', 'results.jsonl', '-o', '-name', 'errors.jsonl'], { encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
let spent = priorVariants.flatMap(readRows).reduce((sum, row) => sum + (row.cost_usd ?? 0), 0);
console.log(`${opts.skill}/${opts.suite} ${opts.variant}: skill ${skillSha}, ${opts.model} on ${opts.access}; ${done.size} done, ${todo.length} to run; $${spent.toFixed(2)} of $${maxUsd} drawn`);

if (todo.length) await requireKey(env);

function runClaude(work, scratch, bin, prompt, rawFile, usd = trialUsd) {
  const args = ['-p', prompt, ...agentFlags,
    '--max-budget-usd', String(usd), '--permission-mode', permission, '--model', opts.model,
    ...(shell ? ['--add-dir', scratch, '--append-system-prompt', `Scratchpad directory: ${scratch}. Put temporary files there, not in /tmp or the repository.`] : []), '--allowedTools',
    ...(shell ? ['Bash'] : []), 'Read', 'Edit', 'Write', 'Glob', 'Grep', 'Skill', ...['git', 'ls', 'cat', 'find', 'grep', 'sed', 'head', 'tail', 'diff', 'wc', 'echo', 'node', 'npm test', 'npm run', ...(existsSync(bin) ? readdirSync(bin) : [])].map((name) => `Bash(${name}:*)`)];
  // gh finds no login in an empty config folder, so no trial reaches GitHub.
  return runAgent(args, { cwd: work, env: { ...env, ...settings, PATH: `${bin}:${env.PATH}`, TMPDIR: scratch, GH_CONFIG_DIR: scratch }, timeoutMs: Number(opts['timeout-s']) * 1000, rawFile });
}

async function trial({ c, rep }) {
  const id = `${c.id}_rep${rep}`;
  const words = c.baseline_prompt ?? (c.prompt.startsWith(`/${opts.skill} `) ? c.prompt.slice(opts.skill.length + 2) : c.prompt);
  const prompt = opts['no-skill'] ? words : c.prompt;
  const rawFile = join(outDir, 'traces', `${id}.jsonl`);
  // Outside any .claude/ folder: headless Claude Code denies writes under one.
  const base = realpathSync(mkdtempSync(join(tmpdir(), `${opts.skill}-${opts.variant}-${id}-`)));
  const scratch = join(base, 'tmp');
  mkdirSync(scratch);
  const work = build(base, c.id);
  for (const name of opts['no-skill'] ? companions : [opts.skill, ...companions]) {
    const source = skillFolder(name);
    cpSync(source, join(work, '.claude/skills', name), { recursive: true, filter: (src) => !/^\/agents(\/|$)/.test(src.slice(source.length)) });
  }
  const startHead = spawnSync('git', ['-C', work, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout.trim() || null;
  const dirty = spawnSync('git', ['-C', work, 'status', '--porcelain', '-z', '--no-renames', '--untracked-files=all'], { encoding: 'utf8' }).stdout.split('\0').filter(Boolean).map((line) => line.slice(3));
  const before = Object.fromEntries(dirty.filter((path) => existsSync(join(work, path))).map((path) => [path, readFileSync(join(work, path), 'utf8')]));
  const started = Date.now();
  const t = await runClaude(work, scratch, join(base, 'bin'), prompt, rawFile);
  // A run that ended without a result, such as one that timed out, may have drawn all it was allowed.
  const cost = t.info.costUsd ?? trialUsd;
  spent += cost;
  const shared = { prompt_id: c.id, rep, skill_sha: skillSha, suite_sha: suiteSha, model: t.info.model ?? opts.model, access: opts.access, metered: t.info.subscriptionLimit, cost_usd: cost, workspace: work, start_head: startHead };
  const notScored = (problem) => {
    appendFileSync(errorsFile, `${JSON.stringify({ ...shared, class: problem[0], detail: problem[1], at: new Date().toISOString() })}\n`);
    console.log(`${id}: ${problem.join(': ')}`);
    return problem;
  };
  const problem = answerProblem(t, opts, { deniedWrites: permission === 'auto' });
  if (problem) return notScored(problem);
  const judge = async (prompt, expectations, extra) => {
    const answer = await judgeExpectations(prompt, expectations, { env, model: opts['judge-model'] }, extra);
    const drawn = answer.cost ?? trialUsd; // as for the agent, a call that ended without a result
    shared.judge_model = opts['judge-model'];
    shared.cost_usd += drawn;
    spent += drawn;
    if (answer.error) throw new Error(answer.error);
    appendFileSync(join(outDir, 'traces', `${id}_judge.jsonl`), `${JSON.stringify(answer.verdicts)}\n`);
    return answer;
  };
  let sessions = 0;
  const session = async (prompt) => {
    const usd = trialUsd - shared.cost_usd;
    if (usd <= 0) throw new Error('nothing left of --trial-usd for another session');
    const next = await runClaude(work, scratch, join(base, 'bin'), prompt, join(outDir, 'traces', `${id}_session${sessions += 1}.jsonl`), usd);
    const drawn = next.info.costUsd ?? usd;
    shared.cost_usd += drawn;
    spent += drawn;
    const trouble = answerProblem(next, opts, { turn: `session ${sessions}`, deniedWrites: permission === 'auto' });
    if (trouble) throw new Error(trouble.join(': '));
    return { answer: next.info.resultText, calls: next.info.calls };
  };
  const run = { work, startHead, before, answer: t.info.resultText, calls: t.info.calls, turns: toTurns(rawFile, prompt), denied: t.info.permissionDenials.map((d) => d.tool_input?.command ?? d.tool_name), judge, session };
  let scored = null;
  try {
    scored = grade ? await grade(c, run) : null;
  } catch (error) {
    return notScored(['judge', String(error?.stack ?? error).slice(0, 2000)]);
  }
  const row = {
    ...shared, prompt, grade: scored, status: 'ok', answer: run.answer, denied: run.denied,
    skill_loaded: run.calls.some((call) => call.name === 'Skill'), usage: t.info.usage, latency_s: (Date.now() - started) / 1000,
  };
  appendFileSync(resultsFile, `${JSON.stringify(row)}\n`);
  if (history) {
    recordRow(history, opts.suite, row, tiers);
    saveHistory(historyFile, history);
  }
  console.log(`${id}: ${row.grade ? JSON.stringify(row.grade) : 'collected'} ${row.latency_s.toFixed(0)}s $${row.cost_usd.toFixed(2)}`);
}

// A trial starts only when the approved spend covers it on top of everything the running ones may still draw.
const left = await runQueue(todo, Number(opts.workers), trial, errorsFile, { mayStart: (running) => spent + (running + 1) * trialUsd <= maxUsd });
if (left) console.log(`${left} not run; $${spent.toFixed(2)} of the approved $${maxUsd} drawn`);
if (history) {
  const scored = new Set(readRows(resultsFile).map((row) => `${row.prompt_id}#${row.rep}`));
  const complete = finishRun(history, opts.suite, { model: opts.model, lowerRuns: tiers.lowerRuns, scored });
  if (complete) saveHistory(historyFile, history);
  console.log(complete ? 'cell history: run complete' : 'cell history: run incomplete; rerun the same variant to finish it');
}
console.log(`drawn so far: $${spent.toFixed(2)} (API equivalent); ${resultsFile}`);
