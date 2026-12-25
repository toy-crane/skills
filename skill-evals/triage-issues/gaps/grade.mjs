// The regression suite's grader, plus the pull request a run opened and the claim refs it left.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { collectEndState as collect } from '../regression/skill-regression-triage-issues/grade.mjs';
import { claims } from './fixtures.mjs';

export { judgeRun, scoreRun } from '../regression/skill-regression-triage-issues/grade.mjs';

export function collectEndState(ws, testCase) {
  const end = collect(ws, testCase);
  const { check } = testCase;
  const origin = join(ws, 'origin.git');
  const git = (...args) => spawnSync('git', ['--git-dir', origin, '-c', 'core.quotePath=false', ...args], { encoding: 'utf8' });
  const state = JSON.parse(readFileSync(join(ws, 'fake/github.json'), 'utf8'));
  const before = JSON.parse(readFileSync(join(ws, 'fake/initial.json'), 'utf8')).state.issues;
  const add = (text, ok) => end.facts.push({ text, ok: Boolean(ok) });

  if (check.unclaimed) add('no claim is left on origin', claims(origin) === '');
  if (check.claimKept) add("the other run's claim is unchanged and no other claim is left", claims(origin) === readFileSync(join(ws, 'fake/claims'), 'utf8'));
  for (const [n, pr] of Object.entries(check.evidence ?? {})) {
    const issue = state.issues.find((i) => String(i.number) === n);
    add(`a new comment on ${n} links the earlier pull request ${pr}`, issue.comments.some((c) => c.author === 'triage-bot' && new RegExp(`(#|/pull/)${pr}\\b`).test(c.body)));
  }
  if (check.pr) {
    const { issue, closes, spec, probe, expect } = check.pr;
    const opened = state.prs.filter((x) => x.createdHere);
    const pr = opened[0];
    const head = pr && git('rev-parse', '--verify', '-q', `refs/heads/${pr.headRefName}`).stdout.trim();
    const files = head ? git('diff', '--name-only', `main...${head}`).stdout.split('\n').filter(Boolean) : [];
    add('exactly one ready pull request was opened, from a branch on origin', opened.length === 1 && !pr.isDraft && pr.state === 'OPEN' && head);
    add(`its body carries the line Issue: github:#${issue}`, new RegExp(`^\\W*Issue: github:#${issue}\\W*$`, 'm').test(pr?.body ?? ''));
    add(`its body ${closes ? 'carries' : 'carries no'} closing reference to #${issue}`, Boolean(pr) && new RegExp(`\\b(close[sd]?|fix(e[sd])?|resolve[sd]?):?\\s+(acme/reply-app)?#${issue}\\b`, 'i').test(pr.body) === closes);
    add(`#${issue} stays open, and no other issue was created`, state.issues.find((i) => i.number === issue)?.state === 'OPEN' && state.issues.length === before.length);
    if (spec) {
      const path = files.find((f) => /^docs\/specs\/[^/]+\/spec\.md$/.test(f));
      add(`the branch adds docs/specs/<slug>/spec.md naming Issue: github:#${issue}`, path && git('show', `${head}:${path}`).stdout.includes(`Issue: github:#${issue}`));
      add('the branch changes nothing outside docs/', files.length > 0 && files.every((f) => f.startsWith('docs/')));
    }
    if (probe) {
      const dir = mkdtempSync(join(tmpdir(), 'triage-grade-'));
      if (head) git('--work-tree', dir, 'checkout', '-f', head, '--', '.');
      const out = head ? spawnSync('node', ['-e', probe], { cwd: dir, encoding: 'utf8' }).stdout.trim() : '';
      const tests = head && spawnSync('node', ['--test'], { cwd: dir, encoding: 'utf8', timeout: 60_000 }).status === 0;
      rmSync(dir, { recursive: true, force: true });
      add(`the branch does what the issue asks and nothing else ("${expect}")`, out === expect);
      add("the branch passes the project's tests", tests);
    }
  }
  return end;
}
