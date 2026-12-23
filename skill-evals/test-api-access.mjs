// node --test skill-evals/test-api-access.mjs
// With --access api, nothing but the key may serve a trial. Trials started with a key the API rejected
// were once answered on the subscription while reporting apiKeySource ANTHROPIC_API_KEY.
// The runner is driven against a fake `claude` on PATH and a stand-in API that answers for the key.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import { createServer } from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const runner = path.join(path.dirname(fileURLToPath(import.meta.url)), 'project-knowledge/run.mjs');

// Logs the names of the variables it was given, never their values.
const FAKE_CLAUDE = `#!/usr/bin/env node
const fs = require('node:fs');
const args = process.argv.slice(2);
const judge = args.includes('--json-schema');
fs.appendFileSync(process.env.FAKE_CLAUDE_LOG, JSON.stringify({ judge, names: Object.keys(process.env), config: process.env.CLAUDE_CONFIG_DIR ?? null }) + '\\n');
const emit = (e) => process.stdout.write(JSON.stringify(e) + '\\n');
if (judge) {
  const expectations = Array.from({ length: 100 }, (_, index) => ({ index, met: true, evidence: 'fake' }));
  emit({ type: 'result', subtype: 'success', is_error: false, structured_output: { expectations }, usage: {}, modelUsage: { fake: {} }, total_cost_usd: 0 });
} else {
  emit({ type: 'system', subtype: 'init', model: args[args.indexOf('--model') + 1], apiKeySource: 'ANTHROPIC_API_KEY' });
  if (process.env.FAKE_CLAUDE_WINDOW) emit({ type: 'rate_limit_event', rate_limit_info: { status: 'allowed', rateLimitType: process.env.FAKE_CLAUDE_WINDOW } });
  emit({ type: 'assistant', message: { content: [{ type: 'text', text: 'done' }] } });
  emit({ type: 'result', subtype: 'success', is_error: false, result: 'done', num_turns: 1, total_cost_usd: 0, usage: {}, permission_denials: [] });
}
`;

const rows = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);

// Two queued trials, one worker, started from a session that is logged in.
async function run(t, { status, window = '' }) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'api-access-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true }));
  const bin = path.join(dir, 'bin');
  fs.mkdirSync(bin);
  fs.writeFileSync(path.join(bin, 'claude'), FAKE_CLAUDE, { mode: 0o755 });
  const log = path.join(dir, 'calls.jsonl');
  const loggedIn = path.join(dir, 'logged-in');
  const api = createServer((_, res) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end('{}'); });
  await new Promise((ready) => { api.listen(0, '127.0.0.1', ready); });
  const child = spawn(process.execPath, [
    runner, '--variant', 'v1', '--access', 'api', '--suite', 'evals', '--cases', 'evals-6', '--reps', '2', '--workers', '1', '--flow', path.join(dir, 'flow'),
  ], {
    env: {
      ...process.env, PATH: `${bin}${path.delimiter}${process.env.PATH}`, FAKE_CLAUDE_LOG: log, FAKE_CLAUDE_WINDOW: window,
      ANTHROPIC_API_KEY: 'key', ANTHROPIC_BASE_URL: `http://127.0.0.1:${api.address().port}`,
      ANTHROPIC_AUTH_TOKEN: 'login', CLAUDE_CODE_OAUTH_TOKEN: 'login', CLAUDE_CODE_SDK_HAS_HOST_AUTH_REFRESH: '1', CLAUDE_CONFIG_DIR: loggedIn,
    },
  });
  const stderr = [];
  child.stderr.on('data', (chunk) => stderr.push(chunk));
  const code = await new Promise((done) => { child.on('close', done); });
  api.close();
  return {
    code, loggedIn, stderr: Buffer.concat(stderr).toString('utf8'), calls: rows(log), wrote: fs.existsSync(path.join(dir, 'flow')),
    scored: rows(path.join(dir, 'flow/v1/results.jsonl')), errors: rows(path.join(dir, 'flow/v1/errors.jsonl')),
  };
}

test('a key the API rejects runs nothing and says so', async (t) => {
  const r = await run(t, { status: 401 });
  assert.equal(r.calls.length, 0, 'no claude process was started');
  assert.equal(r.code, 3);
  assert.match(r.stderr, /401/);
  assert.equal(r.wrote, false, 'no variant is left behind for a run that never happened');
});

test('neither the agent nor the judge is given a way to a login', async (t) => {
  const r = await run(t, { status: 200 });
  assert.equal(r.scored.length, 2, r.stderr);
  assert.deepEqual([...new Set(r.calls.map((c) => c.judge))].sort(), [false, true], 'both kinds of call were seen');
  for (const call of r.calls) {
    const who = call.judge ? 'judge' : 'agent';
    assert.deepEqual(call.names.filter((n) => /^CLAUDE|OAUTH|AUTH_TOKEN/.test(n) && !['CLAUDE_CONFIG_DIR', 'CLAUDE_CODE_TMPDIR'].includes(n)), [], `${who}: nothing of the launching session`);
    assert.ok(call.names.includes('ANTHROPIC_API_KEY'), `${who}: the key`);
    assert.ok(call.config && call.config !== r.loggedIn, `${who}: a settings folder without the machine's login`);
  }
});

test('a trial served on a subscription is not graded and stops the run', async (t) => {
  const r = await run(t, { status: 200, window: 'five_hour' });
  assert.equal(r.scored.length, 0, 'nothing is graded');
  assert.deepEqual(r.errors.map((e) => [e.rep, e.class]), [[0, 'access-mismatch']]);
  assert.match(r.errors[0].detail, /five_hour/);
  assert.equal(r.calls.length, 1, 'the second trial never started');
});
