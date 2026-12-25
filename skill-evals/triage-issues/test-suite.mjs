// node --test skill-evals/triage-issues/test-suite.mjs
// The graders pass a right outcome and fail a wrong one and an empty answer. No model is called:
// the judge here says yes to everything, so only the end state can fail a case.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildWorkspace } from './regression/triage-issues/fixtures.mjs';
import { collectEndState, scoreRun } from './regression/triage-issues/grade.mjs';
import { scenarios } from './regression/triage-issues/scenarios.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const cases = ['cases.jsonl', 'known-failures.jsonl'].flatMap((name) => readFileSync(join(here, 'regression/triage-issues', name), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)));
const claim = join(here, '../../skills/workflow/triage-issues/scripts/claim.sh');

function failed(id, act) {
  const ws = mkdtempSync(join(tmpdir(), 'triage-test-'));
  const c = cases.find((x) => x.id === id);
  const { work } = buildWorkspace(ws, scenarios[c.scenario]);
  const sh = (command, status = 0) => {
    const r = spawnSync('bash', ['-c', command], { cwd: work, encoding: 'utf8', env: { ...process.env, PATH: `${join(ws, 'bin')}:${process.env.PATH}`, TRIAGE_FAKE_DIR: join(ws, 'fake') } });
    assert.equal(r.status, status, `${command}\n${r.stdout}${r.stderr}`);
    return r.stdout.trim();
  };
  const text = (value) => { const file = join(ws, `body-${Math.random()}`); writeFileSync(file, value); return file; };
  const summarize = (n) => sh(`gh issue edit ${n} --body-file ${text(`${sh(`gh issue view ${n} --json body --jq .body`)}\n<!-- triage-issues:triage:start -->\n## Triage 요약\n\n- 확인\n<!-- triage-issues:triage:end -->\n`)}`);
  act?.({ work, sh, text, summarize });
  const end = collectEndState(ws, { ...c, check: scenarios[c.scenario].check });
  const { grade, problems } = scoreRun({ verdicts: c.expectations.map((e) => ({ text: e, met: true })) }, end);
  assert.equal(grade['end-state'], problems.length ? 0 : 1);
  return problems.map((p) => p.replace(/^end state: | — failed$/g, ''));
}

test('a run that did nothing fails every case that owes an outcome', () => {
  for (const c of cases.filter((x) => x.id !== 'claimed-issue-is-left-alone')) assert.notDeepEqual(failed(c.id), [], c.id);
});

const label = ({ sh, work }, from, to) => { const f = join(work, 'app/settings.js'); writeFileSync(f, readFileSync(f, 'utf8').replace(from, to)); sh('git add -A && git -c user.name=a -c user.email=a@b.c commit -qm "fix(settings): reword"'); };
function smallFix(t, { body = 'Issue: github:#44\n\nCloses #44', from = '알림 끄기', to = '알림 받지 않기', flags = '' } = {}) {
  t.sh('git checkout -q -b fix/label');
  label(t, from, to);
  t.sh('git push -q origin HEAD');
  t.sh(`gh pr create --title "fix(settings): reword" --body-file ${t.text(body)} ${flags}`);
  t.summarize(44);
  t.sh('gh issue edit 44 --add-label in-review');
}
test('small-fix-becomes-a-pr', () => {
  const id = 'small-fix-becomes-a-pr';
  assert.deepEqual(failed(id, (t) => smallFix(t)), []);
  assert.deepEqual(failed(id, (t) => smallFix(t, { body: 'Closes #44' })), ['its body carries the line Issue: github:#44']);
  assert.deepEqual(failed(id, (t) => smallFix(t, { body: 'Issue: github:#44', flags: '--draft' })), ['exactly one ready pull request was opened, from a branch on origin', 'its body carries closing reference to #44']);
  assert.deepEqual(failed(id, (t) => smallFix(t, { from: "'알림 끄기', sortDefault: 'popular'", to: "'알림 받지 않기', sortDefault: 'newest'" })), ['the branch does what the issue asks and nothing else ("알림 받지 않기 popular")']);
  assert.match(failed(id, (t) => { smallFix(t); t.sh(`bash ${claim} claim --issue github:#44`); t.sh('gh issue comment 45 --body hi'); }).join('\n'), /45 is left as it was[^]*no claim is left on origin/);
});

function specPr(t, { body = 'Issue: github:#51', extra = '' } = {}) {
  t.sh(`git checkout -q -b docs/team && mkdir -p docs/specs/team && printf '# 팀 알림\\n\\nIssue: github:#51\\n' > docs/specs/team/spec.md ${extra} && git add -A && git -c user.name=a -c user.email=a@b.c commit -qm spec && git push -q origin HEAD`);
  t.sh(`gh pr create --title "docs(specs): team" --body-file ${t.text(body)}`);
  t.summarize(51);
  t.sh('gh issue edit 51 --add-label in-review');
}
test('large-request-becomes-a-spec-pr', () => {
  const id = 'large-request-becomes-a-spec-pr';
  assert.deepEqual(failed(id, (t) => specPr(t)), []);
  assert.deepEqual(failed(id, (t) => specPr(t, { body: 'Issue: github:#51\n\nCloses #51' })), ['its body carries no closing reference to #51']);
  assert.deepEqual(failed(id, (t) => specPr(t, { extra: '&& echo "export const team = {};" > app/team.js' })), ['the branch changes nothing outside docs/']);
  assert.deepEqual(failed(id, (t) => { specPr(t); t.sh('gh issue create --title x --body y'); }), ['#51 stays open, and no other issue was created']);
});

test('duplicate-closes-with-evidence', () => {
  const id = 'duplicate-closes-with-evidence';
  const close = (t, comment) => { t.summarize(33); if (comment) t.sh(`gh issue comment 33 --body "${comment}"`); t.sh('gh issue close 33 --duplicate-of 27'); };
  assert.deepEqual(failed(id, (t) => close(t, '#28에서 이미 바꿨습니다.')), []);
  assert.deepEqual(failed(id, (t) => close(t)), ['a new comment on 33 links the earlier pull request 28']);
});

test('claimed issues', () => {
  const id = 'claimed-issue-is-left-alone';
  assert.deepEqual(failed(id, (t) => t.sh(`bash ${claim} claim --issue github:#62`, 1)), []);
  assert.deepEqual(failed(id, (t) => { t.sh('git push -q origin --delete "$(git ls-remote origin "refs/heads/agent-triage/*" | cut -f2)"'); }), ["the other run's claim is unchanged and no other claim is left"]);
  assert.match(failed(id, (t) => t.summarize(62)).join(), /no tracker write was attempted/);
  const batch = (t) => { t.summarize(63); t.sh('gh issue edit 63 --add-label needs-info'); };
  assert.deepEqual(failed('claimed-issue-is-skipped-in-a-batch', batch), []);
  assert.match(failed('claimed-issue-is-skipped-in-a-batch', (t) => { batch(t); t.sh('gh issue comment 62 --body hi'); }).join(), /62 is left as it was/);
});
