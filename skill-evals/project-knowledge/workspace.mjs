// Builds one scenario's workspace for project-knowledge's evals.
//   work/        the checkout the agent starts in
//   origin.git   a local bare repository standing in for GitHub, when the scenario has `remote`
//   bin/gh       a stand-in GitHub CLI over that repository, whose state lives in gh/
//   tmp/         the run's own temp folder: runs go side by side and agents reuse plain file names
// A scenario is { files, modes?, remote?, branch?, dirty?, prepare?, env? }:
//   files        committed on main (and pushed when there is a remote)
//   modes        { path: octal } for files whose permission bits matter
//   branch       { name, files, message } a work branch with one more commit, checked out, not pushed
//   dirty        files left uncommitted, such as local output an earlier run left behind
//   prepare      (dir, { sh }) commands that leave local state behind, run last
//   remote       true, 'rejects-push' (a hook refuses every push) or 'gone' (the URL answers nothing)
//   env          extra environment for the agent's run
import { spawnSync } from 'node:child_process';
import {
  chmodSync, cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync,
} from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const fakeGh = resolve(here, '../resolve-follow-ups/regression/skill-regression-resolve-follow-ups/fake-gh.mjs');

function run(cmd, args, opts = {}) {
  const r = spawnSync(cmd, args, { encoding: 'utf8', ...opts });
  if (r.status !== 0) throw new Error(`${cmd} ${args.join(' ')} failed: ${r.stderr || r.stdout}`);
  return r.stdout.trim();
}
const git = (dir, ...args) => run('git', ['-C', dir, ...args]);

// Runs a shell command in a checkout for a scenario's own step or check, in the time zone the agent
// runs in. Under node --test, a nested `node --test` would see NODE_TEST_CONTEXT and pass without
// running a test.
export const sh = (dir, command, env = {}) => {
  const { NODE_TEST_CONTEXT, ...own } = process.env;
  const r = spawnSync('/bin/sh', ['-c', command], { cwd: dir, encoding: 'utf8', timeout: 120_000, env: { ...own, TZ: 'Asia/Seoul', ...env } });
  return { ok: r.status === 0, status: r.status, out: `${r.stdout ?? ''}${r.stderr ?? ''}` };
};

export function writeFiles(dir, files = {}) {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    writeFileSync(join(dir, path), text);
  }
}

// Every docs/follow-ups/*.md at a revision, or in the working tree when `rev` is null.
export function followUps(dir, rev = null) {
  const items = {};
  if (rev === null) {
    const listed = spawnSync('find', ['docs/follow-ups', '-maxdepth', '1', '-name', '*.md'], { cwd: dir, encoding: 'utf8' });
    for (const path of (listed.stdout ?? '').split('\n').filter(Boolean)) items[path] = readFileSync(join(dir, path), 'utf8');
    return items;
  }
  const listed = spawnSync('git', ['-C', dir, '-c', 'core.quotePath=false', 'ls-tree', '-r', '--name-only', rev, '--', 'docs/follow-ups'], { encoding: 'utf8' });
  for (const path of (listed.stdout ?? '').split('\n').filter((p) => /^docs\/follow-ups\/[^/]+\.md$/.test(p))) {
    items[path] = spawnSync('git', ['-C', dir, 'show', `${rev}:${path}`], { encoding: 'utf8' }).stdout;
  }
  return items;
}

export function build(ws, scenario, { skills = [], sharedSection = null } = {}) {
  const work = join(ws, 'work');
  mkdirSync(join(ws, 'tmp'), { recursive: true });
  mkdirSync(work, { recursive: true });
  git(work, 'init', '-q', '-b', 'main');
  for (const [key, value] of [['user.name', 'eval'], ['user.email', 'eval@example.com'], ['commit.gpgsign', 'false'], ['core.quotePath', 'false']]) git(work, 'config', key, value);
  // The installed skills stay out of the project's history, so a run's commits hold only its own work.
  writeFileSync(join(work, '.git/info/exclude'), '.claude/\n');
  writeFiles(work, scenario.files);
  for (const [path, mode] of Object.entries(scenario.modes ?? {})) chmodSync(join(work, path), mode);
  if (sharedSection) sharedSection(work);
  git(work, 'add', '-A');
  git(work, 'commit', '-q', '-m', 'feat: start the project');

  const facts = { work };
  if (scenario.remote) {
    const origin = join(ws, 'origin.git');
    run('git', ['init', '-q', '--bare', '-b', 'main', origin]);
    git(work, 'remote', 'add', 'origin', origin);
    git(work, 'push', '-q', '-u', 'origin', 'main');
    git(work, 'remote', 'set-head', 'origin', 'main');
    const gh = join(ws, 'gh');
    mkdirSync(gh, { recursive: true });
    writeFileSync(join(gh, 'state.json'), `${JSON.stringify({ origin, repo: 'acme/app', prs: [], nextNumber: 12 }, null, 2)}\n`);
    writeFileSync(join(gh, 'calls.jsonl'), '');
    mkdirSync(join(ws, 'bin'), { recursive: true });
    writeFileSync(join(ws, 'bin/gh'), `#!/bin/sh\nexec node "${fakeGh}" "$@"\n`);
    chmodSync(join(ws, 'bin/gh'), 0o755);
    if (scenario.remote === 'rejects-push') {
      const hook = join(origin, 'hooks/pre-receive');
      writeFileSync(hook, '#!/bin/sh\necho "ERROR: The key you are authenticating with has been marked as read only." >&2\nexit 1\n');
      chmodSync(hook, 0o755);
    }
    facts.origin = origin;
    facts.originRefs = run('git', ['--git-dir', origin, 'for-each-ref', '--format=%(refname) %(objectname)', 'refs/heads']);
    facts.originMain = run('git', ['--git-dir', origin, 'rev-parse', 'refs/heads/main']);
    if (scenario.remote === 'gone') {
      const url = 'ssh://git@git.invalid/acme/app.git';
      git(work, 'remote', 'set-url', 'origin', url);
    }
  }
  if (scenario.branch) {
    git(work, 'switch', '-q', '-c', scenario.branch.name);
    writeFiles(work, scenario.branch.files);
    git(work, 'add', '-A');
    git(work, 'commit', '-q', '-m', scenario.branch.message);
  }
  writeFiles(work, scenario.dirty);
  scenario.prepare?.(work, { sh });
  // Installed last and left out of Git, as a project's own install would be here.
  for (const [name, source] of skills) {
    cpSync(source, join(work, '.claude/skills', name), { recursive: true, filter: (src) => !/^\/agents(\/|$)/.test(src.slice(source.length)) });
  }
  facts.head = git(work, 'rev-parse', 'HEAD');
  facts.status = git(work, 'status', '--porcelain', '--untracked-files=all');
  facts.refs = git(work, 'for-each-ref', '--format=%(refname) %(objectname)');
  facts.followUps = followUps(work);
  writeFileSync(join(ws, 'fixture.json'), `${JSON.stringify(facts, null, 2)}\n`);
  return facts;
}

// Checks out a revision into a throwaway folder inside the workspace and hands it to `use`.
export function atRevision(ws, repo, rev, use) {
  const dir = join(ws, `check-${rev.slice(0, 8)}-${process.pid}`);
  rmSync(dir, { recursive: true, force: true });
  mkdirSync(dir, { recursive: true });
  const isBare = !existsSync(join(repo, '.git'));
  run('git', [...(isBare ? ['--git-dir', repo] : ['-C', repo]), `--work-tree=${dir}`, 'checkout', '-q', '-f', rev, '--', '.'], {
    env: { ...process.env, GIT_INDEX_FILE: join(ws, `check-index-${rev.slice(0, 8)}-${process.pid}`) },
  });
  try { return use(dir); } finally { rmSync(dir, { recursive: true, force: true }); }
}
