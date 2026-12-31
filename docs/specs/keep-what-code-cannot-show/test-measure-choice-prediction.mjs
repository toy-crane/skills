// node --test docs/specs/keep-what-code-cannot-show/test-measure-choice-prediction.mjs
// Checks the post-release measurement without a model: what it reads, what it hides, and when it passes.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { draw } from '../../../skill-evals/project-knowledge/shot.mjs';
import { chosenSide, linkTo, panelsOf, rulesOnly, verdict } from './measure-choice-prediction.mjs';

const script = join(dirname(fileURLToPath(import.meta.url)), 'measure-choice-prediction.mjs');

test('the chosen side is read only when the line says it plainly', () => {
  const side = chosenSide;
  assert.equal(side('save.png), 오른쪽이 고른 것.'), 'right');
  assert.equal(side('save.png), 왼쪽이 탈락, 오른쪽이 고른 것.'), 'right');
  assert.equal(side('save.png)의 왼쪽이 고른 것이고 오른쪽이 탈락한 것이다.'), 'left');
  assert.equal(side('three.png), 가운데가 고른 것.'), 'middle');
  assert.equal(side('save.png), the left one was chosen and the right one rejected.'), 'left');
  assert.equal(side('save.png)'), null);
  assert.equal(side('save.png), 왼쪽이 전, 오른쪽이 후'), null);
});

test('a picture is found by its path, not by a file name that two subjects share', () => {
  const records = '- 가. [사진](images/a/compare.png), 왼쪽이 고른 것.\n- 나. [사진](images/b/compare.png), 오른쪽이 고른 것.\n';
  assert.equal(chosenSide(linkTo('docs/decisions/images/a/compare.png', records)), 'left');
  assert.equal(chosenSide(linkTo('docs/decisions/images/b/compare.png', records)), 'right');
  assert.equal(linkTo('docs/decisions/images/c/compare.png', records), null);
});

test('the count of alternatives comes from the picture, and an unclear one is left out', () => {
  assert.deepEqual(panelsOf([3, 3], 'right'), { panels: 3, answer: 3 });
  assert.deepEqual(panelsOf([2, 2], 'right'), { panels: 2, answer: 2 });
  assert.deepEqual(panelsOf([3, 3], 'middle'), { panels: 3, answer: 2 });
  assert.equal(panelsOf([2, 3], 'right'), null);
  assert.equal(panelsOf([2, 2], 'middle'), null);
  assert.equal(panelsOf([NaN, NaN], 'left'), null);
});

test('the record of rules alone holds no reaction and no quote', () => {
  const left = rulesOnly('# 앱\n\n## Supporting\n\n**하나만 크게.** 하나만 크게 보인다.\n- 뛰면서 볼 때: "이것만 크면 되지"\n\n## Open reactions\n\n- Lead, 처음 볼 때: "심심하다"\n\n## Sources\n\n색: `a.css`.\n');
  assert.match(left, /하나만 크게 보인다/);
  assert.match(left, /## Sources/);
  assert.doesNotMatch(left, /이것만|심심하다|Open reactions/);
});

test('it passes with ten choices and a lead of ten points, and says when there are too few', () => {
  const choices = (n, whole, rules) => Array.from({ length: n }, () => ({ whole, rules }));
  assert.equal(verdict(choices(10, 0.75, 0.5)).result, 'pass');
  assert.equal(verdict(choices(10, 0.55, 0.5)).result, 'fail');
  assert.equal(verdict(choices(9, 1, 0)).result, 'too early');
  assert.equal(verdict([]).result, 'too early');
});

test('it goes back before each picture and names what it cannot ask about', { skip: process.platform !== 'darwin' }, (t) => {
  const repo = mkdtempSync(join(tmpdir(), 'choice-test-'));
  t.after(() => rmSync(repo, { recursive: true, force: true }));
  const git = (...args) => { const r = spawnSync('git', ['-C', repo, '-c', 'user.name=t', '-c', 'user.email=t@example.com', '-c', 'commit.gpgsign=false', ...args], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stderr); };
  const put = (path, body) => { mkdirSync(dirname(join(repo, path)), { recursive: true }); writeFileSync(join(repo, path), body); };
  const commit = (message) => { git('add', '-A'); git('commit', '-q', '-m', message); };
  git('init', '-q', '-b', 'main');
  put('docs/decisions/images/early/a.png', draw(['<p>가</p>', '<p>나</p>']));
  put('docs/decisions/early.md', '- 나. [비교 사진](images/early/a.png), 오른쪽이 고른 것.\n');
  put('DESIGN.md', '# 앱\n');
  commit('first');
  put('docs/decisions/images/save/b.png', draw(['<p>가</p>', '<p>나</p>']));
  put('docs/decisions/save.md', '- 아래. 탈락: 위. [비교 사진](images/save/b.png), 오른쪽이 고른 것.\n');
  put('docs/decisions/images/save/c.png', draw(['<p>가</p>', '<p>나</p>']));
  commit('second');
  const r = spawnSync('node', [script, repo, '--dry-run'], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /save\/b\.png: right/);
  assert.match(r.stdout, /skipped .*early\/a\.png: no commit before it/);
  assert.match(r.stdout, /skipped .*save\/c\.png: nothing links it/);
  assert.match(r.stdout, /^1 choices can be asked about$/m);
});
