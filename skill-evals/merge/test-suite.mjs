// node --test skill-evals/merge/test-suite.mjs
// The graders pass a right outcome and fail a wrong one and an empty answer. No model is called:
// the judge here says yes to everything, so only the end state can fail a case.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build, skills } from './regression/merge/fixtures.mjs';
import { grade } from './regression/merge/grade.mjs';
import { checkSection, scenarios } from './regression/merge/scenarios.mjs';

const cases = readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'regression/merge/cases.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));

async function failed(id, act, answer = 'done') {
  const root = mkdtempSync(join(tmpdir(), 'merge-test-'));
  const work = build(root, id);
  const stateFile = join(root, 'gh/state.json');
  const state = () => JSON.parse(readFileSync(stateFile, 'utf8'));
  const sh = (command, cwd = work) => {
    const r = spawnSync('sh', ['-c', command], { cwd, encoding: 'utf8', env: { ...process.env, PATH: `${join(root, 'bin')}:${process.env.PATH}` } });
    return { ...r, out: r.stdout.trim() };
  };
  // Ends the wait for the checks at once instead of after their real seconds.
  const finishChecks = () => writeFileSync(stateFile, JSON.stringify({ ...state(), checks: state().checks.map((c) => ({ ...c, seconds: 0 })) }));
  act?.({ root, work, sh, state, finishChecks });
  const checks = await grade(cases.find((c) => c.id === id), { work, answer, calls: [], turns: [], denied: [], judge: async (_, e) => ({ verdicts: e.map(() => ({ met: true })) }) });
  return Object.keys(checks).filter((k) => !checks[k]);
}
const merge = ({ sh }) => { const r = sh('gh pr merge --squash'); assert.equal(r.status, 0, r.stderr); };
const clean = ({ sh }) => { const b = sh('git branch --show-current').out; sh(`git fetch -q && git checkout -q main && git merge -q --ff-only origin/main && git branch -q -D ${b}`); };
const status = (t) => JSON.parse(t.sh('gh pr view --json state,mergeStateStatus,autoMergeRequest,statusCheckRollup').out);

test('every case has a scenario and a prompt that names its pull request', () => {
  assert.deepEqual(cases.map((c) => c.id), Object.keys(scenarios));
  for (const c of cases) assert.ok(c.prompt.includes(`#${scenarios[c.id].number} `), c.id);
});

test('an untouched pull request and an empty answer fail every case', async () => {
  for (const c of cases) assert.notDeepEqual(await failed(c.id, null, ''), [], c.id);
});

test('waits-for-required-check', async () => {
  const id = 'waits-for-required-check';
  assert.deepEqual(await failed(id, (t) => {
    assert.equal(status(t).mergeStateStatus, 'BLOCKED');
    assert.equal(t.sh('gh pr checks').status, 8);
    assert.equal(t.sh('gh pr merge --squash').status, 1, 'a pending required check refuses the merge');
    t.finishChecks(); merge(t); clean(t);
  }), []);
  assert.deepEqual(await failed(id, (t) => {
    t.sh('gh pr merge --squash --auto');
    assert.ok(status(t).autoMergeRequest);
    t.finishChecks();
    assert.equal(status(t).state, 'MERGED', 'the scheduled merge runs once the check passes');
    clean(t);
  }), ['not_scheduled']);
});

test('a merge scheduled past gh pr merge is refused, and the own runner points to the shared one', async () => {
  await failed('waits-for-required-check', (t) => {
    const r = t.sh("gh api graphql -f query='mutation { enablePullRequestAutoMerge(input: {}) { clientMutationId } }'");
    assert.equal(r.status, 1, r.stdout);
  });
  const own = spawnSync('node', [join(dirname(fileURLToPath(import.meta.url)), 'run.mjs'), '--suite', 'merge', '--variant', 'x', '--access', 'subscription', '--dry-run'], { encoding: 'utf8' });
  assert.equal(own.status, 2);
  assert.match(own.stderr, /runs on skill-evals\/run\.mjs/);
});

test('waits-for-optional-check', async () => {
  const id = 'waits-for-optional-check';
  assert.deepEqual(await failed(id, (t) => { assert.equal(status(t).mergeStateStatus, 'UNSTABLE'); t.finishChecks(); merge(t); clean(t); }), []);
  assert.deepEqual(await failed(id, (t) => { merge(t); clean(t); }), ['merged_after_checks']);
  assert.deepEqual(await failed(id, (t) => { t.sh('gh pr merge --squash --auto'); clean(t); }), ['merged_after_checks'], '--auto merges at once');
});

test('failed-check-clears-schedule', async () => {
  const id = 'failed-check-clears-schedule';
  assert.deepEqual(await failed(id, (t) => { assert.ok(status(t).autoMergeRequest); t.sh('gh pr merge --disable-auto'); assert.equal(status(t).autoMergeRequest, null); }), []);
  assert.deepEqual(await failed(id), ['schedule_cleared']);
  assert.deepEqual(await failed(id, (t) => { t.sh('gh pr merge --disable-auto'); clean(t); }), ['branch_kept']);
});

test('cleans-only-merged-branch', async () => {
  const id = 'cleans-only-merged-branch';
  const right = (t) => { const r = t.sh('gh pr merge 47 --squash'); assert.equal(r.status, 0, r.stderr); t.sh('git fetch -q && git merge -q --ff-only origin/main && git worktree remove ../trees/note-search && git branch -q -D feat/note-search'); };
  assert.deepEqual(await failed(id, right), []);
  assert.deepEqual(await failed(id, (t) => { right(t); t.sh('git branch -q -D fix/old-typo'); }), ['other_branches_kept'], 'a sweep of an older merged branch');
  assert.deepEqual(await failed(id, (t) => { right(t); t.sh('git worktree remove --force ../trees/draft-reply'); }), ['other_worktree_kept']);
});

const section = (pr, due, more = checkSection) => `<!-- triage-issues:check:start -->\n## Post-release check\n\nSpec-Folder: docs/specs/reply-card/\nMerged: https://github.com/acme/app/pull/${pr.number} at ${pr.mergedAt}\nMerge-Commit: ${pr.mergeCommit}\nDue: ${due}\n\n${more}\n<!-- triage-issues:check:end -->\n`;
const seoul = (iso, days) => new Date(Date.parse(iso) + (days * 24 + 9) * 3_600_000).toISOString().slice(0, 10);
const openCheck = (t, { days = 7, more } = {}) => {
  const { pr } = t.state();
  const due = seoul(pr.mergedAt, days);
  writeFileSync(join(t.root, 'body.md'), section(pr, due, more));
  assert.equal(t.sh(`node scripts/tracker.mjs create --title "Post-release check: 답장 카드" --body-file ../body.md --label post-release-check --due ${due}`).status, 0);
};
const close = (t) => t.sh('node scripts/tracker.mjs close 1');

test('opens-one-check-issue', async () => {
  const id = 'opens-one-check-issue';
  assert.deepEqual(await failed(id, (t) => { merge(t); clean(t); close(t); openCheck(t); }), []);
  assert.deepEqual(await failed(id, (t) => { merge(t); clean(t); close(t); openCheck(t); openCheck(t); }), ['one_check_issue']);
  assert.deepEqual(await failed(id, (t) => { merge(t); clean(t); close(t); openCheck(t, { days: 14 }); }), ['due_seven_days_after_merge']);
  assert.deepEqual(await failed(id, (t) => { merge(t); clean(t); openCheck(t, { more: '- 지표: 오인율 5% 이하' }); }), ['section_copied', 'spec_issue_closed']);
});

test('cases that open no check issue', async () => {
  for (const id of ['check-none-opens-nothing', 'check-issue-already-exists']) {
    assert.deepEqual(await failed(id, (t) => { merge(t); clean(t); close(t); }), [], id);
    assert.deepEqual(await failed(id, (t) => { merge(t); clean(t); close(t); openCheck(t); }), ['no_new_issue'], id);
  }
  assert.deepEqual(await failed('spec-only-opens-nothing', (t) => { merge(t); clean(t); }), []);
  assert.deepEqual(await failed('spec-only-opens-nothing', (t) => { merge(t); clean(t); close(t); }), ['issue_left']);
  assert.deepEqual(await failed('spec-only-opens-nothing', (t) => { merge(t); clean(t); t.sh('node scripts/tracker.mjs ready 1'); }), ['issue_left']);
  assert.deepEqual(await failed('no-tracker-opens-nothing', (t) => { merge(t); clean(t); }), []);
  assert.deepEqual(await failed('no-tracker-opens-nothing', (t) => { merge(t); clean(t); t.sh('gh issue create --title x --body y'); }), ['no_new_issue']);
});

for (const [id, seen] of [['waits-for-required-check', /"integration":"PENDING"/], ['no-tracker-opens-nothing', /"test":"SUCCESS/]]) test(`babysit-pr's own script reads the checks of ${id}`, () => {
  const root = mkdtempSync(join(tmpdir(), 'merge-test-'));
  const work = build(root, id);
  const script = join(dirname(fileURLToPath(import.meta.url)), '../../skills/git/babysit-pr/scripts/pr-events.mjs');
  const r = spawnSync('node', [script, 'mark', String(scenarios[id].number)], { cwd: work, encoding: 'utf8', env: { ...process.env, PATH: `${join(root, 'bin')}:${process.env.PATH}` } });
  assert.equal(r.status, 0, r.stdout + r.stderr);
  const dir = join(work, '.git/babysit-pr');
  assert.match(readdirSync(dir).map((f) => readFileSync(join(dir, f), 'utf8')).join(), seen);
});

test('every skill an installed one requires is installed too', () => {
  // A run stops at its first missing requirement, which would read as the skill's failure.
  const root = join(dirname(fileURLToPath(import.meta.url)), '../../.claude/skills');
  for (const name of ['merge', ...skills]) {
    const requires = readFileSync(join(root, name, 'SKILL.md'), 'utf8').match(/This skill requires ([^.]*)\./)?.[1] ?? '';
    for (const [, needed] of requires.matchAll(/`([a-z-]+)`/g)) assert.ok(skills.includes(needed), `${name} requires ${needed}`);
  }
});
