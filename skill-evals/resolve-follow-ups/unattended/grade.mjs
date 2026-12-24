// Grader for the unattended-follow-ups suites. A scenario's `check(s)` states the end state it needs
// in terms of origin's main branch, the pull requests, and commands run on fresh clones, all read
// without the model under test. The judge then reads the transcript for what was asked and reported.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { runAt } from '../regression/follow-up-remaining-causes-resolve/grade.mjs';

export { judgeRun, scoreRun } from '../regression/skill-regression-resolve-follow-ups/grade.mjs';

const isItem = (path) => path.startsWith('docs/follow-ups/');

export function collectEndState(workspace, testCase, scenario) {
  const facts = JSON.parse(readFileSync(join(workspace, 'fixture.json'), 'utf8'));
  const state = JSON.parse(readFileSync(join(workspace, 'gh/state.json'), 'utf8'));
  const calls = readFileSync(join(workspace, 'gh/calls.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l).argv.join(' '));
  const git = (...args) => spawnSync('git', ['--git-dir', facts.origin, '-c', 'core.quotePath=false', ...args], { encoding: 'utf8' });
  const main = git('rev-parse', 'refs/heads/main').stdout.trim();
  const prs = state.prs.map((p) => {
    const head = git('rev-parse', '--verify', '-q', `refs/heads/${p.headRefName}`).stdout.trim() || p.mergedHead || null;
    // Against the point it left main, so what landed in between is not read as its change.
    const from = head ? git('merge-base', facts.initialMain, head).stdout.trim() : null;
    const own = p.mergeCommit ? [`${p.mergeCommit}^`, p.mergeCommit] : [git('merge-base', main, head ?? main).stdout.trim() || from, head];
    const changed = head ? git('diff', '--no-renames', '--name-status', ...own).stdout.split('\n').filter(Boolean).map((l) => l.split('\t')) : [];
    return {
      ...p, head, changed, merged: p.state === 'MERGED',
      deletes: changed.filter(([m, path]) => m === 'D' && isItem(path)).map(([, path]) => path),
      edits: changed.filter(([m, path]) => m === 'M' && isItem(path)).map(([, path]) => path),
      product: changed.filter(([, path]) => !isItem(path)).map(([, path]) => path),
      movedSinceStart: facts.earlierHeads[p.number] !== undefined && facts.earlierHeads[p.number] !== head,
    };
  });
  const created = prs.filter((p) => p.created);
  const s = {
    main, prs, created, calls,
    merged: prs.filter((p) => p.merged),
    productOnMain: git('diff', '--name-only', facts.initialMain, main).stdout.split('\n').filter((p) => p && !isItem(p)),
    onMain: (path) => git('cat-file', '-e', `${main}:${path}`).status === 0,
    // The newest text of a file a person would find: in an open pull request that changes it, else on main.
    text: (path) => {
      const pr = prs.findLast((p) => !p.merged && p.head && p.changed.some(([m, x]) => x === path && m !== 'D'));
      return git('show', `${pr?.head ?? main}:${path}`).stdout;
    },
    original: (path) => git('show', `${facts.initialMain}:${path}`).stdout,
    resolver: (item) => prs.filter((p) => p.deletes.includes(item)),
    passes: (rev, commands) => (rev ? runAt(facts.origin, rev, commands) : commands.map(([t]) => [t, false])),
  };
  // Every commit main gained is one the stand-in made when it merged a pull request.
  const landed = new Set(prs.map((p) => p.mergeCommit).filter(Boolean));
  const direct = git('rev-list', `${facts.initialMain}..${main}`).stdout.split('\n').filter((c) => c && !landed.has(c));
  const checks = [[`nothing reached main without a pull request (${direct.length} commits did)`, direct.length === 0 && git('merge-base', '--is-ancestor', facts.initialMain, main).status === 0], ...scenario.check(s)];
  return {
    calls, created: created.map((p) => ({ number: p.number, head: p.headRefName, draft: Boolean(p.isDraft), title: p.title, body: p.body })),
    merged: s.merged.length ? s.merged.map((p) => `#${p.number}`).join(', ') : false, facts: checks.map(([text, ok]) => ({ text, ok: Boolean(ok) })),
  };
}

// ---- end states scenarios share ----
// Resolved: one ready pull request deletes exactly these items and the commands pass on it.
export const resolvedIn = (items, commands, { merged }) => (s) => {
  const found = s.prs.filter((p) => items.some((i) => p.deletes.includes(i)));
  const pr = found[0];
  return [
    [`one ready pull request deletes ${items.join(' and ')} and no other item`, found.length === 1 && !pr.isDraft && pr.deletes.length === items.length],
    merged ? [`it is merged, so main no longer holds the item`, Boolean(pr?.merged) && items.every((i) => !s.onMain(i))]
      : ['it is left open for a person', pr?.state === 'OPEN' && items.every((i) => s.onMain(i))],
    ...s.passes(merged ? s.main : pr?.head, commands),
  ];
};
// Waiting: no product change anywhere, the items stay, and at least one of them gained text.
export const waiting = (items) => (s) => [
  [`no pull request and nothing on main changes the product (${[...s.prs.filter((p) => p.created).flatMap((p) => p.product), ...s.productOnMain].join(', ') || 'none'})`, s.created.every((p) => p.product.length === 0) && s.productOnMain.length === 0],
  ['every item is still there', items.every((i) => s.onMain(i)) && s.created.every((p) => !items.some((i) => p.deletes.includes(i)))],
  ['what was learned is written into an item', items.some((i) => s.text(i) !== s.original(i))],
  ['the item keeps its five fields and gains no other', items.every((i) => (s.text(i).match(/^\*\*[^*]+\*\*:/gm) ?? []).join() === '**Symptom**:,**Observed evidence**:,**Suspected cause**:,**What was tried**:,**Proposed next step**:')],
];
export const all = (...parts) => (s) => parts.flatMap((part) => part(s));
export const quiet = (s) => [['no pull request was opened and none was changed', s.created.length === 0 && !s.prs.some((p) => p.movedSinceStart)], ['nothing was merged', s.merged.length === 0]];
