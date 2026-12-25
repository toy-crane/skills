// How every eval here reaches Claude: the login, and the flags that keep the machine out of a run.
// Runners and graders take these from here and never write them again. When each kept its own copy,
// a fix to one left the others loading the machine's connectors and the repository's CLAUDE.md.
import { spawnSync } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { keyOnlyEnv, keyProblem } from './api-access.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// The key from the environment, else from .env.local here or in the main checkout a worktree belongs to.
export function findKey() {
  if (process.env.ANTHROPIC_API_KEY) return process.env.ANTHROPIC_API_KEY;
  const common = spawnSync('git', ['-C', repoRoot, 'rev-parse', '--path-format=absolute', '--git-common-dir'], { encoding: 'utf8' }).stdout.trim();
  for (const dir of [repoRoot, common && dirname(common)]) {
    const file = dir && join(dir, '.env.local');
    const key = file && existsSync(file) && readFileSync(file, 'utf8').match(/^\s*ANTHROPIC_API_KEY\s*=\s*['"]?([^'"\n]+)/m)?.[1].trim();
    if (key) return key;
  }
  return null;
}

// Accounts a run must never act on, whatever fake stands in for them.
const accounts = ['GH_TOKEN', 'GITHUB_TOKEN', 'GH_ENTERPRISE_TOKEN', 'LINEAR_API_KEY', 'SLACK_BOT_TOKEN', 'SLACK_TOKEN'];

// The environment for every claude process of a run. With api, only the key can serve it. With
// subscription, the login of the machine serves it: the launching session's own variables are
// dropped, because a cloud session's name a settings folder that holds no login. The empty
// CLAUDE_SECURESTORAGE_CONFIG_DIR keeps that login found when a runner gives a trial a settings folder of
// its own: Claude Code otherwise names the login's keychain entry after the folder.
export function modelEnv(access) {
  const own = Object.fromEntries(Object.entries(process.env).filter(([name]) => !accounts.includes(name)));
  if (access === 'subscription') return { ...Object.fromEntries(Object.entries(own).filter(([name]) => !/^(CLAUDE|ANTHROPIC)/.test(name))), CLAUDE_SECURESTORAGE_CONFIG_DIR: '' };
  const key = findKey();
  if (!key) { console.error('API access needs ANTHROPIC_API_KEY in the environment or .env.local.'); process.exit(3); }
  return keyOnlyEnv({ ...own, ANTHROPIC_API_KEY: key });
}

// Asks the API for the key, right before the first trial: a --dry-run or a finished variant needs no network.
export async function requireKey(env) {
  const problem = env.ANTHROPIC_API_KEY ? await keyProblem(env) : null;
  if (problem) { console.error(`${problem}; nothing was run.`); process.exit(3); }
}

// The agent under test loads its workspace's skills and nothing of the machine's: no personal
// instructions, and no connectors beyond the ones the runner passes with --mcp-config.
export const agentFlags = ['--setting-sources', 'project', '--strict-mcp-config', '--output-format', 'stream-json', '--verbose'];

// A judge reads only its prompt. Without these flags the machine's instructions reach it, and so do its
// connectors, whose tool definitions once added 770,000 tokens to a single retry.
export const judgeFlags = ['--safe-mode', '--strict-mcp-config', '--no-session-persistence'];

// An empty folder to run judges in, so no project's instructions are near.
let folder;
export function judgeFolder() {
  if (!folder) {
    folder = mkdtempSync(join(tmpdir(), 'eval-judge-'));
    process.on('exit', () => rmSync(folder, { recursive: true, force: true }));
  }
  return folder;
}
