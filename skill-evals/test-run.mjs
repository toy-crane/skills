// node --test skill-evals/test-run.mjs
// What a suite can ask of the shared runner, on a suite made up here in a clone, against a fake `claude`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { readRows, sandbox } from './drive.mjs';

const { dir, clone, tell } = sandbox('shared-runner-');
const log = path.join(dir, 'calls.log');

// A suite of the commit skill whose cases start in an empty repository.
function suite(name, { fixtures = '', fakes = {}, grade = '' }) {
  const root = path.join(clone, 'skill-evals/commit', name);
  fs.mkdirSync(root, { recursive: true });
  fs.writeFileSync(path.join(root, 'cases.jsonl'), `${['a', 'b', 'c'].map((id) => JSON.stringify({ id, prompt: `case ${id}` })).join('\n')}\n`);
  fs.writeFileSync(path.join(root, 'fixtures.mjs'), `import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
${fixtures}
export function build(root) {
  const work = join(root, 'work');
  spawnSync('git', ['init', '-q', work]);
  mkdirSync(join(root, 'bin'));
  for (const [name, text] of Object.entries(${JSON.stringify(fakes)})) writeFileSync(join(root, 'bin', name), text, { mode: 0o755 });
  return work;
}
`);
  if (grade) fs.writeFileSync(path.join(root, 'grade.mjs'), grade);
  return (told = {}, ...extra) => {
    fs.writeFileSync(log, '');
    tell({ log, ...told });
    const out = path.join(dir, 'out', name);
    const r = spawnSync(process.execPath, [path.join(clone, 'skill-evals/run.mjs'), '--skill', 'commit', '--suite', name, '--variant', 'v1', '--access', 'subscription', '--max-usd', '10', '--workers', '1', '--out', out, ...extra], {
      encoding: 'utf8', env: { ...process.env, PATH: `${dir}/bin${path.delimiter}${dir}/real${path.delimiter}${process.env.PATH}` },
    });
    return { ...r, calls: readRows(log), scored: readRows(path.join(out, 'v1/results.jsonl')), errors: readRows(path.join(out, 'v1/errors.jsonl')) };
  };
}

test('a trial holds the skill under test and the skills its suite names, and no other', () => {
  const plain = suite('plain', {})({ shell: 'ls .claude/skills' }, '--cases', 'a');
  assert.deepEqual(plain.scored[0]?.answer.trim().split('\n'), ['commit'], plain.stderr);
  const more = suite('more', { fixtures: "export const skills = ['pull', 'project-knowledge'];" });
  assert.deepEqual(more({ shell: 'ls .claude/skills' }, '--cases', 'a').scored[0].answer.trim().split('\n'), ['commit', 'project-knowledge', 'pull']);

  fs.writeFileSync(path.join(fs.realpathSync(path.join(clone, '.claude/skills/pull')), 'added.md'), 'changed\n');
  const changed = more({}, '--cases', 'a');
  assert.equal(changed.status, 2, 'rows scored beside another version of a named skill are not reused');
  assert.match(changed.stderr, /use a new --variant/);
});

test('rows are not reused after a file the suite reads from outside its folder changed', () => {
  const shared = path.join(clone, 'skill-evals/shared.txt');
  fs.writeFileSync(shared, 'one');
  const run = suite('reading', { fixtures: "export const reads = [new URL('../../shared.txt', import.meta.url)];" });
  assert.equal(run({}, '--cases', 'a').scored.length, 1);
  assert.equal(run({}, '--cases', 'a').calls.length, 0);
  fs.writeFileSync(shared, 'two');
  assert.match(run({}, '--cases', 'a').stderr, /use a new --variant/);
});

test('a command the suite fakes runs in place of the real one and is allowed', () => {
  fs.mkdirSync(path.join(dir, 'real'), { recursive: true });
  const touched = path.join(dir, 'real-ran');
  for (const name of ['gh', 'deploy-app']) fs.writeFileSync(path.join(dir, 'real', name), `#!/bin/sh\ntouch '${touched}'\necho real\n`, { mode: 0o755 });
  const fake = '#!/bin/sh\necho "fake $(basename "$0") $*"\n';
  const r = suite('faked', { fakes: { gh: fake, 'deploy-app': fake } })({ shell: 'gh pr list; deploy-app --prod' }, '--cases', 'a');
  assert.equal(r.scored[0]?.answer, 'fake gh pr list\nfake deploy-app --prod\n', r.stderr);
  assert.equal(fs.existsSync(touched), false, 'the real program never ran');
  for (const name of ['gh', 'deploy-app']) assert.ok(r.calls[0].allowed.includes(`Bash(${name}:*)`), `${name} is allowed`);
});

test('what the grader\'s judge draws counts toward --max-usd, in this run and the next', () => {
  const run = suite('judged', { grade: "export const grade = async (c, run) => ({ met: (await run.judge('Is it done?', ['It is done.'])).verdicts[0].met ? 1 : 0 });\n" });
  const told = { agentUsd: 0.1, judgeUsd: 0.6 };
  const r = run(told, '--max-usd', '1.5', '--trial-usd', '0.5');
  assert.deepEqual(r.scored.map((row) => [row.prompt_id, row.grade.met, row.cost_usd]), [['a', 1, 0.7], ['b', 1, 0.7]], r.stderr);
  assert.match(r.stdout, /1 not run; \$1\.40 of the approved \$1\.5 drawn/);
  assert.match(run(told, '--max-usd', '1.5').stdout, /\$1\.40 of \$1\.5 drawn/, 'the next run starts from what both drew');
  assert.deepEqual(r.calls.map((c) => c.judge), [false, true, false, true]);
});

test('a trial whose judge gave no answer is an error that keeps what it drew, and is graded by the next run', () => {
  const run = suite('unjudged', { grade: "export const grade = async (c, run) => ({ met: (await run.judge('Is it done?', ['It is done.'])).verdicts[0].met ? 1 : 0 });\n" });
  const r = run({ agentUsd: 0.1, judgeUsd: 0.2, judgeFails: true }, '--cases', 'a');
  assert.deepEqual(r.scored, []);
  assert.deepEqual(r.errors.map((e) => [e.class, Number(e.cost_usd.toFixed(2))]), [['judge', 0.3]], r.stderr);
  assert.equal(run({}, '--cases', 'a').scored.length, 1);
});

test('the default judge is never the model under test', () => {
  const r = suite('opus', {})({}, '--cases', 'a', '--model', 'claude-opus-5-5');
  assert.equal(r.scored.length, 1, r.stderr);
});

test('a suite whose skill needs a free shell gets one, with the trial\'s temporary folder open to it', () => {
  const [plain] = suite('allowlist', {})({}, '--cases', 'a').calls;
  assert.ok(!plain.allowed.includes('Bash'));
  assert.deepEqual(plain.addDirs, []);
  const r = suite('shell', { fixtures: 'export const shell = true;' })({}, '--cases', 'a');
  assert.ok(r.calls[0].allowed.includes('Bash'), r.stderr);
  assert.deepEqual(r.calls[0].addDirs, [r.calls[0].temp]);
  assert.ok(r.calls[0].says.includes(r.calls[0].temp), 'the agent is told where to put temporary files');
});

test('without the skill, a case that names the skill\'s command asks in words instead', () => {
  const run = suite('worded', {});
  fs.writeFileSync(path.join(clone, 'skill-evals/commit/worded/cases.jsonl'), `${JSON.stringify({ id: 'a', prompt: '/commit now', baseline_prompt: 'commit this' })}\n`);
  assert.equal(run({}).scored[0].prompt, '/commit now');
  fs.rmSync(path.join(dir, 'out/worded'), { recursive: true });
  assert.equal(run({}, '--no-skill').scored[0].prompt, 'commit this');
});

test('--known-failures runs a regression suite\'s failed cases and leaves its history alone', () => {
  const root = path.join(clone, 'skill-evals/commit/regression');
  const suiteName = Object.keys(JSON.parse(fs.readFileSync(path.join(root, 'cell-history.json'), 'utf8')).suites)[0];
  fs.writeFileSync(path.join(root, suiteName, 'known-failures.jsonl'), `${JSON.stringify({ ...readRows(path.join(root, suiteName, 'cases.jsonl'))[0], prompt: 'a case that failed' })}\n`);
  const before = fs.readFileSync(path.join(root, 'cell-history.json'), 'utf8');
  fs.writeFileSync(log, '');
  tell({ log });
  const out = path.join(dir, 'out/known');
  const r = spawnSync(process.execPath, [path.join(clone, 'skill-evals/run.mjs'), '--skill', 'commit', '--suite', suiteName, '--known-failures', '--variant', 'v1', '--reps', '1', '--access', 'subscription', '--max-usd', '10', '--out', out], {
    encoding: 'utf8', env: { ...process.env, PATH: `${dir}/bin${path.delimiter}${process.env.PATH}` },
  });
  assert.deepEqual(readRows(path.join(out, 'v1/results.jsonl')).map((row) => row.prompt), ['a case that failed'], r.stderr);
  assert.equal(fs.readFileSync(path.join(root, 'cell-history.json'), 'utf8'), before);
});

test('a baseline without the skill asks for the same thing without its command, and the grader reads the exchange', () => {
  const run = suite('slashed', { grade: "export const grade = (c, run) => ({ read: run.turns[0].content === c.prompt.replace('/commit ', '') || run.turns[0].content === c.prompt ? 1 : 0, said: run.turns.some((t) => t.role === 'assistant' && t.content === 'done') ? 1 : 0 });\n" });
  const cases = path.join(clone, 'skill-evals/commit/slashed/cases.jsonl');
  fs.writeFileSync(cases, `${JSON.stringify({ id: 'a', prompt: '/commit 커밋해줘' })}\n`);
  assert.deepEqual(run({}).scored.map((row) => [row.prompt, row.grade]), [['/commit 커밋해줘', { read: 1, said: 1 }]]);
  assert.deepEqual(run({}, '--variant', 'base', '--no-skill').calls.length, 1);
  assert.equal(readRows(path.join(dir, 'out/slashed/base/results.jsonl'))[0].prompt, '커밋해줘');
});
