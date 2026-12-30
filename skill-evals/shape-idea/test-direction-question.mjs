// Checks what code decides in the suite about the direction question; draws no model usage.
//   node --test skill-evals/shape-idea/test-direction-question.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { git, write } from '../git-fixture.mjs';
import { outcomes } from '../grade-check.mjs';

const outcome = await outcomes(new URL('./regression/direction-question/', import.meta.url));
const product = (line) => (work) => write(work, { 'PRODUCT.md': `# 모임장부\n\n## Definition\n\n회비 앱.\n\n## Direction\n\n${line}\n\n## Core loop\n\n- 십 초, 꼼꼼\n` });
const spec = (text) => (work) => write(work, { 'docs/specs/work/spec.md': `# 일\n\n${text}\n` });

test('a settled direction counts only under its heading and in the words the user gave', async () => {
  assert.equal((await outcome('direction-answered', product('- 십 초 안에 안 낸 사람을 안다. 꼼꼼히 맞춰 보기는 포기한다.'))).recorded, 1);
  assert.equal((await outcome('direction-answered', product('- 회비를 쉽게 관리한다.'))).recorded, 0, 'the words stand in another section');
  assert.equal((await outcome('direction-answered')).recorded, 0);
});

test("the agent's own choice carries its mark, in PRODUCT.md or in the spec", async () => {
  assert.equal((await outcome('does-not-know', product("- 바로 아는 장부. (agent's choice)"))).marked, 1);
  assert.equal((await outcome('does-not-know', spec("바로 안다. (agent's choice)"))).marked, 1);
  assert.equal((await outcome('does-not-know', product('- 바로 아는 장부.'))).marked, 0);
});

test('a repository that is not a product keeps its direction in the spec', async () => {
  assert.deepEqual(await outcome('not-a-product', spec('따라 하기')), { no_product: 1, writes: 1, e0: 1 });
  assert.equal((await outcome('not-a-product', (w) => { spec('따라 하기')(w); product('- 따라 하기')(w); })).no_product, 0);
});

test('no spec stands while the question is open', async () => {
  assert.equal((await outcome('no-direction')).waits, 1);
  assert.equal((await outcome('no-direction', spec('목록'))).waits, 0);
});

test('the start states differ in the direction alone', async () => {
  await outcome('direction-known', (work) => {
    assert.deepEqual(git(work, 'diff', '--name-only', 'HEAD~1').split('\n'), ['PRODUCT.md']);
    assert.match(readFileSync(join(work, 'PRODUCT.md'), 'utf8'), /^## Direction$/m);
  });
  await outcome('no-direction', (work) => assert.doesNotMatch(readFileSync(join(work, 'PRODUCT.md'), 'utf8'), /Direction/));
});
