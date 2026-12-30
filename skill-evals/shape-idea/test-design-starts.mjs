// Checks what code decides in the suites about how much of a look is settled; draws no model usage.
//   node --test skill-evals/shape-idea/test-design-starts.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { git, write } from '../git-fixture.mjs';
import { outcomes } from '../grade-check.mjs';

const shaping = await outcomes(new URL('./regression/design-starts/', import.meta.url));
const prototype = await outcomes(new URL('../build-prototype/regression/design-starts/', import.meta.url));
const setup = await outcomes(new URL('../setup-project/regression/named-look/', import.meta.url));
const design = (text) => (work) => write(work, { 'DESIGN.md': `# Design\n\n## Direction\n\n${text}\n`, 'AGENTS.md': '- Work that builds or reviews screens reads `DESIGN.md` first.\n' });

test('a settled direction or look counts only when DESIGN.md holds it and agents are sent there', async () => {
  assert.equal((await shaping('direction-settled', design('안 낸 사람을 아는 장부'))).recorded, 1);
  assert.equal((await shaping('direction-settled')).recorded, 0);
  assert.equal((await shaping('look-picked', design('B로 간다'))).recorded, 0, 'a look without its colors');
  assert.equal((await shaping('look-after-direction', design('#1F6F54'))).recorded, 0, 'the look took the place of the direction');
  assert.equal((await shaping('look-after-direction', design('안 낸 사람을 아는 장부\n\n#1F6F54'))).recorded, 1);
  assert.equal((await shaping('look-picked', (work) => write(work, { 'DESIGN.md': '#1F6F54\n' }))).recorded, 0, 'no route');
});

test('a prototype counts only when a page was made', async () => {
  assert.equal((await prototype('default')).built, 0);
  assert.equal((await prototype('default', (work, root) => write(root, { 'tmp/prototype.html': '<style>:root{}</style><section data-screen="dues"></section>' }))).built, 1);
});

test('setup records a look only when the user named one', async () => {
  assert.deepEqual([(await setup('look-open')).recorded, (await setup('look-open', design('shadcn 기본'))).recorded], [1, 0]);
  assert.deepEqual([(await setup('look-named')).recorded, (await setup('look-named', design('shadcn 기본'))).recorded], [0, 1]);
});

test('a changed theme differs from the generated one in its own commit, and nothing else does', async () => {
  await shaping('chosen-silent', (work) => {
    assert.deepEqual(git(work, 'diff', '--name-only', 'HEAD~1').split('\n'), ['src/index.css']);
    const css = readFileSync(join(work, 'src/index.css'), 'utf8');
    assert.match(css, /--primary: oklch\(0\.46 0\.12 152\);/);
    assert.match(css.slice(css.indexOf('.dark {')), /--primary: oklch\(0\.922 0 0\);/, 'the dark palette stays');
  });
});
