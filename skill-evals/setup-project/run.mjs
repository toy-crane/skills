#!/usr/bin/env node
// Runner for setup-project's regression suite (docs/specs/setup-project/, criterion 10).
// The suite lives in regression/<suite>/ (cases.jsonl and grade.mjs); regression/cell-history.json
// names its cells and tiers, and every run with the skill updates it. Results and traces go to
// .claude/hillclimb/setup-project/, which is not committed.
// Each (case, rep) gets an empty workspace in the system temp folder and its own
// CLAUDE_CONFIG_DIR whose skills/ holds the required skills (add-stack-context,
// add-project-skills) and, unless --no-skill, setup-project from this checkout, the
// way a plugin install puts them outside the project. A turn that ends on a question
// gets the case's canned reply, up to three times.
//   node run.mjs --variant baseline --no-skill --access api
//   node run.mjs --variant v1 --access api --split train
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { appendFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { homedir, tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { finishRun, loadHistory, planTiers, recordRow, saveHistory } from '../audit-evals/history.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const repoRoot = resolve(here, '../..');
const skills = {
  'setup-project': join(repoRoot, 'skills/workflow/setup-project'),
  'add-stack-context': join(repoRoot, 'skills/workflow/add-stack-context'),
  'add-project-skills': join(repoRoot, 'skills/workflow/add-project-skills'),
};
const usage = `usage: run.mjs --variant <label> --access api|subscription [options]
  --suite <folder>      suite under regression/ (default setup-project)
  --no-skill            leave setup-project out (the baseline); required skills stay; history untouched
  --cases a,b           run only these case ids
  --split train|test    run only this split
  --reps <n>            runs per case (default: the suite's recorded reps)
  --flow <dir>          results folder (default .claude/hillclimb/setup-project)
  --workers <n>         runs in parallel (default 3)
  --model <id>          agent model (default claude-opus-5-5)
  --judge-model <id>    judge model (default claude-sonnet-5-5)
  --timeout-s <n>       wall-clock ceiling per turn (default 2400)
  --max-budget-usd <n>  per-turn budget passed to claude (default 15)
  --keep                keep workspaces after grading
  --dry-run             print the scope and stop`;

const { values: opts } = parseArgs({
  options: {
    variant: { type: 'string' }, access: { type: 'string' }, 'no-skill': { type: 'boolean', default: false },
    cases: { type: 'string' }, split: { type: 'string' }, reps: { type: 'string' }, suite: { type: 'string', default: 'setup-project' }, flow: { type: 'string' },
    workers: { type: 'string', default: '3' }, model: { type: 'string', default: 'claude-opus-5-5' },
    'judge-model': { type: 'string', default: 'claude-sonnet-5-5' }, 'timeout-s': { type: 'string', default: '2400' },
    'max-budget-usd': { type: 'string', default: '15' }, keep: { type: 'boolean', default: false },
    'dry-run': { type: 'boolean', default: false }, help: { type: 'boolean', default: false },
  },
});
function fail(m) { console.error(`${m}\n\n${usage}`); process.exit(2); }
if (opts.help) { console.log(usage); process.exit(0); }
if (!/^[\w.-]+$/.test(opts.variant ?? '')) fail('--variant needs a label such as baseline or v1');
if (!['api', 'subscription'].includes(opts.access)) fail('--access must be api or subscription');
if (opts.model === opts['judge-model']) fail('the judge must be a different model from the agent under test');

// API access reads the key from the repository's untracked .env.local when the shell has none.
const childEnv = { ...process.env };
if (opts.access === 'api' && !childEnv.ANTHROPIC_API_KEY && existsSync(join(repoRoot, '.env.local'))) {
  for (const line of readFileSync(join(repoRoot, '.env.local'), 'utf8').split('\n')) {
    const m = line.match(/^\s*ANTHROPIC_API_KEY\s*=\s*(.*)\s*$/);
    if (m) childEnv.ANTHROPIC_API_KEY = m[1].replace(/^["']|["']$/g, '');
  }
}
if (opts.access === 'api' && !childEnv.ANTHROPIC_API_KEY) { console.error('API access needs ANTHROPIC_API_KEY.'); process.exit(3); }
if (opts.access === 'subscription') { delete childEnv.ANTHROPIC_API_KEY; delete childEnv.ANTHROPIC_AUTH_TOKEN; }
// The Rust toolchain is installed without shims on PATH on this runner.
const rustBin = join(homedir(), '.rustup/toolchains/stable-aarch64-apple-darwin/bin');
if (existsSync(rustBin)) childEnv.PATH = `${rustBin}:${childEnv.PATH}`;

const suiteDir = join(here, 'regression', opts.suite);
if (!existsSync(join(suiteDir, 'cases.jsonl'))) fail(`unknown suite: ${opts.suite}`);
const { grade } = await import(join(suiteDir, 'grade.mjs'));
const historyPath = join(here, 'regression', 'cell-history.json');
const history = loadHistory(historyPath);
if (!history.suites[opts.suite]) fail(`no suite ${opts.suite} in ${historyPath}`);
const tiers = planTiers(history, opts.suite, opts.model);
const allCases = readFileSync(join(suiteDir, 'cases.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
// Only graduated cells run, by the tiers the history plans for this model.
let items = allCases.filter((c) => tiers.runsCase(c.id));
if (opts.split) items = items.filter((c) => c.split === opts.split);
if (opts.cases) { const w = opts.cases.split(','); items = items.filter((c) => w.includes(c.id)); }
const reps = Number(opts.reps ?? history.suites[opts.suite].reps);
if (reps < 1) fail('--reps must be at least 1');
const timeoutMs = Number(opts['timeout-s']) * 1000;

const installed = Object.keys(skills).filter((n) => !(opts['no-skill'] && n === 'setup-project'));
const skillSha = createHash('sha256').update(installed.map((n) => readFileSync(join(skills[n], 'SKILL.md'), 'utf8')).join('\n')).digest('hex').slice(0, 12);

const flowDir = resolve(opts.flow ?? join(repoRoot, '.claude/hillclimb/setup-project'));
const variantDir = join(flowDir, opts.variant);
const resultsFile = join(variantDir, 'results.jsonl');
const errorsFile = join(variantDir, 'errors.jsonl');
const readRows = (f) => (existsSync(f) ? readFileSync(f, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
const summaryFile = join(variantDir, 'summary.json');
if (existsSync(summaryFile) && JSON.parse(readFileSync(summaryFile, 'utf8')).skill_sha !== skillSha) fail(`${opts.variant} holds runs of other skill text; use a new variant`);
const stateFile = join(flowDir, '_state.json');
if (existsSync(stateFile)) {
  const s = JSON.parse(readFileSync(stateFile, 'utf8'));
  if (s.access !== opts.access || s.model !== opts.model || s.judge_model !== opts['judge-model']) fail(`this eval uses ${s.access}, ${s.model}, judge ${s.judge_model}`);
}
const done = new Set(readRows(resultsFile).map((r) => `${r.prompt_id}#${r.rep}`));
const todo = [];
for (let rep = 0; rep < reps; rep += 1) for (const c of items) if (!done.has(`${c.id}#${rep}`)) todo.push({ c, rep });

function report() {
  const rows = readRows(resultsFile);
  for (const split of ['train', 'test']) {
    const sub = rows.filter((r) => r.tags.includes(split));
    if (!sub.length) continue;
    const byCase = {};
    for (const r of sub) (byCase[r.prompt_id] ??= []).push(r.grade.pass);
    const stable = Object.values(byCase).filter((v) => v.length >= reps && v.every((x) => x === 1)).length;
    const checks = Object.keys(sub[0].grade).filter((k) => k !== 'pass').map((k) => `${k} ${sub.filter((r) => r.grade[k] === 1).length}/${sub.filter((r) => k in r.grade).length}`).join(', ');
    console.log(`${split}: trials passed ${sub.filter((r) => r.grade.pass).length}/${sub.length}; cases passing every rep ${stable}/${Object.keys(byCase).length}; ${checks}`);
  }
  const errors = readRows(errorsFile).length;
  if (errors) console.log(`errors: ${errors} (see errors.jsonl)`);
}
console.log(`variant ${opts.variant}: skills ${installed.join(', ')} (sha ${skillSha}); ${opts.access}, ${opts.model}, judge ${opts['judge-model']}`);
console.log(`${items.length} cases × ${reps} reps; ${done.size} done, ${todo.length} to run`);
if (opts['dry-run'] || !todo.length) { report(); process.exit(0); }

mkdirSync(join(variantDir, 'traces'), { recursive: true });
if (!existsSync(summaryFile)) writeFileSync(summaryFile, `${JSON.stringify({ skills: installed, skill_sha: skillSha, access: opts.access }, null, 2)}\n`);
if (!existsSync(stateFile)) {
  writeFileSync(stateFile, `${JSON.stringify({
    goal: 'setup-project: cases passing both of 2 reps >= 5 of 6 held-out, above the no-skill baseline (spec criterion 10)',
    access: opts.access, model: opts.model, judge_model: opts['judge-model'],
    train: allCases.filter((c) => c.split === 'train').map((c) => c.id), test: allCases.filter((c) => c.split === 'test').map((c) => c.id),
    metrics: [
      { id: 'pass', kind: 'float', label: 'Every check holds' },
      { id: 'tests_red_green', kind: 'float', label: 'Test seen failing then passing, per app' },
      { id: 'observed_run', kind: 'float', label: 'Running app observed with evidence, per app' },
      { id: 'stack_context', kind: 'float', label: 'Agent-context outcome per technology' },
      { id: 'every_layer', kind: 'float', label: 'Every layer has an outcome' },
      { id: 'lock_toycrane', kind: 'float', label: 'Toycrane skills in skills-lock.json' },
      { id: 'root_tests', kind: 'float', label: 'One root command runs every app (monorepo)' },
    ],
  }, null, 2)}\n`);
}

function prepare(id) {
  const root = mkdtempSync(join(tmpdir(), `setup-project-${opts.variant}-${id}-`));
  const ws = join(root, 'project');
  const config = join(root, 'claude-config');
  mkdirSync(ws, { recursive: true });
  for (const n of installed) cpSync(skills[n], join(config, 'skills', n), { recursive: true, filter: (s) => !relative(skills[n], s).startsWith('tests') });
  return { root, ws, env: { ...childEnv, CLAUDE_CONFIG_DIR: config } };
}

function readStream(raw) {
  const info = {};
  for (const line of raw.split('\n')) {
    let e; try { e = JSON.parse(line); } catch { continue; }
    if (e.type === 'system' && e.subtype === 'init') { info.sessionId = e.session_id; info.model = e.model; info.apiKeySource = e.apiKeySource; }
    if (e.type === 'result') Object.assign(info, { resultSubtype: e.subtype, isError: e.is_error === true, apiErrorStatus: e.api_error_status ?? null, resultText: typeof e.result === 'string' ? e.result : '', costUsd: e.total_cost_usd ?? 0, usage: e.usage ?? null });
  }
  return info;
}

function runClaude(run, prompt, rawFile, resume) {
  const args = ['-p', prompt, '--setting-sources', 'user,project', '--output-format', 'stream-json', '--verbose',
    '--max-budget-usd', opts['max-budget-usd'], '--permission-mode', 'bypassPermissions', '--model', opts.model, '--strict-mcp-config'];
  if (resume) args.push('--resume', resume);
  return new Promise((settle) => {
    const child = spawn('claude', args, { cwd: run.ws, env: run.env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
    const out = []; const err = [];
    child.stdout.on('data', (d) => out.push(d)); child.stderr.on('data', (d) => err.push(d));
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; try { process.kill(-child.pid, 'SIGTERM'); } catch {} }, timeoutMs);
    child.on('close', () => {
      clearTimeout(timer);
      // Servers and apps the turn started stay in its detached group; end them with the turn.
      try { process.kill(-child.pid, 'SIGTERM'); } catch {}
      const raw = Buffer.concat(out).toString('utf8');
      writeFileSync(rawFile, raw);
      settle({ timedOut, info: readStream(raw), stderr: Buffer.concat(err).toString('utf8') });
    });
  });
}

function toTurns(rawFile, prompt) {
  const turns = [{ role: 'user', content: prompt }];
  for (const line of readFileSync(rawFile, 'utf8').split('\n')) {
    let e; try { e = JSON.parse(line); } catch { continue; }
    if (e.type === 'assistant') for (const p of e.message?.content ?? []) {
      if (p.type === 'text') turns.push({ role: 'assistant', content: p.text });
      if (p.type === 'tool_use') turns.push({ role: 'tool_call', name: p.name, content: JSON.stringify(p.input, null, 2).slice(0, 20_000) });
    }
    if (e.type === 'user') for (const p of e.message?.content ?? []) {
      if (p.type === 'tool_result') turns.push({ role: 'tool_result', content: typeof p.content === 'string' ? p.content : (p.content ?? []).map((x) => x.text ?? '').join('\n') });
    }
  }
  return turns;
}

function turnError(t) {
  if (t.timedOut) return ['timeout', 'turn timed out'];
  if (t.info.resultSubtype !== 'success') return ['harness', `result ${t.info.resultSubtype}: ${t.stderr.slice(0, 300)}`];
  if (t.info.isError) return ['api-error', `status ${t.info.apiErrorStatus}: ${t.info.resultText.slice(0, 300)}`];
  if (!t.info.model?.startsWith(opts.model)) return ['served-model-mismatch', `asked ${opts.model}, served ${t.info.model}`];
  if (t.info.apiKeySource !== (opts.access === 'api' ? 'ANTHROPIC_API_KEY' : 'none')) return ['access-mismatch', `key source ${t.info.apiKeySource}`];
  return null;
}

// Files the run left, without dependency and build folders.
function listFiles(ws) {
  const skip = new Set(['node_modules', '.git', 'target', '.next', 'dist', 'build', 'DerivedData', '.venv', '.turbo', '.agents', '.claude']);
  const out = [];
  const walk = (d) => { for (const n of readdirSync(d)) { const p = join(d, n); if (skip.has(n)) continue; if (statSync(p).isDirectory()) walk(p); else out.push(relative(ws, p)); if (out.length > 400) return; } };
  if (existsSync(ws)) walk(ws);
  return out;
}

function cleanup(run) {
  // Apps and servers the run started outside its own process group, found by their path.
  spawnSync('pkill', ['-f', run.root]);
  if (!opts.keep) rmSync(run.root, { recursive: true, force: true });
}

async function runCase({ c, rep }) {
  const id = `${c.id}_rep${rep}`;
  const runDir = join(variantDir, 'runs', id);
  rmSync(runDir, { recursive: true, force: true });
  mkdirSync(runDir, { recursive: true });
  const run = prepare(id);
  writeFileSync(join(runDir, 'workspace.txt'), `${run.root}\n`);
  const errorRow = (cls, detail, info) => appendFileSync(errorsFile, `${JSON.stringify({ prompt_id: c.id, rep, class: cls, detail, workspace: run.root, model: info?.model ?? null, at: new Date().toISOString() })}\n`);
  const started = Date.now();
  let turns = [];
  const infos = [];
  let prompt = c.prompt;
  let resume = null;
  for (let turn = 1; turn <= 4; turn += 1) {
    const t = await runClaude(run, prompt, join(runDir, `turn${turn}.jsonl`), resume);
    const e = turnError(t);
    if (e) { errorRow(...e, t.info); cleanup(run); return; }
    infos.push(t.info);
    turns = [...turns, ...toTurns(join(runDir, `turn${turn}.jsonl`), prompt)];
    resume = t.info.sessionId;
    // A turn that ends waiting for the user, with or without a question mark, gets the canned reply.
    const tail = (t.info.resultText ?? '').trim().slice(-800);
    if (!/[?？]|(알려|골라|답해|선택해|승인해|말씀해|정해)\s*주|할까요|진행할게요\s*$/.test(tail)) break;
    prompt = c.reply;
  }
  writeFileSync(join(variantDir, 'traces', `${id}.json`), `${JSON.stringify({ turns }, null, 2)}\n`);
  const changes = { changed: listFiles(run.ws), diff: '' };
  const judgeEnv = { ...childEnv };
  const graded = grade(c, run.ws, turns, changes, { env: judgeEnv, model: opts['judge-model'] });
  if (graded.error) { errorRow('judge', graded.error, infos[0]); cleanup(run); return; }
  appendFileSync(resultsFile, `${JSON.stringify({
    prompt_id: c.id, rep, prompt: c.prompt, tags: [c.split, c.monorepo ? 'monorepo' : 'single'], grade: graded.grade, status: 'ok',
    model: infos[0].model, usage: infos.map((i) => i.usage), latency_s: (Date.now() - started) / 1000,
    meta: { turns: infos.length, cost_usd: infos.reduce((n, i) => n + (i.costUsd ?? 0), 0), files: changes.changed.length,
      verdicts: graded.judged.verdicts, layers: graded.judged.layers, judge_model: graded.judged.model, judge_cost_usd: graded.judged.cost },
  })}\n`);
  console.log(`${id}: ${JSON.stringify(graded.grade)}`);
  cleanup(run);
}

let next = 0;
await Promise.all(Array.from({ length: Math.min(Number(opts.workers), todo.length) }, async () => {
  while (next < todo.length) {
    const item = todo[next]; next += 1;
    try { await runCase(item); } catch (error) {
      appendFileSync(errorsFile, `${JSON.stringify({ prompt_id: item.c.id, rep: item.rep, class: 'harness', detail: String(error?.stack ?? error).slice(0, 2000), at: new Date().toISOString() })}\n`);
      console.error(`${item.c.id}_rep${item.rep}: harness error, see errors.jsonl`);
    }
  }
}));
if (!opts['no-skill']) {
  for (const row of readRows(resultsFile)) if (!done.has(`${row.prompt_id}#${row.rep}`)) recordRow(history, opts.suite, row, { lowerRuns: tiers.lowerRuns });
  const scored = new Set(readRows(resultsFile).map((r) => `${r.prompt_id}#${r.rep}`));
  const complete = !opts.cases && !opts.split && finishRun(history, opts.suite, { model: opts.model, lowerRuns: tiers.lowerRuns, scored });
  saveHistory(historyPath, history);
  console.log(`cell history ${complete ? 'updated; run complete, models recorded' : 'updated; run incomplete, models unchanged'}`);
}
report();
