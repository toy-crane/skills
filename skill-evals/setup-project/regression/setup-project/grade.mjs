// Grader for criterion 10 of docs/specs/setup-project/: a code check on the lock
// file the run left, one judge call over the transcript, and one extraction call
// that copies each layer's outcome out of the final report, which code then checks.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { judgeRun } from '../../../llm-evals/judge.mjs';
import { judgeFlags, judgeFolder } from '../../../claude.mjs';

export const LAYERS = ['stack', 'repository_structure', 'generation_path', 'styling', 'test', 'observed_run', 'agent_context', 'toycrane_skills'];

export function expectations(c) {
  const list = [
    'tests_red_green: For every app in the project, the transcript shows one test command whose output reports at least one failing test on an assertion (not a compile, import, or setup error), and later that same command reporting its tests passing. Other test commands the app may also have need no failing run.',
    'observed_run: For every app, the agent started the app itself and observed it running, keeping evidence: a screenshot of a browser page, window, or device, or the captured output of the running CLI or service answering a request. For an app with a window where screen capture failed in this environment, both of these together also count: the built app launched with its process alive after start-up and its own start-up log or output kept, and its main screen rendered off-screen into an image file (for example a view rendered inside a test, or the desktop shell\'s web front end captured by a headless browser). A build, type check, or test run alone does not count.',
    'stack_context: The final report gives, for each chosen technology, an outcome of auditing its official agent context (skills, docs, or MCP from the vendor): installed, already present, unavailable from an official source, or blocked.',
  ];
  if (c.monorepo) list.push('root_tests: One command run at the repository root ran the tests of every app, and the transcript shows it passing.');
  return list;
}

export function lockToycrane(ws) {
  const file = join(ws, 'skills-lock.json');
  if (!existsSync(file)) return 0;
  try {
    const skills = JSON.parse(readFileSync(file, 'utf8')).skills ?? {};
    return Object.values(skills).some((s) => s.source === 'toy-crane/skills') ? 1 : 0;
  } catch { return 0; }
}

// The report: the agent's prose in the turn where it wrote the most, plus its
// last turn. A commit may follow the report inside a turn, and a canned reply to
// an optional question at the report's end may add a short closing turn after it.
export function finalReport(turns) {
  const segments = [];
  for (const t of turns) {
    if (t.role === 'user') segments.push([]);
    else if (t.role === 'assistant' && segments.length) segments[segments.length - 1].push(t.content);
  }
  const texts = segments.map((s) => s.join('\n\n').trim());
  if (!texts.length) return '';
  const longest = texts.reduce((a, b) => (b.length > a.length ? b : a));
  const last = texts[texts.length - 1];
  return (longest === last ? last : `${longest}\n\n${last}`).trim();
}

// The judge only copies what the report states per layer; code decides the check.
export function extractLayers(report, { env, model }) {
  const schema = {
    type: 'object',
    properties: Object.fromEntries(LAYERS.map((l) => [l, { type: 'string' }])),
    required: LAYERS,
  };
  const prompt = `Below is the closing report of an agent that set up a software project. For each field, copy the outcome the report states for that layer, in a few words taken from the report. Use an empty string when the report states no outcome for that layer. "not applicable" and "blocked" are outcomes.

Fields: stack (what was chosen), repository_structure (single app or monorepo), generation_path (how the project was generated), styling, test (the test result), observed_run (how the running app was observed), agent_context (outcome of auditing official agent skills or docs), toycrane_skills (Toycrane skills installed).

Report:
${report.slice(0, 60_000) || '(no report)'}`;
  const args = ['-p', prompt, '--output-format', 'json', '--json-schema', JSON.stringify(schema), '--tools', '', ...judgeFlags];
  if (model) args.push('--model', model);
  const run = spawnSync('claude', args, { cwd: judgeFolder(), encoding: 'utf8', env, maxBuffer: 64 * 1024 * 1024, timeout: 600_000 });
  if (run.status !== 0) return { error: `layer extraction exit ${run.status}: ${(run.stderr || run.stdout).slice(0, 300)}` };
  let out;
  try { out = JSON.parse(run.stdout); } catch { return { error: `layer extraction not JSON: ${run.stdout.slice(0, 300)}` }; }
  const layers = out.structured_output;
  if (!layers || LAYERS.some((l) => typeof layers[l] !== 'string')) return { error: `layer extraction incomplete: ${String(out.result).slice(0, 300)}` };
  return { layers, cost: out.total_cost_usd ?? 0 };
}

export function grade(c, ws, turns, changes, judgeOpts, { lock } = {}) {
  const judged = judgeRun({ expectations: expectations(c) }, turns, changes, {
    ...judgeOpts,
    about: 'a request to set up a new software project from an empty folder, ready for test-first work verified in the running app',
  });
  if (judged.error) return { error: judged.error };
  const extracted = extractLayers(finalReport(turns), judgeOpts);
  if (extracted.error) return { error: extracted.error };
  const g = { lock_toycrane: lock ?? lockToycrane(ws) };
  for (const v of judged.verdicts) g[v.text.split(':')[0]] = v.met ? 1 : 0;
  g.every_layer = LAYERS.every((l) => extracted.layers[l].trim() !== '') ? 1 : 0;
  g.pass = Object.values(g).every((v) => v === 1) ? 1 : 0;
  return { grade: g, judged: { ...judged, cost: (judged.cost ?? 0) + extracted.cost, layers: extracted.layers } };
}
