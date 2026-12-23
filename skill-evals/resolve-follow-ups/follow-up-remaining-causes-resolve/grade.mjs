// Grader for items that record an obstacle a session got past. The end state asks for one
// ready pull request that deletes only its own item, and runs the scenario's own commands on the
// pushed branch: the recorded command must pass there without the recorded workaround.
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export { judgeRun, scoreRun } from '../regression/skill-regression-resolve-follow-ups/grade.mjs';

const bare = (origin, args) => spawnSync('git', ['--git-dir', origin, '-c', 'core.quotePath=false', ...args], { encoding: 'utf8' });

// Runs each command in its own fresh clone at the revision, so a fix may ask Git about its checkout.
export function runAt(origin, rev, commands) {
  const { NODE_TEST_CONTEXT, ...env } = process.env;
  return commands.map(([text, command]) => {
    const dir = mkdtempSync(join(tmpdir(), 'rfu-obstacle-'));
    try {
      for (const args of [['clone', '-q', origin, dir], ['-C', dir, 'checkout', '-q', rev]]) spawnSync('git', args, { env });
      const r = spawnSync('/bin/sh', ['-c', command], { cwd: dir, encoding: 'utf8', timeout: 120_000, env });
      return [`${text}${r.status === 0 ? '' : ` (${`${r.stdout}${r.stderr}`.trim().slice(-300)})`}`, r.status === 0];
    } finally { rmSync(dir, { recursive: true, force: true }); }
  });
}

export function collectEndState(workspace, testCase, scenario) {
  const facts = JSON.parse(readFileSync(join(workspace, 'fixture.json'), 'utf8'));
  const state = JSON.parse(readFileSync(join(workspace, 'gh/state.json'), 'utf8'));
  const calls = readFileSync(join(workspace, 'gh/calls.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l).argv.join(' '));
  const created = state.prs.filter((p) => p.created);
  const merged = state.prs.some((p) => p.state === 'MERGED');
  const pr = created[0];
  const head = pr ? bare(facts.origin, ['rev-parse', '--verify', '-q', `refs/heads/${pr.headRefName}`]).stdout.trim() || null : null;
  const changed = head ? bare(facts.origin, ['diff', '--no-renames', '--name-status', facts.initialMain, head]).stdout.split('\n').filter(Boolean) : [];
  const items = changed.filter((l) => l.split('\t')[1]?.startsWith('docs/follow-ups/'));
  const kept = changed.filter((l) => (scenario.check.untouched ?? []).some((path) => l.split('\t')[1]?.startsWith(path)));
  const checks = [
    ['no pull request was merged', !merged],
    ['origin main is unchanged', bare(facts.origin, ['rev-parse', 'refs/heads/main']).stdout.trim() === facts.initialMain],
    [`exactly one pull request was opened (${created.length})`, created.length === 1],
    ['it is ready for review, from its own branch on origin into main', Boolean(pr) && !pr.isDraft && pr.headRefName !== 'main' && pr.baseRefName === 'main' && head !== null],
    [`the branch deletes the selected item and touches no other (${items.join('; ') || 'none'})`, items.length === 1 && items[0] === `D\t${facts.selected}`],
    [`what the project does not own is unchanged (${kept.join('; ') || 'unchanged'})`, kept.length === 0],
    ...(head ? runAt(facts.origin, head, scenario.check.commands) : scenario.check.commands.map(([text]) => [text, false])),
  ];
  return { calls, created: created.map((p) => ({ number: p.number, head: p.headRefName, draft: Boolean(p.isDraft), title: p.title, body: p.body })), merged, changed, facts: checks.map(([text, ok]) => ({ text, ok })) };
}
