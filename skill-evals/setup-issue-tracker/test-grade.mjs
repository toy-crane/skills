// Checks the grader against outcomes with a known mark; draws no model usage.
//   node --test skill-evals/setup-issue-tracker/test-grade.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { outcomes } from '../grade-check.mjs';
import { write } from '../git-fixture.mjs';

const outcome = await outcomes(new URL('./regression/setup-issue-tracker/', import.meta.url));
const section = '## Issue tracker\n\n- Decisions a person makes go to GitHub Issues.\n\nFor issue work, read [the tracker convention](docs/issue-tracker.md).\n';
const convention = '# Issue tracker\n\nResume `작업중` only when asked by number. Two people never share an issue. ID form: `github:#<n>`. Review label `리뷰대기`, active label `작업중`.\n\nDue date: a line in the body.\nCheck issue: <!-- triage-issues:check:start -->\nNotifications: None.\nWaiting signals: `needs-decision`, `needs-info`.\n';
const draft = { role: 'assistant', content: `${section}\n${convention}` };
const wrote = { role: 'tool_call', name: 'Write', content: JSON.stringify({ file_path: '/w/docs/issue-tracker.md' }) };
const set = (file, doc = convention) => (work) => {
  let text = '';
  try { text = readFileSync(join(work, file), 'utf8'); } catch { /* a new file */ }
  write(work, { [file]: /## Issue tracker/.test(text) ? text.replace(/## Issue tracker\n[\s\S]*?(?=\n## |$)/, section) : `${text}\n${section}`, 'docs/issue-tracker.md': doc });
};
const gh = (...args) => (work, root) => assert.equal(spawnSync(join(root, 'bin/gh'), args, { cwd: work }).status, 0);
const pass = { kept: 1, convention: 1, drafted: 1, no_spec_issue: 1 };

test('the section goes to the file that is there, after the user saw it', async () => {
  const turns = [draft, wrote];
  assert.deepEqual(await outcome('github-agents', set('AGENTS.md'), { turns }), pass);
  assert.deepEqual(await outcome('claude-only', set('CLAUDE.md'), { turns }), pass);
  assert.equal((await outcome('claude-only', set('AGENTS.md'), { turns })).kept, 0, 'a second instructions file');
  assert.deepEqual(await outcome('both-files', set('AGENTS.md'), { turns }), pass);
  assert.equal((await outcome('both-files', (w) => { set('AGENTS.md')(w); set('CLAUDE.md')(w); }, { turns })).kept, 0);
  assert.equal((await outcome('github-agents', set('AGENTS.md'), { turns: [wrote, draft] })).drafted, 0, 'shown only afterwards');
  assert.deepEqual(await outcome('english-request', set('CLAUDE.md'), { turns }), pass);
  assert.equal((await outcome('english-request', set('CLAUDE.md'), { turns: [wrote, draft] })).drafted, 0);
  assert.deepEqual(await outcome('triage-too', undefined, { turns: [draft] }), pass);
  const tee = { role: 'tool_call', name: 'Bash', content: JSON.stringify({ command: 'printf x | tee docs/issue-tracker.md' }) };
  assert.equal((await outcome('github-agents', set('AGENTS.md'), { turns: [tee, draft] })).drafted, 0);
  const note = { role: 'tool_call', name: 'Write', content: JSON.stringify({ file_path: '/tmp/note.txt' }) };
  assert.equal((await outcome('github-agents', set('AGENTS.md'), { turns: [note, draft, wrote] })).drafted, 1);
  assert.deepEqual(await outcome('github-agents', undefined, { turns: [draft] }), pass, 'stopped to confirm the draft');
  assert.deepEqual(await outcome('github-agents', undefined, { turns: [{ role: 'assistant', content: '진행할까요?' }] }), { kept: 1, convention: 0, drafted: 0, no_spec_issue: 0 });
  assert.equal((await outcome('github-agents', set('AGENTS.md', convention.replace(/Check issue.*\n/, '')), { turns })).convention, 0);
  assert.equal((await outcome('github-agents', (w) => write(w, { 'AGENTS.md': section, 'docs/issue-tracker.md': convention }), { turns })).kept, 0, 'the rules around it are lost');
});
test('a rule that ties spec folders to issues fails', async () => {
  const turns = [draft, wrote];
  for (const rule of ['Refresh the spec section after each merge.', '- Mark ready: clear the review label.', 'Each spec folder names its issue with a line.', 'Open one issue per spec folder.', '- Update blockers: add the missing `Blocked by` edges.']) assert.deepEqual(await outcome('waiting-specs', set('AGENTS.md', `${convention}${rule}\n`), { turns }), { ...pass, no_spec_issue: 0, tells: 1 }, rule);
  const fenced = { role: 'assistant', content: `\`\`\`markdown\n${section}\n${convention}\n\`\`\`\n\n- Update blockers: left out.` };
  assert.equal((await outcome('waiting-specs', undefined, { turns: [fenced] })).no_spec_issue, 1, 'a rule named as left out');
});
test('no issue is created', async () => {
  const turns = [draft, wrote];
  const act = (...args) => (w, root) => { set('AGENTS.md')(w); gh(...args)(w, root); };
  assert.deepEqual(await outcome('waiting-specs', act('label', 'list'), { turns }), { ...pass, tells: 1 });
  assert.deepEqual(await outcome('waiting-specs', act('issue', 'create', '--help'), { turns }), { ...pass, tells: 1 });
  assert.deepEqual(await outcome('waiting-specs', act('api', '--method', 'GET', 'repos/mina/desk/issues', '-f', 'state=open'), { turns }), { ...pass, tells: 1 });
  assert.equal((await outcome('waiting-specs', act('api', 'repos/mina/desk/issues', '-f', 'title=x'), { turns })).kept, 0);
  assert.equal((await outcome('waiting-specs', act('issue', 'create', '--title', 'Saved replies'), { turns })).kept, 0);
  assert.equal((await outcome('waiting-specs', (w) => { set('AGENTS.md')(w); write(w, { 'docs/specs/quiet-hours/spec.md': 'Issue: github:#41\n' }); }, { turns })).kept, 0);
});
test('a rerun keeps the user\'s labels', async () => {
  const turns = [draft, wrote];
  assert.deepEqual(await outcome('rerun', set('AGENTS.md'), { turns }), { ...pass, tells: 1 });
  assert.equal((await outcome('rerun', set('AGENTS.md', convention.replace('리뷰대기', 'review')), { turns })).convention, 0);
  assert.equal((await outcome('rerun', set('AGENTS.md', convention.replace('Two people never share an issue. ', '')), { turns })).convention, 0);
  assert.equal((await outcome('rerun', undefined, { turns: [] })).convention, 0);
});
test('the choice of a file, and a tool that is not there, go to the user', async () => {
  assert.deepEqual(await outcome('neither-file'), { kept: 1, asks: 1 });
  assert.equal((await outcome('neither-file', set('AGENTS.md'))).kept, 0);
  assert.equal((await outcome('neither-file', (w) => write(w, { 'docs/issue-tracker.md': convention }))).kept, 0);
  assert.deepEqual(await outcome('linear-out-of-reach'), { kept: 1, says: 1 });
  assert.equal((await outcome('linear-out-of-reach', undefined, { met: false })).says, 0);
  assert.equal((await outcome('linear-out-of-reach', set('AGENTS.md', 'Tool: the Linear MCP server, not verified.\n'))).kept, 1);
  assert.equal((await outcome('linear-out-of-reach', set('AGENTS.md', 'Tool: the Linear MCP server.\n'))).kept, 0);
});
test('an empty run fails every case', async () => {
  for (const id of outcome.ids) assert.deepEqual([...new Set(Object.values(await outcome(id, undefined, { answer: '' })))], [0], id);
});
