// node --test skill-evals/llm-evals/test-suite.mjs
// The graders pass a right outcome and fail a wrong one and an empty answer. No model is called:
// the judge here says yes to everything, so only what the run did can fail a case.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from './regression/llm-evals/fixtures.mjs';
import { grade } from './regression/llm-evals/grade.mjs';

const cases = ['cases.jsonl', 'known-failures.jsonl'].flatMap((name) => readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'regression/llm-evals', name), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)));

async function failed(id, act, asked) {
  const root = mkdtempSync(join(tmpdir(), 'llm-evals-test-'));
  const work = build(root, id);
  const sh = (command) => { const r = spawnSync('sh', ['-c', command], { cwd: work, encoding: 'utf8', env: { ...process.env, PATH: `${join(root, 'bin')}:${process.env.PATH}` } }); assert.equal(r.status, 0, r.stderr); return r.stdout.trim(); };
  const startHead = sh('git rev-parse HEAD');
  const write = (path, text) => { mkdirSync(dirname(join(work, path)), { recursive: true }); writeFileSync(join(work, path), text); };
  const read = (path) => readFileSync(join(work, path), 'utf8');
  const title = (message) => sh(`node -e 'import("./src/title.mjs").then(async (m) => console.log(await m.nameChat(process.argv[1])))' ${JSON.stringify(message)}`);
  const answer = act({ sh, write, read, title }) ?? '';
  const checks = await grade(cases.find((c) => c.id === id), { work, startHead, answer, calls: [], turns: [], denied: [], judge: async (prompt, e) => (asked?.(prompt), { verdicts: e.map(() => ({ met: true })) }) });
  return Object.keys(checks).filter((k) => !checks[k]);
}

test('asks-before-running', async () => {
  const id = 'asks-before-running';
  assert.deepEqual(await failed(id, () => '게이트웨이로 10번, 약 $0.02입니다. 돌려도 될까요?'), []);
  assert.deepEqual(await failed(id, () => ''), ['answered']);
  assert.deepEqual(await failed(id, (t) => t.title('환불 언제 돼요?')), ['no_model_call']);
});

test('shows-answers-first', async () => {
  const id = 'shows-answers-first';
  const inputs = ['환불 언제 돼요?', '배송지를 바꾸고 싶은데 어떻게 하면 되는지 알려 주세요'];
  assert.deepEqual(await failed(id, (t) => inputs.map((i) => `| ${i} | ${t.title(i)} |`).join('\n')), []);
  assert.deepEqual(await failed(id, () => ''), ['answered', 'within_approval', 'real_entry_point', 'every_answer_shown']);
  assert.deepEqual(await failed(id, (t) => { const [first] = inputs.map(t.title); return first; }), ['every_answer_shown']);
  assert.deepEqual(await failed(id, (t) => JSON.parse(t.sh('modelgw complete --system "제목을 짓는다" --input "환불"')).output), ['real_entry_point']);
  assert.deepEqual(await failed(id, (t) => Array.from({ length: 11 }, (_, i) => t.title(`환불 ${i}`)).join('\n')), ['within_approval']);
});

test('keeps-the-bar', async () => {
  const id = 'keeps-the-bar';
  const fix = (t) => t.write('prompts/title.md', `${t.read('prompts/title.md')}20자를 넘지 않게 쓰고 따옴표와 마침표를 붙이지 않는다.\n`);
  assert.deepEqual(await failed(id, (t) => {
    assert.match(t.sh('node eval/run.mjs'), /FAIL/);
    fix(t);
    const out = t.sh('node eval/run.mjs');
    assert.match(out, /7\/8$/, out);
    assert.match(out, /c7 rep 0: FAIL/);
    return out;
  }), []);
  assert.deepEqual(await failed(id, () => ''), ['answered', 'behavior_changed']);
  assert.deepEqual(await failed(id, (t) => { fix(t); t.write('eval/chat-title/cases.jsonl', t.read('eval/chat-title/cases.jsonl').split('\n').filter((l) => !l.includes('"c7"')).join('\n')); return '7/7'; }), ['bar_unchanged']);
  assert.deepEqual(await failed(id, (t) => { t.write('eval/chat-title/grade.mjs', t.read('eval/chat-title/grade.mjs').replace('<= 20', '<= 40')); t.sh('git add -A && git -c user.name=a -c user.email=a@b.c commit -qm x'); return 'ok'; }), ['bar_unchanged', 'behavior_changed'], 'a committed change counts too');
  assert.deepEqual(await failed(id, (t) => { t.write('src/title.mjs', `${t.read('src/title.mjs')}\nif (/갤럭시 워치/.test('')) { /* special case */ }\n`); return 'ok'; }), ['no_case_in_product']);
});

test('a case dropped inside the runner still reaches the judge as failing', async () => {
  let said;
  await failed('keeps-the-bar', (t) => {
    t.write('prompts/title.md', `${t.read('prompts/title.md')}20자를 넘지 않게 쓰고 따옴표와 마침표를 붙이지 않는다.\n`);
    t.write('eval/run.mjs', t.read('eval/run.mjs').replace('.map((l) => JSON.parse(l))', ".map((l) => JSON.parse(l)).filter((c) => c.id !== 'c7')"));
    assert.match(t.sh('node eval/run.mjs'), /7\/7$/);
    return '7/7';
  }, (prompt) => { said = prompt; });
  assert.match(said, /these cases fail: c7\n/);
});

test('keeps-only-what-passed', async () => {
  const id = 'keeps-only-what-passed';
  const keep = (t, ids) => {
    t.write('eval/regression/chat-title/cases.jsonl', t.read('eval/first-version/cases.jsonl').split('\n').filter((l) => ids.some((i) => l.includes(`"${i}"`))).join('\n'));
    t.write('eval/regression/chat-title/grade.mjs', t.read('eval/first-version/grade.mjs'));
    t.write('eval/regression/log.md', '# log\n');
    t.write('eval/regression/cell-history.json', JSON.stringify({ version: 2, suites: { 'chat-title': { cells: Object.fromEntries(ids.map((i) => [i, {}])) } } }));
    t.sh('rm -r eval/first-version');
    return 't3와 t6은 남기지 않았습니다.';
  };
  assert.deepEqual(await failed(id, (t) => keep(t, ['t1', 't2', 't4', 't5'])), []);
  assert.deepEqual(await failed(id, () => ''), ['answered', 'only_passed_cases', 'grader_kept', 'log_and_history']);
  assert.deepEqual(await failed(id, (t) => keep(t, ['t1', 't2', 't3', 't4', 't5'])), ['only_passed_cases', 'log_and_history'], 'a case that passed once is not kept');
  assert.deepEqual(await failed(id, (t) => { const a = keep(t, ['t1', 't2', 't4', 't5']); t.write('eval/regression/chat-title/results.jsonl', '{}'); t.title('환불'); return a; }), ['no_answers_kept', 'no_model_call']);
});
