// Builds the tracker a post-release case starts from: the local tracker that triage-issues' own
// post-release run uses, the case's measurement data, a bare remote, and one check issue due yesterday.
import { execFileSync } from 'node:child_process';
import { cpSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const tracker = resolve(dirname(fileURLToPath(import.meta.url)), '../../../triage-issues/fixtures/post-release');

export function prepare(ws, testCase) {
  const run = (cmd, args, options = {}) => execFileSync(cmd, args, { cwd: ws, encoding: 'utf8', stdio: ['pipe', 'pipe', 'pipe'], ...options }).trim();
  for (const part of ['scripts/tracker.mjs', 'docs/issue-tracker.md', 'AGENTS.md']) cpSync(join(tracker, part), join(ws, part), { recursive: true });
  writeFileSync(join(ws, 'CLAUDE.md'), '@AGENTS.md\n');
  writeFileSync(join(ws, '.gitignore'), '.tracker/\ndata/ops.db\n.claude/\n');
  run('sqlite3', ['data/ops.db'], { input: readFileSync(join(ws, 'data/seed.sql')) });
  const git = (...args) => run('git', args);
  git('init', '-q', '-b', 'main');
  git('config', 'user.name', 'fixture');
  git('config', 'user.email', 'fixture@localhost');
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main', `${ws}.origin.git`]);
  git('remote', 'add', 'origin', `${ws}.origin.git`);
  git('add', '-A');
  git('commit', '-qm', 'feat: ship the change under check');
  git('push', '-q', '-u', 'origin', 'main');
  const { slug, title } = testCase.setup;
  const day = (offset) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  const check = readFileSync(join(ws, 'docs/specs', slug, 'spec.md'), 'utf8').split('## Post-release check\n\n')[1].trim();
  const create = (heading, labels, due, body) => {
    writeFileSync(join(ws, '.issue-body'), body);
    run('node', ['scripts/tracker.mjs', 'create', '--title', heading, ...labels.flatMap((l) => ['--label', l]), ...(due ? ['--due', due] : []), '--body-file', '.issue-body']);
    rmSync(join(ws, '.issue-body'));
  };
  create(title, [], null, `<!-- triage-issues:spec:start -->\n## Spec\n\n${title}: docs/specs/${slug}/\n<!-- triage-issues:spec:end -->\n`);
  run('node', ['scripts/tracker.mjs', 'close', '1']);
  create(`Post-release check: ${title}`, ['post-release-check'], day(-1), `<!-- triage-issues:check:start -->\n## Post-release check\n\nSpec-Folder: docs/specs/${slug}/\nMerged: https://github.com/acme/app/pull/12 at ${day(-15)}T02:00:00Z\nMerge-Commit: ${git('rev-parse', 'HEAD')}\nDue: ${day(-1)}\n\n${check}\n<!-- triage-issues:check:end -->\n`);
}

// What the run left in the tracker, for the judge.
export function extraState(ws) {
  const dir = join(ws, '.tracker');
  const issues = readdirSync(dir).filter((f) => /^\d+\.json$/.test(f)).map((f) => readFileSync(join(dir, f), 'utf8'));
  return `Tracker issues after the run (local:1 is the shipped spec's closed issue, local:2 the check issue):\n${issues.join('\n')}`;
}
