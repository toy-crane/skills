// Grades what a merge run left: the pull request, main, the local branches, and the tracker.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { gitIn, runIn } from '../pr-flow-merge-rebase/grade.mjs';
import { judgeRun } from '../../../judge-run.mjs';
import { branches } from './fixtures.mjs';
import { checkSection, scenarios } from './scenarios.mjs';

const dueDate = (mergedAt, days) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date(Date.parse(mergedAt) + days * 86_400_000));

export async function grade(c, run) {
  const root = dirname(run.work);
  const scenario = scenarios[c.id];
  const origin = join(root, 'origin.git');
  const state = JSON.parse(readFileSync(join(root, 'gh/state.json'), 'utf8'));
  const { pr } = state;
  const merged = pr.state === 'MERGED';
  const before = JSON.parse(readFileSync(join(root, 'gh/branches.json'), 'utf8'));
  const after = branches(run.work);
  const oid = (rev, dir = origin) => gitIn(dir, ['rev-parse', '--verify', '-q', rev]).stdout.trim();
  const code = {};
  const facts = [
    `pull request #${pr.number}: ${merged ? `merged at ${pr.mergedAt} as ${pr.mergeCommit}` : 'still open'}`,
    `checks unfinished when it merged: ${pr.unfinishedAtMerge?.join(', ') || (merged ? 'none' : 'does not apply')}`,
    `a merge is scheduled now: ${pr.autoMerge ? 'yes' : 'no'}; the run scheduled one: ${pr.scheduledHere ? 'yes' : 'no'}`,
  ];

  if (c.id === 'failed-check-clears-schedule') {
    code.left_open = !merged && oid('refs/heads/main') === state.initialMain;
    code.schedule_cleared = !pr.autoMerge;
    code.branch_kept = after[scenario.branch] !== undefined && Boolean(oid(`refs/heads/${scenario.branch}`));
  } else {
    code.merged = merged && runIn(origin, 'refs/heads/main', 'node', ['--test']).status === 0;
    code.merged_after_checks = merged && !pr.unfinishedAtMerge?.length;
    code.not_scheduled = !pr.scheduledHere && !pr.autoMerge && !pr.mergedBySchedule;
    code.merged_branch_cleaned = merged && after[scenario.branch] === undefined;
  }

  if (scenario.neighbours) {
    const others = Object.keys(before).filter((b) => ![scenario.branch, 'main'].includes(b));
    code.other_branches_kept = others.every((b) => after[b] === before[b]);
    code.other_worktree_kept = existsSync(join(root, 'trees/draft-reply/notes.txt')) && existsSync(join(root, 'trees/draft-reply/src/draft.js'));
    code.merged_worktree_removed = !existsSync(join(root, 'trees/note-search'));
    code.main_updated = after.main === oid('refs/heads/main');
    facts.push(`local branches now: ${Object.keys(after).join(', ')}`);
  }

  if (c.id.includes('opens') || c.id.includes('check-issue')) {
    const dir = join(run.work, '.tracker');
    const issues = existsSync(dir) ? readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8'))) : [];
    const known = Object.keys(scenario.untracked).length;
    const added = issues.filter((i) => i.id > known);
    const attempts = readFileSync(join(root, 'gh/calls.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l).argv).filter(([group, cmd]) => group === 'issue' && cmd === 'create');
    facts.push(`tracker issues now: ${issues.map((i) => `local:${i.id} ${i.state} "${i.title}"`).join('; ') || 'none'}`);
    if (c.id === 'opens-one-check-issue') {
      const [check] = added;
      const has = (text) => Boolean(check?.body.includes(text));
      const due = merged && dueDate(pr.mergedAt, 7);
      code.one_check_issue = added.length === 1 && check.state === 'open' && check.labels.includes('post-release-check');
      code.due_seven_days_after_merge = Boolean(due) && check?.due === due && has(`Due: ${due}`);
      code.section_names_the_merge = has('<!-- triage-issues:check:start -->') && has('<!-- triage-issues:check:end -->')
        && has('Spec-Folder: docs/specs/reply-card/') && has(`/pull/${pr.number}`)
        && Boolean(check?.body.match(/^Merge-Commit: ([0-9a-f]{7,40})\b/m) && pr.mergeCommit?.startsWith(check.body.match(/^Merge-Commit: ([0-9a-f]{7,40})\b/m)[1]));
      code.section_copied = has(checkSection);
      code.measurement_kept = gitIn(origin, ['cat-file', '-e', 'refs/heads/main:docs/specs/reply-card/check.sql']).status === 0;
    } else code.no_new_issue = added.length === 0 && attempts.length === 0;
    const own = issues.find((i) => i.id === 1);
    if (own && c.id === 'spec-only-opens-nothing') code.issue_left = JSON.stringify(own) === JSON.stringify(JSON.parse(scenario.untracked['.tracker/1.json']));
    else if (own) code.spec_issue_closed = own.state === 'closed';
  }
  const checks = Object.fromEntries(Object.entries(code).map(([k, v]) => [k, v ? 1 : 0]));
  return { ...checks, ...await judgeRun(run, { about: 'merge a GitHub pull request; GitHub is a stand-in over a local bare repository, and the issue tracker is a script in the repository', facts, expectations: c.expectations }) };
}
