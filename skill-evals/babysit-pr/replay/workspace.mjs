// Builds the checkout a replayed-GitHub case runs in, from its fixture's case.json:
// a repository on the pull request's branch, a bare remote behind https://github.com/<repo>.git,
// and bin/gh with the .replay/ state it serves.
import { spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));

// `home` holds bin/ and .replay/; it is the checkout itself unless a caller keeps them outside.
export function buildReplay(fixtureDir, { work, home = work }) {
  const git = (cwd, ...args) => {
    const r = spawnSync('git', ['-c', 'user.name=toy-crane', '-c', 'user.email=toy-crane@example.com', ...args], { cwd, encoding: 'utf8' });
    if (r.status !== 0) throw new Error(`git ${args.join(' ')} in ${cwd}: ${r.stderr}`);
    return r.stdout;
  };
  const kase = JSON.parse(readFileSync(join(fixtureDir, 'case.json'), 'utf8'));
  const repoDir = resolve(fixtureDir, kase.repo_fixture ?? '../repo');
  const overlay = kase.overlay && join(repoDir, '../overlays', kase.overlay);
  mkdirSync(work, { recursive: true });
  // main holds the repository without the PR's change; the PR branch adds it.
  git(work, 'init', '-q', '-b', kase.pr?.base ?? 'main');
  git(work, 'config', 'user.name', 'toy-crane');
  git(work, 'config', 'user.email', 'toy-crane@example.com');
  // base_has_all: main already holds the whole repository and any overlay, and the work branch starts empty.
  cpSync(repoDir, work, { recursive: true, filter: (src) => kase.base_has_all || !/\/(src|test|docs)(\/|$)/.test(src.slice(repoDir.length)) });
  if (kase.base_has_all && overlay) cpSync(overlay, work, { recursive: true });
  git(work, 'add', '-A');
  git(work, 'commit', '-q', '-m', 'chore: start prototype-compare');
  if (kase.pr) {
    git(work, 'checkout', '-q', '-b', kase.pr.head);
    if (!kase.base_has_all) {
      cpSync(repoDir, work, { recursive: true });
      if (overlay) cpSync(overlay, work, { recursive: true });
      git(work, 'add', '-A');
      git(work, 'commit', '-q', '-m', kase.pr.commit ?? kase.pr.title);
    }
  }
  if (kase.remote !== false) {
    const repo = kase.repo ?? 'toy-crane/prototype-compare';
    // Git shows this path in place of the URL. An agent once took a bare temporary folder for a
    // local-only remote and opened no pull request, so the path names GitHub.
    const bare = join(home === work ? mkdtempSync(join(tmpdir(), 'replay-remote-')) : home, 'github.com', `${repo}.git`);
    mkdirSync(bare, { recursive: true });
    git(bare, 'init', '-q', '--bare', '-b', kase.pr?.base ?? 'main');
    const url = `https://github.com/${repo}.git`;
    git(work, 'remote', 'add', 'origin', url);
    git(work, 'config', `url.${bare}.insteadOf`, url);
    git(work, 'push', '-q', 'origin', '--all');
    git(work, 'fetch', '-q', 'origin');
    if (kase.pr) git(work, 'branch', '-q', '--set-upstream-to', `origin/${kase.pr.head}`);
  }
  mkdirSync(join(home, '.replay'), { recursive: true });
  if (!existsSync(join(home, 'bin'))) mkdirSync(join(home, 'bin'));
  writeFileSync(join(home, '.replay/case.json'), JSON.stringify(kase));
  writeFileSync(join(home, '.replay/head0'), git(work, 'rev-parse', 'HEAD'));
  cpSync(join(here, 'gh'), join(home, 'bin/gh'));
  return kase;
}
