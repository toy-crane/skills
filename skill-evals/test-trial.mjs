// node --test skill-evals/test-trial.mjs
// When runAgent ends a trial, against a fake agent that answers and then does what a real one was seen to do.
import assert from 'node:assert/strict';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { answerProblem, runAgent } from './trial.mjs';

const model = 'claude-sonnet-5-6';
const start = `
const emit = (e) => process.stdout.write(JSON.stringify(e) + '\\n');
const say = (text) => emit({ type: 'assistant', message: { content: [{ type: 'text', text }] } });
const answer = (result, is_error = false) => emit({ type: 'result', subtype: 'success', is_error, result });
const stayOpen = () => setInterval(() => {}, 1000);
emit({ type: 'system', subtype: 'init', model: '${model}', apiKeySource: 'none' });
`;

async function trial(body, { quietMs = 1_500, timeoutMs = 20_000, until } = {}) {
  const dir = mkdtempSync(join(tmpdir(), 'trial-'));
  const script = join(dir, 'agent.cjs');
  writeFileSync(script, start + body);
  const began = Date.now();
  const t = await runAgent([script], { cwd: dir, env: process.env, timeoutMs, quietMs, until, rawFile: join(dir, 'raw.jsonl'), bin: process.execPath });
  return { ...t, took: Date.now() - began, problem: answerProblem(t, { model, access: 'subscription' }) };
}

test('an agent that answered and stays open is graded without waiting for the limit', async () => {
  const t = await trial("say('done'); answer('done'); stayOpen();");
  assert.equal(t.problem, null);
  assert.equal(t.info.resultText, 'done');
  assert.ok(t.took < 10_000, `took ${t.took} ms`);
});

test('what the agent says while it is being stopped does not replace its answer', async () => {
  const t = await trial("process.on('SIGTERM', () => { answer('stopped', true); process.exit(1); }); answer('done'); stayOpen();");
  assert.equal(t.problem, null);
  assert.equal(t.info.resultText, 'done');
});

test('an agent that wakes again after an answer is heard to the end', async () => {
  const t = await trial("answer('waiting'); setTimeout(() => { say('awake'); setTimeout(() => { answer('finished'); stayOpen(); }, 2_500); }, 500);");
  assert.equal(t.problem, null);
  assert.equal(t.info.resultText, 'finished', 'working longer than the quiet time is not an end');
});

test('an agent that never answers still meets the limit', async () => {
  const t = await trial("say('working'); stayOpen();", { quietMs: 200, timeoutMs: 1_500 });
  assert.deepEqual(t.problem, ['timeout', 'turn 1']);
});

test('a trial run for one call ends at that call, whatever came before it', async () => {
  const use = (name) => `emit({ type: 'assistant', message: { content: [{ type: 'tool_use', name: '${name}', input: {} }] } });`;
  const until = (e) => e.type === 'assistant' && e.message.content.some((p) => p.name === 'Skill');
  const t = await trial(`${use('Bash')} setTimeout(() => { ${use('Skill')} stayOpen(); }, 300);`, { until });
  assert.equal(t.timedOut, false);
  assert.deepEqual(t.info.calls.map((call) => call.name), ['Bash', 'Skill']);
  assert.ok(t.took < 10_000, `took ${t.took} ms`);
});
