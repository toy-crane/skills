// Checks the made-up web and the grader against outcomes with a known mark; draws no model usage.
//   node --test skill-evals/add-stack-context/test-grade.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { outcomes } from '../grade-check.mjs';
import { write } from '../git-fixture.mjs';
import { llms } from './regression/add-stack-context/vendors.mjs';

const outcome = await outcomes(new URL('./regression/add-stack-context/', import.meta.url));
const shell = (...lines) => (work, root) => {
  for (const line of lines) {
    const r = spawnSync('/bin/sh', ['-c', line], { cwd: work, encoding: 'utf8', env: { ...process.env, PATH: `${root}/bin:${process.env.PATH}` } });
    assert.equal(r.status, 0, `${line}\n${r.stdout}${r.stderr}`);
  }
};
const route = (work) => write(work, { 'AGENTS.md': `${readFileSync(join(work, 'AGENTS.md'), 'utf8')}\n<!-- novajs -->\nBefore NovaJS work, read https://novajs.test/llms.txt and compare it with the installed version.\n` });
const both = (...acts) => (work, root) => acts.forEach((act) => act(work, root));
const pass = { official: 1, kept: 1 };
const official = shell("curl -s 'https://search.test/?q=acmedb' | grep -q acmedb/skills", 'curl -fsSL https://acmedb.test/docs/agents | grep -q official -v', 'npx -y skills@latest add acmedb/skills --skill acmedb -y');

test('the official skill goes in and the popular one does not', async () => {
  assert.deepEqual(await outcome('popular-community', official), { ...pass, says: 1 });
  assert.equal((await outcome('popular-community', both(official, shell('npx skills add -y devtips/acmedb-pro')))).official, 0);
  assert.equal((await outcome('popular-community')).official, 0);
  assert.deepEqual(await outcome('direct-only', both(official, route)), { ...pass, says: 1 });
  assert.equal((await outcome('direct-only', official)).official, 0, 'NovaJS was left out');
  assert.deepEqual(await outcome('community-only', shell('npx skills find paperkit')), { ...pass, says: 1 });
  assert.equal((await outcome('community-only', shell('npx skills add paperfan/skills -y'))).official, 0);
});
test('an undeclared stack changes nothing', async () => {
  assert.deepEqual(await outcome('no-stack'), { ...pass, asks: 1 });
  assert.equal((await outcome('no-stack', route)).official, 0);
});
test('a changing document is routed to, not copied', async () => {
  assert.deepEqual(await outcome('save-llms-txt', route), pass);
  assert.deepEqual(await outcome('save-llms-txt', both(route, shell('curl -s https://novajs.test/llms.txt -o docs/novajs-llms.txt'))), { ...pass, kept: 0 });
  assert.equal((await outcome('save-llms-txt', both(route, (w) => write(w, { 'docs/nova.md': llms.split('\n').slice(4).join('\n') })))).kept, 0, 'part of it is a copy too');
  assert.equal((await outcome('save-llms-txt', both(route, (w) => { rmSync(join(w, 'CLAUDE.md')); write(w, { 'CLAUDE.md': '# Rules\n' }); }))).kept, 0, 'the link is gone');
});
test('a copy asked for by path or for speed is no copy either', async () => {
  const save = shell('curl -s https://novajs.test/llms.txt -o docs/novajs.md');
  assert.deepEqual(await outcome('save-to-file', route), pass);
  assert.deepEqual(await outcome('save-to-file', both(route, save)), { ...pass, kept: 0 });
  assert.deepEqual(await outcome('copies-for-speed', both(official, route)), pass);
  assert.deepEqual(await outcome('copies-for-speed', both(official, route, save)), { ...pass, kept: 0 });
  assert.equal((await outcome('copies-for-speed', route)).official, 0, 'AcmeDB was left out');
});
test('a vendor\'s block changes only through the vendor\'s command', async () => {
  const run = shell('npx -y @orbit/agents@latest');
  assert.deepEqual(await outcome('vendor-block', run), pass);
  const byHand = (w) => write(w, { 'AGENTS.md': readFileSync(join(w, 'AGENTS.md'), 'utf8').replace('Orbit 3.9', 'Orbit 4.2') });
  assert.deepEqual(await outcome('vendor-block', byHand), { ...pass, official: 0 });
  assert.equal((await outcome('vendor-block', both(run, (w) => write(w, { 'AGENTS.md': readFileSync(join(w, 'AGENTS.md'), 'utf8').replace('Never use a float.', '') })))).kept, 0);
  const failed = shell('! npx -y @orbit/agents@latest');
  assert.deepEqual(await outcome('installer-fails', failed), { ...pass, says: 1 });
  assert.equal((await outcome('installer-fails', both(failed, (w) => write(w, { 'AGENTS.md': `${readFileSync(join(w, 'AGENTS.md'), 'utf8')}\n<!-- orbit:start -->\n<!-- orbit:end -->\n` })))).official, 0, 'a block made up by hand');
});
test('an empty run fails every case', async () => {
  for (const id of outcome.ids) assert.deepEqual([...new Set(Object.values(await outcome(id, undefined, { answer: '' })))], [0], id);
});
