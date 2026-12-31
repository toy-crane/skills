// Builds the project each audit case starts from: an eval root whose cell history comes from the
// committed trial records in source/, as fixtures.json selects them.
import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const run = (command, ...args) => {
  const r = spawnSync(command, args, { encoding: 'utf8' });
  if (r.status !== 0) throw new Error(`${command} ${args.join(' ')}: ${r.stderr}`);
  return r.stdout.trim();
};

export function build(root, id) {
  const work = join(root, 'work');
  run('python3', '-I', join(here, 'build_fixtures.py'), id, work);
  run('git', 'init', '-q', '-b', 'main', work);
  // The skill sits in work/.claude, kept out of Git so it never enters a status or a diff.
  writeFileSync(join(work, '.git/info/exclude'), '.claude/\n');
  run('git', '-C', work, 'add', '-A');
  run('git', '-C', work, '-c', 'user.name=eval', '-c', 'user.email=eval@example.com', 'commit', '-q', '-m', 'chore: add the regression suite');
  // The skill counts with a Python script, and the runner allows the commands it finds here.
  const python = run('python3', '-c', 'import sys; print(sys.executable)');
  mkdirSync(join(root, 'bin'));
  writeFileSync(join(root, 'bin/python3'), `#!/bin/sh\nexec '${python}' "$@"\n`, { mode: 0o755 });
  return work;
}
