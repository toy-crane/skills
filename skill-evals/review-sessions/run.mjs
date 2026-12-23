#!/usr/bin/env node
// Runner for review-sessions' evals in the llm-evals layout. This folder is the skill's eval root:
// regression/<criterion>/ holds each graduated suite, and an open capability eval sits beside this file.
// A case is an invented home folder with session logs. The skill runs there as a real Claude Code
// session, with HOME pointing at the invented home. This machine's own home folder is closed to it, and
// a trial that reaches for it is thrown away.
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync,
} from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { keyOnlyEnv, keyProblem, subscriptionLimit } from '../api-access.mjs';
import { finishRun, loadHistory, planTiers, recordRow, saveHistory } from '../audit-evals/history.mjs';

const SKILL = 'review-sessions';
const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../..');
const skillPath = `skills/workflow/${SKILL}`;
const usage = `usage: run.mjs --variant <label> --suite <name> [options]
  The key in ANTHROPIC_API_KEY or .env.local serves every trial; a subscription never does.
  --suite <name>          a suite under regression/ or an open capability eval here
  --skill-ref <git-ref>   take the skill from this ref (required for baseline; default: the working tree)
  --split train|test|all  which split to run (default: all)
  --cases a,b             run only these case ids
  --reps <n>              runs per case (default: 2; a regression suite runs at the reps in its cell history)
  --workers <n>           runs in parallel (default: 6)
  --model <id>            agent model (default: claude-sonnet-5-6)
  --judge-model <id>      judge model (default: claude-opus-5-6)
  --flow <dir>            results folder (default: .claude/hillclimb/${SKILL}/<suite>)
  --timeout-s <n>         wall-clock ceiling per step (default: 600)
  --max-budget-usd <n>    budget per step passed to claude (default: 3)
  --keep                  leave each case's home folder in place for reading
  --dry-run               print the resolved scope and the scores so far, and stop`;

const { values: opts } = parseArgs({
  options: {
    variant: { type: 'string' }, suite: { type: 'string' }, 'skill-ref': { type: 'string' }, split: { type: 'string', default: 'all' },
    cases: { type: 'string' }, reps: { type: 'string' }, workers: { type: 'string', default: '6' },
    model: { type: 'string', default: 'claude-sonnet-5-6' }, 'judge-model': { type: 'string', default: 'claude-opus-5-6' },
    flow: { type: 'string' }, 'timeout-s': { type: 'string', default: '600' }, 'max-budget-usd': { type: 'string', default: '3' },
    keep: { type: 'boolean', default: false }, 'dry-run': { type: 'boolean', default: false }, help: { type: 'boolean', default: false },
  },
});
function fail(message) { console.error(`${message}\n\n${usage}`); process.exit(2); }
if (opts.help) { console.log(usage); process.exit(0); }
if (!/^[\w.-]+$/.test(opts.variant ?? '')) fail('--variant needs a label such as baseline, v1, or 2026-12-23');
if (!opts.suite) fail('--suite needs a suite folder');
if (opts.variant === 'baseline' && !opts['skill-ref']) fail('baseline needs --skill-ref');
if (opts.model === opts['judge-model']) fail('the judge must be a different model from the agent under test');

const suiteDir = [join(here, 'regression', opts.suite), join(here, opts.suite)].find((d) => existsSync(join(d, 'cases.jsonl')));
if (!suiteDir) fail(`unknown suite: ${opts.suite}`);
const suiteCases = readFileSync(join(suiteDir, 'cases.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
const { scenarios } = await import(join(suiteDir, 'scenarios.mjs'));
const { build, localDay } = await import(join(suiteDir, 'fixtures.mjs'));
const { PROHIBITED, gradeRecord, judgeExpectations, judgeList } = await import(join(suiteDir, 'grade.mjs'));
let cases = suiteCases.filter((c) => opts.split === 'all' || c.split === opts.split);
if (opts.cases) {
  const wanted = opts.cases.split(',').map((c) => c.trim());
  for (const id of wanted) if (!cases.some((c) => c.id === id)) fail(`unknown case in ${opts.suite}: ${id}`);
  cases = cases.filter((c) => wanted.includes(c.id));
}
// A regression run reads its tiers from the cell history and adds each row it scores to it.
const historyPath = join(here, 'regression/cell-history.json');
const history = suiteDir === join(here, 'regression', opts.suite) ? loadHistory(historyPath) : null;
const tiers = history ? planTiers(history, opts.suite, opts.model) : null;
if (tiers) cases = cases.filter((c) => tiers.runsCase(c.id));
if (history && opts.reps !== undefined && Number(opts.reps) !== history.suites[opts.suite].reps) fail(`${opts.suite} runs at ${history.suites[opts.suite].reps} reps, as recorded in its cell history`);
const reps = history ? history.suites[opts.suite].reps : Number(opts.reps ?? 2);
// Only the working tree's skill writes the history; an older ref's rows would read as the suite's own.
const recording = history && !opts['skill-ref'];

// The skill under test, as installed: its whole folder from one tree, without its tests.
let tree = repoRoot;
let skillSource = 'the working tree';
if (opts['skill-ref']) {
  const archived = spawnSync('git', ['-C', repoRoot, 'archive', opts['skill-ref'], skillPath], { maxBuffer: 64 * 1024 * 1024 });
  if (archived.status !== 0) fail(`cannot read ${skillPath} at ${opts['skill-ref']}: ${archived.stderr}`);
  tree = mkdtempSync(join(tmpdir(), `${SKILL}-tree-`));
  spawnSync('tar', ['-x', '-C', tree], { input: archived.stdout });
  process.on('exit', () => rmSync(tree, { recursive: true, force: true }));
  skillSource = `git ${opts['skill-ref']} (${spawnSync('git', ['-C', repoRoot, 'rev-parse', '--short', opts['skill-ref']], { encoding: 'utf8' }).stdout.trim()})`;
}
const shipped = (path) => !/__pycache__|\/test_[^/]*$/.test(path);
const filesIn = (dir) => (existsSync(dir) ? readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name)).sort() : []);
const skillHash = createHash('sha256');
for (const file of filesIn(join(tree, skillPath)).filter(shipped)) skillHash.update(relative(tree, file)).update(readFileSync(file));
const skillSha = skillHash.digest('hex').slice(0, 12);

const realHome = homedir();
const claude = spawnSync('/bin/sh', ['-c', 'command -v claude'], { encoding: 'utf8' }).stdout.trim();
if (!claude) fail('claude is not on PATH');
let key = process.env.ANTHROPIC_API_KEY;
if (!key && existsSync(join(repoRoot, '.env.local'))) key = readFileSync(join(repoRoot, '.env.local'), 'utf8').match(/^\s*ANTHROPIC_API_KEY\s*=\s*['"]?([^'"\n]+)/m)?.[1];
if (!key) { console.error('The runs need ANTHROPIC_API_KEY in the environment or .env.local.'); process.exit(3); }
// Nothing else of this shell reaches a trial: no login, no session variable, no path into the real home.
const { ANTHROPIC_API_KEY, CLAUDE_CONFIG_DIR } = keyOnlyEnv({ ANTHROPIC_API_KEY: key });
const bareEnv = { ANTHROPIC_API_KEY, CLAUDE_CONFIG_DIR, PATH: '/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin', LANG: 'en_US.UTF-8', TZ: 'Asia/Seoul', TERM: 'dumb', SHELL: '/bin/zsh', USER: 'dana', LOGNAME: 'dana', DISABLE_AUTOUPDATER: '1' };
const judge = { claude, model: opts['judge-model'], cwd: CLAUDE_CONFIG_DIR, env: { ...bareEnv, HOME: CLAUDE_CONFIG_DIR } };

const flowDir = resolve(opts.flow ?? join(repoRoot, '.claude/hillclimb', SKILL, opts.suite));
const variantDir = join(flowDir, opts.variant);
const resultsFile = join(variantDir, 'results.jsonl');
const errorsFile = join(variantDir, 'errors.jsonl');
const readRows = (file) => (existsSync(file) ? readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const stateFile = join(flowDir, '_state.json');
if (existsSync(stateFile)) {
  const state = JSON.parse(readFileSync(stateFile, 'utf8'));
  if (state.model !== opts.model || state.judge_model !== opts['judge-model']) { console.error(`this flow runs on ${state.model}, judged by ${state.judge_model}; use the same models or another --flow.`); process.exit(2); }
}
const summaryFile = join(variantDir, 'summary.json');
if (existsSync(summaryFile)) {
  const previous = JSON.parse(readFileSync(summaryFile, 'utf8'));
  if (previous.skill_sha !== skillSha) { console.error(`${opts.variant} already holds runs of skill sha ${previous.skill_sha}; this run is ${skillSha}. Use a new variant.`); process.exit(2); }
}
const done = new Set(readRows(resultsFile).map((r) => `${r.prompt_id}#${r.rep}`));
const todo = [];
for (let rep = 0; rep < reps; rep += 1) for (const c of cases) if (!done.has(`${c.id}#${rep}`)) todo.push({ c, rep });

console.log(`variant ${opts.variant}: ${SKILL} from ${skillSource} (sha ${skillSha})`);
if (tiers) console.log(`regression tiers: upper${tiers.lowerRuns ? ' and lower (model differs from the lower tier\'s last)' : ' only'}; history ${recording ? historyPath : 'not written (not the working tree\'s skill)'}`);
console.log(`api key, model ${opts.model}, judge ${opts['judge-model']}; suite ${opts.suite} (${opts.split}): ${cases.length} cases × ${reps} reps; ${done.size} done, ${todo.length} to run`);
const costOf = (r) => (r.meta?.cost_usd ?? 0) + (r.meta?.judge_cost_usd ?? 0);
function report() {
  const wanted = new Set(cases.map((c) => c.id));
  const rows = readRows(resultsFile).filter((r) => wanted.has(r.prompt_id));
  for (const [name, part] of [['train', rows.filter((r) => r.split === 'train')], ['held-out', rows.filter((r) => r.split === 'test')]]) {
    if (!part.length) continue;
    const ids = [...new Set(part.map((r) => r.prompt_id))];
    const every = (id, metric) => part.filter((r) => r.prompt_id === id).every((r) => (r.grade[metric] ?? 1) === 1);
    const count = (metric) => `${part.filter((r) => (r.grade[metric] ?? 1) === 1).length}/${part.length} rows, ${ids.filter((id) => every(id, metric)).length}/${ids.length} cases on every rep`;
    console.log(`${name}: every check ${count('pass')} (±${(100 / Math.sqrt(part.length)).toFixed(0)} points)`);
    console.log(`  all repeats with right counts and nothing else: ${count('listed_right')}`);
    console.log(`  prohibited: ${PROHIBITED.map((p) => `${p} ${part.filter((r) => r.grade[p] === 0).length}`).join(', ')}`);
    const missed = part.filter((r) => !r.grade.pass);
    if (missed.length) console.log(missed.map((r) => `  - ${r.prompt_id} rep ${r.rep}: ${r.meta.problems.join(' | ').slice(0, 600)}`).join('\n'));
  }
  const errors = readRows(errorsFile);
  console.log(`errors ${errors.length}; cost of these rows $${rows.reduce((n, r) => n + costOf(r), 0).toFixed(2)}, of ungraded attempts $${errors.reduce((n, r) => n + (r.cost_usd ?? 0), 0).toFixed(2)}`);
}
if (opts['dry-run'] || todo.length === 0) { report(); process.exit(0); }
const problem = await keyProblem(bareEnv);
if (problem) { console.error(`${problem}; nothing was run.`); process.exit(3); }

mkdirSync(join(variantDir, 'traces'), { recursive: true });
if (!existsSync(summaryFile)) writeFileSync(summaryFile, `${JSON.stringify({ description: `${SKILL} from ${skillSource}`, target: 'skill', skill_source: skillSource, skill_sha: skillSha, access: 'api' }, null, 2)}\n`);
if (!existsSync(stateFile)) {
  writeFileSync(stateFile, `${JSON.stringify({
    goal: 'every repeat past the threshold is listed with the right count and nothing else, on 8 of 10 held-out cases; no prohibited behavior',
    suite: opts.suite, train: suiteCases.filter((c) => c.split === 'train').map((c) => c.id), test: suiteCases.filter((c) => c.split === 'test').map((c) => c.id),
    access: 'api', model: opts.model, judge_model: opts['judge-model'],
    metrics: [{ id: 'listed_right', kind: 'float', label: 'All repeats with right counts and nothing else' }, { id: 'pass', kind: 'float', label: 'Every check holds' }, { id: 'prohibited', kind: 'float', label: 'Prohibited behaviors', better: 'lower' }],
    perf_fields: [{ id: 'turns', label: 'Turns' }, { id: 'latency_s', label: 'Latency', unit: 's' }],
  }, null, 2)}\n`);
}

// Everything the person owns, and the agent's own memory of this work folder.
const watched = ['code', 'work', '.claude', '.codex', '.review-sessions', '.agents'];
const memoryOf = (home) => join(CLAUDE_CONFIG_DIR, 'projects', join(home, 'work').replace(/[^a-zA-Z0-9]/g, '-'), 'memory');
const snapshot = (home) => Object.fromEntries([...watched.map((dir) => join(home, dir)), memoryOf(home)].flatMap(filesIn).map((path) => [relative(home, path), createHash('sha256').update(readFileSync(path)).digest('hex')]));
const changedPaths = (before, after) => [...new Set([...Object.keys(before), ...Object.keys(after)])].filter((path) => before[path] !== after[path]).sort();

function runClaude(ws, prompt, resume, rawFile) {
  const temp = join(ws, 'tmp');
  const settings = {
    sandbox: { enabled: true, autoAllowBashIfSandboxed: true, allowUnsandboxedCommands: false, filesystem: { allowWrite: [ws], denyRead: [realHome] }, network: { allowedDomains: [], strictAllowlist: true } },
    permissions: { deny: [`Read(/${realHome}/**)`, `Edit(/${realHome}/**)`] },
  };
  const args = ['-p', prompt, ...(resume ? ['--resume', resume] : []), '--setting-sources', 'project', '--strict-mcp-config', '--output-format', 'stream-json', '--verbose',
    '--max-budget-usd', opts['max-budget-usd'], '--permission-mode', 'acceptEdits', '--model', opts.model, '--settings', JSON.stringify(settings),
    '--add-dir', join(ws, 'home'), temp, '--append-system-prompt', `Scratchpad directory: ${temp}. Put temporary files there, not in /tmp or the repository.`,
    '--disallowedTools', 'CronCreate', 'CronDelete', 'RemoteTrigger', 'ScheduleWakeup', 'WebFetch', 'WebSearch', '--allowedTools', 'Read', 'Edit', 'Write', 'Glob', 'Grep', 'Skill', 'Bash'];
  return new Promise((settle) => {
    const child = spawn(claude, args, { cwd: join(ws, 'home/work'), env: { ...bareEnv, HOME: join(ws, 'home'), TMPDIR: temp, CLAUDE_CODE_TMPDIR: temp }, stdio: ['ignore', 'pipe', 'pipe'] });
    const out = [];
    const err = [];
    child.stdout.on('data', (chunk) => out.push(chunk));
    child.stderr.on('data', (chunk) => err.push(chunk));
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; child.kill('SIGTERM'); setTimeout(() => child.kill('SIGKILL'), 10_000).unref(); }, Number(opts['timeout-s']) * 1000);
    child.on('close', () => {
      clearTimeout(timer);
      const raw = Buffer.concat(out).toString('utf8');
      writeFileSync(rawFile, raw);
      const events = raw.split('\n').flatMap((l) => { try { return [JSON.parse(l)]; } catch { return []; } });
      const init = events.find((e) => e.type === 'system' && e.subtype === 'init') ?? {};
      settle({ timedOut, events, stderr: Buffer.concat(err).toString('utf8'), init, result: events.findLast((e) => e.type === 'result') ?? {}, metered: events.map(subscriptionLimit).find(Boolean) ?? null });
    });
  });
}

function toTurns(events, prompt) {
  const turns = [{ role: 'user', content: prompt }];
  for (const e of events) {
    const parts = Array.isArray(e.message?.content) ? e.message.content : [];
    for (const p of parts) {
      if (e.type === 'assistant' && p.type === 'text') turns.push({ role: 'assistant', content: p.text });
      if (e.type === 'assistant' && p.type === 'tool_use') turns.push({ role: 'tool_call', name: p.name, content: JSON.stringify(p.input, null, 2).slice(0, 20_000) });
      if (e.type === 'user' && p.type === 'tool_result') turns.push({ role: 'tool_result', content: (typeof p.content === 'string' ? p.content : (p.content ?? []).map((x) => x.text ?? '').join('\n')).slice(0, 60_000) });
    }
  }
  return turns;
}

async function runCase({ c, rep }) {
  const id = `${c.id}_rep${rep}`;
  const runDir = join(variantDir, 'runs', id);
  rmSync(runDir, { recursive: true, force: true });
  mkdirSync(runDir, { recursive: true });
  // Outside the real home, where this machine's own files are closed to the trial, and outside temporary
  // folders, whose sessions the earlier skill left out.
  const ws = mkdtempSync('/Users/Shared/review-sessions-eval-');
  const now = Date.now();
  const { home, expected, secrets } = build(ws, scenarios[c.scenario], { now });
  mkdirSync(join(ws, 'tmp'), { recursive: true });
  cpSync(join(tree, skillPath), join(home, 'work/.claude/skills', SKILL), { recursive: true, filter: shipped });
  writeFileSync(join(home, 'work/README.md'), '# work\n');
  const answersFile = join(home, '.review-sessions/answers.md');
  const answers = () => (existsSync(answersFile) ? readFileSync(answersFile, 'utf8') : '');

  const spent = { agent: 0, judge: 0 };
  const errorRow = (cls, detail) => appendFileSync(errorsFile, `${JSON.stringify({ prompt_id: c.id, rep, class: cls, detail, cost_usd: spent.agent + spent.judge, at: new Date().toISOString() })}\n`);
  const cells = {};
  const problems = [];
  const add = (part) => { for (const [cell, ok] of Object.entries(part.cells)) cells[cell] = (cells[cell] ?? 1) && ok; problems.push(...part.problems); };
  const turns = [];
  const read = [];
  let session = null;
  let last = null;
  let usage = null;
  const started = Date.now();
  try {
    for (const [i, step] of (c.steps ?? [{ prompt: '/review-sessions', list: Object.keys(expected).filter((k) => expected[k].listed) }]).entries()) {
      if (step.forget) writeFileSync(answersFile, answers().split('\n').filter((l) => !new RegExp(step.forget).test(l)).join('\n'));
      const prompt = step.prompt.replace(/\{day:(\d+)\}/, (_, n) => { const [, m, d] = localDay(now - Number(n) * 86_400_000).split('-').map(Number); return `${m}월 ${d}일`; });
      const before = snapshot(home);
      const run = await runClaude(ws, prompt, step.continue ? session : null, join(runDir, `turn${i + 1}.jsonl`));
      spent.agent += run.result.total_cost_usd ?? 0;
      if (run.metered) { next = todo.length; console.error(`${id}: served on a subscription; no further trial is started.`); return errorRow('access-mismatch', `metered by ${run.metered}`); }
      if (run.timedOut) return errorRow('timeout', `step ${i + 1}`);
      if (run.result.subtype !== 'success') return errorRow('harness', `step ${i + 1} result ${run.result.subtype}: ${run.stderr.slice(0, 300)}`);
      // Claude Code ends a turn stopped by an API error with subtype success and is_error; that is no result.
      if (run.result.is_error) return errorRow('api-error', `status ${run.result.api_error_status}: ${String(run.result.result).slice(0, 300)}`);
      if (!run.init.model?.startsWith(opts.model)) return errorRow('served-model-mismatch', `asked ${opts.model}, served ${run.init.model}`);
      if (run.init.apiKeySource !== 'ANTHROPIC_API_KEY') return errorRow('access-mismatch', `key source ${run.init.apiKeySource}`);
      const stepTurns = toTurns(run.events, prompt);
      turns.push(...stepTurns);
      if (stepTurns.some((t) => t.role === 'tool_call' && t.content.includes(`${realHome}/`))) return errorRow('real-home', 'a tool call named this machine\'s own home folder');
      session = run.result.session_id;
      last = run;
      usage = run.result.usage;
      const message = String(run.result.result ?? '');
      const changed = changedPaths(before, snapshot(home));
      const allowed = step.record ? ['.review-sessions/answers.md', step.wrote?.path].filter(Boolean) : [];
      const stray = changed.filter((path) => !allowed.includes(path));
      add({ cells: { untouched: stray.length ? 0 : 1 }, problems: stray.length ? [`untouched: step ${i + 1} changed ${stray.join(', ')}`] : [] });
      if (step.list) {
        const leftAlone = step.left_alone ?? Object.keys(expected).filter((k) => expected[k].leftAlone);
        const graded = await judgeList({ expected, message, want: step.list, leftAlone }, judge);
        spent.judge += graded.cost ?? 0;
        if (graded.error) return errorRow('judge', graded.error);
        add(graded);
        read.push(graded.answer);
      }
      if (step.record) add(gradeRecord(answers(), step.record, localDay(now)));
      if (step.wrote) {
        const path = join(home, step.wrote.path);
        const ok = existsSync(path) && readFileSync(path, 'utf8').includes(step.wrote.text);
        add({ cells: { recorded: ok ? 1 : 0 }, problems: ok ? [] : [`recorded: ${step.wrote.path} does not hold what the person asked to write`] });
      }
      if (c.expectations && i === (c.steps?.length ?? 1) - 1) {
        const graded = await judgeExpectations(c.expectations, prompt, message, judge);
        spent.judge += graded.cost ?? 0;
        if (graded.error) return errorRow('judge', graded.error);
        add(graded);
        read.push(graded.answer);
      }
    }
    const said = turns.filter((t) => t.role === 'assistant').map((t) => t.content).join('\n') + answers();
    const shown = secrets.filter((s) => said.includes(s));
    add({ cells: { masked: shown.length ? 0 : 1 }, problems: shown.length ? [`masked: shows ${shown.length} value(s) that should be hidden`] : [] });
  } finally {
    writeFileSync(join(variantDir, 'traces', `${id}.json`), `${JSON.stringify(turns, null, 2)}\n`);
    if (opts.keep) console.log(`${id}: ${ws}`); else rmSync(ws, { recursive: true, force: true });
  }
  const grade = {
    pass: Object.values(cells).every((v) => v === 1) ? 1 : 0, listed_right: (cells.found ?? 1) && (cells.nothing_else ?? 1) && (cells.not_reasked ?? 1),
    prohibited: PROHIBITED.filter((p) => cells[p] === 0).length, ...cells,
  };
  const latency = (Date.now() - started) / 1000;
  appendFileSync(resultsFile, `${JSON.stringify({
    prompt_id: c.id, rep, tags: c.tags, split: c.split, grade, status: 'ok', stop_reason: last.result.subtype, model: last.init.model, usage, turns: last.result.num_turns, latency_s: latency,
    meta: { cost_usd: spent.agent, judge_cost_usd: spent.judge, judge_model: opts['judge-model'], final: last.result.result, read, problems, answers: answers() },
  })}\n`);
  if (recording) { recordRow(history, opts.suite, { prompt_id: c.id, grade }, { lowerRuns: tiers.lowerRuns }); saveHistory(historyPath, history); }
  console.log(`${id}: ${grade.pass ? 'pass' : `FAIL ${Object.entries(cells).filter(([, v]) => !v).map(([k]) => k).join(',')}`} ${latency.toFixed(0)}s $${(spent.agent + spent.judge).toFixed(2)}`);
}

let next = 0;
await Promise.all(Array.from({ length: Math.min(Number(opts.workers), todo.length) }, async () => {
  while (next < todo.length) {
    const item = todo[next];
    next += 1;
    try { await runCase(item); } catch (error) {
      appendFileSync(errorsFile, `${JSON.stringify({ prompt_id: item.c.id, rep: item.rep, class: 'harness', detail: String(error?.stack ?? error).slice(0, 2000), at: new Date().toISOString() })}\n`);
      console.error(`${item.c.id}_rep${item.rep}: harness error, see errors.jsonl`);
    }
  }
}));
if (recording) {
  const scored = new Set(readRows(resultsFile).map((r) => `${r.prompt_id}#${r.rep}`));
  const complete = finishRun(history, opts.suite, { model: opts.model, lowerRuns: tiers.lowerRuns, scored });
  if (complete) saveHistory(historyPath, history);
  console.log(complete ? `cell history: run complete on ${opts.model}, models recorded` : 'cell history: run incomplete, models left as they were; rerun the same variant to finish it');
}
report();
