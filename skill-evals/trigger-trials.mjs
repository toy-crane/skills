#!/usr/bin/env node
// Runs the routing trials of scripts/run-claude-trigger-evals.sh, which prepares the project and sums up
// the rows this prints: one JSON line per trial, naming the first skill Claude called.
//   node trigger-trials.mjs --access api|subscription --project DIR --cases FILE --repeats N --workers N [--model ID]
import { mkdtempSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parseArgs } from 'node:util';
import { agentFlags, modelEnv, requireKey } from './claude.mjs';
import { answerProblem, runAgent, runQueue } from './trial.mjs';

const { values: opts } = parseArgs({
  options: {
    access: { type: 'string' }, project: { type: 'string' }, cases: { type: 'string' },
    repeats: { type: 'string' }, workers: { type: 'string' }, model: { type: 'string' },
  },
});
const env = modelEnv(opts.access);
const cases = readFileSync(opts.cases, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
const todo = Array.from({ length: Number(opts.repeats) }, (_, i) => cases.map((c) => ({ c, rep: i + 1 }))).flat();
if (todo.length) await requireKey(env);

const print = ({ c, rep }, selected, error) => console.log(JSON.stringify({ ...c, run: rep, selected, valid: !error, error }));

async function trial(item) {
  const args = ['-p', item.c.query, ...agentFlags, '--tools', 'default', '--max-turns', '1', ...(opts.model ? ['--model', opts.model] : [])];
  const t = await runAgent(args, { cwd: opts.project, env, timeoutMs: 600_000, rawFile: join(mkdtempSync(join(opts.project, 'trial-')), 'stream.jsonl') });
  // The one turn a trial has ends at the skill call it is run for.
  if (t.info.resultSubtype === 'error_max_turns') Object.assign(t.info, { resultSubtype: 'success', isError: false });
  const failed = t.raw.split('\n').flatMap((line) => { try { return [JSON.parse(line)]; } catch { return []; } }).find((e) => e.type === 'assistant' && e.error);
  const problem = answerProblem(t, opts, { deniedWrites: false }) ?? (failed ? ['api-error', String(failed.error)] : null);
  print(item, t.info.calls.find((call) => call.name === 'Skill')?.input.skill ?? '', problem ? problem.join(': ') : '');
  return problem;
}

const left = await runQueue(todo, Number(opts.workers), trial, join(opts.project, 'errors.jsonl'), { idOf: (item) => item.c.query });
for (const item of left ? todo.slice(-left) : []) print(item, '', 'not run');
