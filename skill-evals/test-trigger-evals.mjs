// node --test skill-evals/test-trigger-evals.mjs
// scripts/run-claude-trigger-evals.sh runs on the access it was given and on nothing of the machine,
// checked against a fake `claude`; no model is called.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { readRows, sandbox } from './drive.mjs';

const { dir, clone, tell } = sandbox('trigger-');
const log = path.join(dir, 'calls.log');
const cases = JSON.parse(fs.readFileSync(path.join(clone, 'skill-evals/commit/trigger-evals.json'), 'utf8'));
function run(args, told = {}, env = {}) {
  fs.writeFileSync(log, '');
  tell({ log, ...told });
  const r = spawnSync('bash', [path.join(clone, 'scripts/run-claude-trigger-evals.sh'), ...args], {
    encoding: 'utf8', timeout: 280_000, env: { ...process.env, PATH: `${dir}/bin${path.delimiter}${process.env.PATH}`, ANTHROPIC_API_KEY: 'key', GH_TOKEN: 'token', ...env },
  });
  return { ...r, calls: readRows(log) };
}

test('it asks for the access first', () => {
  for (const args of [[], ['1', '2', 'commit'], ['--access', 'both', '1', '2', 'commit']]) {
    const r = run(args);
    assert.equal(r.status, 2);
    assert.match(r.stderr, /--access api\|subscription/);
    assert.equal(r.calls.length, 0, 'nothing ran');
  }
});

test('on a subscription no key and no connector of the machine reaches a trial', () => {
  const r = run(['--access', 'subscription', '1', '4', 'commit'], { skill: 'commit' });
  assert.equal(r.status, 0, r.stderr);
  assert.equal(r.calls.length, cases.length);
  for (const c of r.calls) {
    assert.deepEqual(c.names, []);
    assert.ok(c.args.includes('--strict-mcp-config'));
    assert.deepEqual(c.files.sort(), ['.claude', '.git'], 'an agent that looks around finds no case');
  }
  const { overall, failures } = JSON.parse(r.stdout);
  assert.deepEqual([overall.scored, overall.passed], [cases.length, cases.filter((c) => c.should_trigger).length], 'every trial called commit');
  assert.ok(failures.every((f) => !f.should_trigger && f.selections[0] === 'commit'));
});

test('a named folder is the app the agent looks around in', () => {
  const r = run(['--access', 'subscription', '1', '4', 'commit'], { skill: 'commit' }, { TASK_TRIGGER_PROJECT: path.join(clone, 'skill-evals/shape-idea/fixtures/club-app') });
  assert.equal(r.status, 0, r.stderr);
  for (const c of r.calls) assert.deepEqual(c.files.sort(), ['.claude', '.git', 'README.md', 'package.json', 'src']);
});

test('a trial the key answered is not scored on a subscription, and no other trial starts', () => {
  const r = run(['--access', 'subscription', '1', '1', 'commit'], { skill: 'commit', keySource: 'ANTHROPIC_API_KEY' });
  assert.equal(r.status, 2);
  assert.equal(r.calls.length, 1);
  const { overall, invalid } = JSON.parse(r.stdout);
  assert.deepEqual([overall.total, overall.scored, overall.invalid], [cases.length, 0, cases.length]);
  assert.match(JSON.stringify(invalid), /key source ANTHROPIC_API_KEY/);
});

test('with the key, a key the API does not take runs nothing', () => {
  const r = run(['--access', 'api', '1', '1', 'commit'], {}, { ANTHROPIC_BASE_URL: 'http://127.0.0.1:9' });
  assert.equal(r.status, 3, r.stderr);
  assert.match(r.stderr, /could not be reached/);
  assert.equal(r.calls.length, 0);
});
