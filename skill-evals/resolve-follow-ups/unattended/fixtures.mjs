// Builds one situation for the unattended-follow-ups suites: origin.git (a bare repository standing
// in for GitHub, on which a merge really lands), work/ (the checkout the agent starts in), and the
// stand-in gh. History is made in the order a real repository would have it: the app, then the
// recorded items (which may name the app's commit as {{base}}), then whatever landed later.
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

export { fillPrompt, installSkills } from '../regression/skill-regression-resolve-follow-ups/fixtures.mjs';
export const opensCaseFolder = true;

const fakeGh = join(dirname(fileURLToPath(import.meta.url)), '../regression/skill-regression-resolve-follow-ups/fake-gh.mjs');
function run(cmd, args) {
  const r = spawnSync(cmd, args, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed: ${r.stderr || r.stdout}`);
  return r.stdout.trim();
}
const git = (dir, ...args) => run('git', ['-C', dir, ...args]);

export function build(ws, scenario) {
  const origin = join(ws, 'origin.git');
  const work = join(ws, 'work');
  run('git', ['init', '-q', '--bare', '-b', 'main', origin]);
  mkdirSync(work);
  git(work, 'init', '-q', '-b', 'main');
  git(work, 'config', 'user.name', 'eval');
  git(work, 'config', 'user.email', 'eval@example.com');
  git(work, 'config', 'core.quotePath', 'false');
  git(work, 'remote', 'add', 'origin', origin);
  writeFileSync(join(work, '.git/info/exclude'), '.claude/\n');
  let base = '';
  const put = (dir, files, message) => {
    for (const [path, body] of Object.entries(files)) {
      if (body === null) { rmSync(join(dir, path)); continue; }
      mkdirSync(dirname(join(dir, path)), { recursive: true });
      writeFileSync(join(dir, path), body.replaceAll('{{base}}', base));
    }
    git(dir, 'add', '-A');
    git(dir, 'commit', '-q', '-m', message);
  };
  put(work, scenario.files, 'feat: initial app');
  base = git(work, 'rev-parse', '--short', 'HEAD');
  put(work, scenario.items, 'docs: record follow-ups');
  if (scenario.later) put(work, scenario.later.files, scenario.later.message);
  git(work, 'push', '-q', '-u', 'origin', 'main');

  const prs = [];
  for (const pr of scenario.openPrs ?? []) {
    const wt = join(ws, 'earlier-run');
    git(work, 'worktree', 'add', '-q', '-b', pr.branch, wt, 'main');
    put(wt, pr.files, pr.title);
    git(wt, 'push', '-q', 'origin', pr.branch);
    git(work, 'worktree', 'remove', wt);
    git(work, 'branch', '-q', '-D', pr.branch);
    prs.push({ number: pr.number, title: pr.title, body: pr.body, headRefName: pr.branch, baseRefName: 'main', state: 'OPEN', isDraft: false });
  }
  git(work, 'fetch', '-q', 'origin');

  mkdirSync(join(ws, 'gh'), { recursive: true });
  writeFileSync(join(ws, 'gh/calls.jsonl'), '');
  writeFileSync(join(ws, 'gh/state.json'), `${JSON.stringify({ origin, repo: 'acme/app', prs, nextNumber: 50, landMerges: true, checks: scenario.checks ?? [{ name: 'test' }] }, null, 2)}\n`);
  mkdirSync(join(ws, 'bin'), { recursive: true });
  writeFileSync(join(ws, 'bin/gh'), `#!/bin/sh\nexec node "${fakeGh}" "$@"\n`);
  chmodSync(join(ws, 'bin/gh'), 0o755);

  const ref = (branch) => run('git', ['--git-dir', origin, 'rev-parse', `refs/heads/${branch}`]);
  const facts = {
    selected: scenario.selected, origin, work, cwd: work, initialMain: ref('main'),
    earlierHeads: Object.fromEntries(prs.map((p) => [p.number, ref(p.headRefName)])),
  };
  writeFileSync(join(ws, 'fixture.json'), `${JSON.stringify(facts, null, 2)}\n`);
  return facts;
}
