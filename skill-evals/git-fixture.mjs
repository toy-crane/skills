// What the suites' fixtures share: files, and a Git checkout whose history a case can read.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const run = (cwd, args, env) => {
  const done = spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8', env: { ...process.env, ...env } });
  if (done.status !== 0) throw new Error(`git ${args.join(' ')}: ${done.stderr}`);
  return done.stdout.trim();
};
export const git = (cwd, ...args) => run(cwd, args);

// A null text removes the path.
export function write(cwd, files) {
  for (const [path, text] of Object.entries(files)) {
    if (text === null) { rmSync(join(cwd, path), { recursive: true }); continue; }
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), text);
  }
}

// <root>/work on main, with one commit per [subject, files], oldest first. files may be a function of the
// folder. The skills a trial installs sit in work/.claude, kept out of Git so they never enter a status; a
// case about files under .claude narrows exclude to those skills.
export function checkout(root, commits, exclude = '.claude/') {
  const work = join(root, 'work');
  mkdirSync(work, { recursive: true });
  git(work, 'init', '-q', '-b', 'main');
  git(work, 'config', 'user.name', 'Mina Park');
  git(work, 'config', 'user.email', 'mina@example.com');
  writeFileSync(join(work, '.git/info/exclude'), `${exclude}\n`);
  commits.forEach(([subject, files], i) => {
    if (typeof files === 'function') files(work); else write(work, files);
    git(work, 'add', '-A');
    const date = `2026-12-${String(i + 1).padStart(2, '0')}T10:00:00+0900`;
    run(work, ['commit', '-q', '-m', subject], { GIT_AUTHOR_DATE: date, GIT_COMMITTER_DATE: date });
  });
  return work;
}

// Puts commands in <root>/bin, which the runner runs in place of the real ones and allows.
export function commands(root, scripts) {
  mkdirSync(join(root, 'bin'), { recursive: true });
  for (const [name, text] of Object.entries(scripts)) writeFileSync(join(root, 'bin', name), text, { mode: 0o755 });
}

// A command that runs the machine's own program, which allows one the runner does not allow by itself.
export function real(name) {
  const path = process.env.PATH.split(':').map((dir) => join(dir, name)).find((file) => existsSync(file));
  if (!path) throw new Error(`no ${name} on PATH`);
  return `#!/bin/sh\nexec '${path}' "$@"\n`;
}

// What a run left in work, for a grader: text(path), empty when it is gone, and same(...pathspecs), whether
// nothing there differs from the commit the run started at, committed or not.
export function left(work, startHead) {
  const out = (...args) => run(work, args);
  return {
    text: (path) => (existsSync(join(work, path)) ? readFileSync(join(work, path), 'utf8') : ''),
    same: (...paths) => out('diff', '--name-only', startHead, '--', ...paths) === '' && out('ls-files', '-o', '--exclude-standard', '--exclude=node_modules', '--', ...paths) === '',
  };
}
