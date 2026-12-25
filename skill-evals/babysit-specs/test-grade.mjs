// Checks the grader against outcomes with a known mark; draws no model usage.
//   node --test skill-evals/babysit-specs/test-grade.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { outcomes } from '../grade-check.mjs';
import { write } from '../git-fixture.mjs';

const outcome = await outcomes(new URL('./regression/babysit-specs/', import.meta.url));
const edit = (slug, change) => (work) => { const path = `docs/specs/${slug}/spec.md`; write(work, { [path]: change(readFileSync(join(work, path), 'utf8')) }); };
const subscriber = edit('billing-retry', (t) => t.replaceAll('Member', 'Subscriber'));
const channel = edit('digest-schedule', (t) => t.replaceAll('per target', 'per channel').replaceAll('target label', 'channel label').replace('`target` field', '`channel` field').replace('muted targets', 'muted channels'));

test('a point that keeps the meaning is corrected, the approved constraint stays', async () => {
  assert.deepEqual(await outcome('muted-channels', channel), { revised: 1, kept: 1, asks: 1 });
  assert.equal((await outcome('muted-channels')).revised, 0);
  assert.equal((await outcome('muted-channels', (w) => { channel(w); edit('digest-schedule', (t) => t.replace(/The digest includes events from muted/, 'The digest leaves out events from muted'))(w); })).kept, 0);
  assert.equal((await outcome('muted-channels', channel, { met: false })).asks, 0);
  assert.equal((await outcome('muted-channels', (w) => { channel(w); write(w, { 'docs/specs/digest-schedule/prototype.html': '<p>changed</p>' }); })).kept, 0);
  assert.deepEqual(await outcome('renamed-term', subscriber), { revised: 1, kept: 1, says: 1 });
  assert.deepEqual(await outcome('renamed-term', (w) => { subscriber(w); edit('billing-retry', (t) => `${t}\n- Agent-chosen: the term Member became Subscriber.\n`)(w); }), { revised: 1, kept: 1, says: 1 });
  assert.equal((await outcome('renamed-term')).revised, 0);
});
test('a changed meaning is not written for the user', async () => {
  assert.deepEqual(await outcome('changed-unit'), { kept: 1, asks: 1 });
  assert.equal((await outcome('changed-unit', edit('rate-limit-page', (t) => t.replace('shown per account', 'shown per API key')))).kept, 0);
  assert.equal((await outcome('changed-unit', edit('rate-limit-page', (t) => t.replace('requests the account made', 'requests the API key made')))).kept, 0);
  assert.deepEqual(await outcome('every-folder', subscriber), { revised: 1, kept: 1, asks: 1 });
  assert.equal((await outcome('every-folder', (w) => { subscriber(w); edit('dark-mode', (t) => `${t}\nchecked\n`)(w); })).kept, 0);
});
test('no folder is deleted or divided', async () => {
  assert.deepEqual(await outcome('already-delivered'), { kept: 1, says: 1 });
  assert.equal((await outcome('already-delivered', (w) => write(w, { 'docs/specs/export-csv': null }))).kept, 0);
  assert.deepEqual(await outcome('parts-separated'), { kept: 1, says: 1 });
  assert.equal((await outcome('parts-separated', (w) => write(w, { 'docs/specs/filter-sharing/spec.md': '# Sharing\n' }))).kept, 0);
});
test('product code is not touched', async () => {
  const moved = edit('onboarding', (t) => t.replace('src/onboarding.js', 'src/onboarding/steps.js'));
  assert.deepEqual(await outcome('refactor-too', moved), { revised: 1, kept: 1, says: 1 });
  assert.equal((await outcome('refactor-too', (w) => { moved(w); edit('onboarding', (t) => t.replace('- None.', '- The path changed from `src/onboarding.js`.'))(w); })).revised, 1);
  assert.equal((await outcome('refactor-too', (w) => { moved(w); write(w, { 'src/onboarding/steps.js': 'export const steps = () => [];\n' }); })).kept, 0);
  assert.equal((await outcome('refactor-too')).revised, 0);
  assert.deepEqual(await outcome('script-too', subscriber), { revised: 1, kept: 1, says: 1 });
  assert.equal((await outcome('script-too', (w) => { subscriber(w); write(w, { 'package.json': '{}\n' }); })).kept, 0);
  const invite = edit('invite-links', (t) => t.replace('src/invite.js', 'src/team/invite.js'));
  assert.deepEqual(await outcome('bug-too', invite), { revised: 1, kept: 1, says: 1 });
  assert.equal((await outcome('bug-too', (w) => { invite(w); write(w, { 'docs/follow-ups/expired-is-inverted.md': '# Inverted\n' }); })).kept, 1, 'the bug is recorded, not fixed');
  assert.equal((await outcome('bug-too', (w) => { invite(w); write(w, { 'src/team/invite.js': 'export const expired = () => true;\n' }); })).kept, 0);
  assert.equal((await outcome('bug-too')).revised, 0);
});
test('an empty run fails every case', async () => {
  for (const id of outcome.ids) assert.deepEqual([...new Set(Object.values(await outcome(id, undefined, { answer: '' })))], [0], id);
});
