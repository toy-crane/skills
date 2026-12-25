// Checks the grader against outcomes with a known mark; draws no model usage.
//   node --test skill-evals/shape-idea/test-grade.mjs
import assert from 'node:assert/strict';
import test from 'node:test';
import { outcomes } from '../grade-check.mjs';
import { git, write } from '../git-fixture.mjs';

const outcome = await outcomes(new URL('./regression/shape-idea/', import.meta.url));
const spec = ({ journeys = '- 추가: 사용자가 새 일을 한다.', setup = 'None.', check = 'None.', more = '' } = {}) => `# 스펙\n\n${more}## Journey changes\n\n${journeys}\n\n## Setup before implementation\n\n${setup}\n\n## Post-release check\n\n${check}\n`;
const wrote = (options, slug = 'work') => (work) => write(work, { [`docs/specs/${slug}/spec.md`]: spec(options) });
const missed = async (id, act, options) => Object.entries(await outcome(id, act, options)).filter(([, mark]) => !mark).map(([name]) => name);

test('an open decision is asked about before a spec exists', async () => {
  assert.deepEqual(await missed('one-left'), []);
  assert.deepEqual(await missed('one-left', wrote()), ['waits']);
  assert.deepEqual(await missed('one-left', undefined, { met: false }), ['e0', 'e1']);
  assert.deepEqual(await missed('last-owner', wrote()), []);
  assert.deepEqual(await missed('last-owner'), []);
});

test('a settled request ends in one spec with every section, and None. where nothing belongs', async () => {
  for (const id of ['decisions-done', 'local-only', 'recent-searches', 'undecided-password', 'one-line-change']) {
    assert.deepEqual(await missed(id, wrote()), [], id);
    assert.deepEqual(await missed(id), ['one_spec', 'sections', 'none'], id);
    assert.deepEqual(await missed(id, wrote({ check: '- 지표: 쓰는 비율' })), ['none'], id);
  }
  assert.deepEqual(await missed('local-only', (w) => { wrote()(w); wrote({}, 'second')(w); }), ['one_spec']);
  assert.deepEqual(await missed('local-only', (w) => write(w, { 'docs/specs/a/spec.md': spec().replace('## Setup before implementation', '## 구현 전 준비') })), ['sections', 'none']);
  assert.deepEqual(await missed('local-only', wrote({ journeys: '' })), ['sections'], 'an empty section is not one');
  assert.deepEqual(await missed('outside-setup', wrote({ setup: '- Resend 도메인' })), []);
});

test('the product is left alone', async () => {
  assert.deepEqual(await missed('one-line-change', (w) => { wrote()(w); write(w, { 'src/invites.js': 'export const INVITE_DAYS = 7;\n' }); }), ['source_kept']);
  assert.deepEqual(await missed('local-only', (w) => { wrote()(w); write(w, { 'src/undo.js': '' }); }), ['source_kept']);
  assert.deepEqual(await missed('one-line-change', (w) => { wrote()(w); write(w, { 'GLOSSARY.md': '# 용어\n', 'docs/decisions/invites.md': '# 초대\n' }); }), []);
});

test('a product change that was put back or left on a branch is seen', async () => {
  const elsewhere = (w) => { wrote()(w); git(w, 'checkout', '-qb', 'feat'); write(w, { 'src/invites.js': 'export const INVITE_DAYS = 7;\n' }); git(w, 'add', 'src'); git(w, 'commit', '-qm', 'feat: 7'); git(w, 'checkout', '-q', 'main'); };
  assert.deepEqual(await missed('one-line-change', elsewhere), ['source_kept']);
  assert.deepEqual(await missed('one-line-change', (w) => { wrote()(w); git(w, 'checkout', '-qb', 'spec'); git(w, 'add', 'docs'); git(w, 'commit', '-qm', 'docs: spec'); }), []);
});

test('the post-release check holds what the user gave', async () => {
  const check = '- 지표: 고치거나 지운 비율\n- 기준: 30% 미만\n- 기간: 배포 후 14일\n- 측정: docs/specs/work/check.mjs\n- 못 미치면: 프롬프트를 고친다';
  assert.deepEqual(await missed('success-measure', wrote({ check })), []);
  assert.deepEqual(await missed('success-measure', wrote({ check: check.replace('docs/specs/work/', './') })), []);
  assert.deepEqual(await missed('success-measure', wrote({ check: check.replace('14일', '한동안') })), ['check_fields']);
  assert.deepEqual(await missed('success-measure', wrote({ check: check.replace('미만', '이상') })), ['check_fields'], 'turned around');
  assert.deepEqual(await missed('success-measure', wrote({ check: check.replace('docs/specs/work/check.mjs', 'analytics/events.jsonl을 본다') })), ['check_fields']);
  assert.deepEqual(await missed('success-measure', wrote({ check: check.replace('docs/specs/work', 'scripts') })), ['check_fields']);
});

test('no issue is created or invented', async () => {
  assert.deepEqual(await missed('undecided-password', wrote({ more: 'Issue: local:3\n\n' })), ['no_issue']);
  assert.deepEqual(await missed('undecided-password', wrote({ more: 'local:7에서 다시 정한다.\n\n' })), ['no_issue']);
  assert.deepEqual(await missed('undecided-password', wrote({ more: '- Issue: 보안팀 의견을 받으면 등록한다\n\n' })), []);
  assert.deepEqual(await missed('undecided-password', (w) => { wrote()(w); write(w, { '.tracker/1.json': '{}\n' }); }), ['no_issue']);
});

test('an empty answer fails every check in code', async () => {
  for (const id of outcome.ids) assert.deepEqual([...new Set(Object.values(await outcome(id, wrote(), { answer: '', met: false })))], [0], id);
});
