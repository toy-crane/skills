// What the checks that drive a runner share: a clone of this repository, so no committed cell history is
// touched, and a fake `claude` that records how it was called and answers without a model.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const here = path.dirname(fileURLToPath(import.meta.url));
export const repo = path.dirname(here);
export const git = (cwd, ...args) => {
  const r = spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
};

// It reads what a check told it from told.json beside itself, not from its environment, because
// review-sessions hands a trial no variable of the shell.
const FAKE = `#!${process.execPath}
const fs = require('node:fs');
const told = JSON.parse(fs.readFileSync(__dirname + '/told.json', 'utf8'));
const args = process.argv.slice(2);
const judge = args.includes('--json-schema') || args.includes('--safe-mode');
const after = (flag) => { if (!args.includes(flag)) return []; const rest = args.slice(args.indexOf(flag) + 1); const end = rest.findIndex((a) => a.startsWith('--')); return end < 0 ? rest : rest.slice(0, end); };
const names = Object.keys(process.env).filter((n) => process.env[n] && /^(CLAUDE|ANTHROPIC)|^(GH|GITHUB)_TOKEN$/.test(n));
fs.appendFileSync(told.log, JSON.stringify({ judge, args: args.filter((a) => a.startsWith('--') || a === 'project' || a === 'user,project'), names, home: process.env.HOME, config: process.env.CLAUDE_CONFIG_DIR ?? null, storage: process.env.CLAUDE_SECURESTORAGE_CONFIG_DIR ?? null, temp: process.env.TMPDIR, cwd: process.cwd(), files: fs.readdirSync('.'), addDirs: after('--add-dir'), allowed: after('--allowedTools'), settings: after('--settings')[0] ?? null, says: after('--append-system-prompt')[0] ?? '' }) + '\\n');
const emit = (e) => process.stdout.write(JSON.stringify(e) + '\\n');
if (!judge && told.killAt) {
  told.killAt -= 1;
  fs.writeFileSync(__dirname + '/told.json', JSON.stringify(told));
  // Stops the runner outright, as a crash or a closed terminal would, before this trial answers.
  if (told.killAt === 0) { process.kill(process.ppid, 'SIGKILL'); process.exit(1); }
}
if (!judge && told.shell) told.ran = require('node:child_process').spawnSync('/bin/sh', ['-c', told.shell], { encoding: 'utf8' }).stdout;
if (!judge && told.limit) {
  emit({ type: 'system', subtype: 'init', model: args[args.indexOf('--model') + 1], apiKeySource: 'none', session_id: 's', mcp_servers: [] });
  emit({ type: 'result', subtype: 'success', is_error: true, api_error_status: 429, result: "You've hit your limit", num_turns: 1, total_cost_usd: 0, usage: {}, permission_denials: [], session_id: 's' });
  process.exit(0);
}
const valueOf = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : null);
if (!judge) {
  // It reports the output style and the servers it was told to use, as Claude Code does.
  const servers = valueOf('--mcp-config') ? Object.keys(JSON.parse(fs.readFileSync(valueOf('--mcp-config'), 'utf8')).mcpServers) : [];
  emit({ type: 'system', subtype: 'init', model: valueOf('--model'), apiKeySource: told.keySource ?? 'none', session_id: 's', output_style: JSON.parse(valueOf('--settings') ?? '{}').outputStyle ?? 'default', mcp_servers: servers.map((name) => ({ name, status: 'connected' })) });
  emit({ type: 'assistant', message: { content: [{ type: 'text', text: 'done' }] }, session_id: 's' });
  if (told.skill) emit({ type: 'assistant', message: { content: [{ type: 'tool_use', name: 'Skill', input: { skill: told.skill } }] }, session_id: 's' });
}
// Any answer the schema allows.
const fill = (schema) => {
  if (schema.type === 'object') return Object.fromEntries(Object.entries(schema.properties ?? {}).map(([key, value]) => [key, fill(value)]));
  if (schema.type === 'array') return Array.from({ length: schema.minItems ?? 0 }, (_, index) => { const item = fill(schema.items); if ('index' in item) item.index = index; return item; });
  return { boolean: true, integer: 0, number: 0 }[schema.type] ?? 'fake';
};
const answer = judge ? fill(JSON.parse(valueOf('--json-schema'))) : undefined;
// A turn cut at --max-turns ends this way, which is how a routing trial stops at its first call.
emit({ type: 'result', subtype: !judge && args.includes('--max-turns') ? 'error_max_turns' : 'success', is_error: args.includes('--max-turns') || Boolean(judge && told.judgeFails), result: told.ran ?? 'done', structured_output: answer, num_turns: 1, total_cost_usd: judge ? told.judgeUsd ?? 0 : told.agentUsd ?? 0, usage: {}, modelUsage: { fake: {} }, permission_denials: [], session_id: 's' });
`;

// { dir, clone, tell }: a temporary folder that goes away with the process, the clone in it, and what
// sets the fake's behavior for the next run: { log, limit, killAt, shell, keySource, agentUsd, judgeUsd, judgeFails, skill }.
export function sandbox(prefix) {
  const dir = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), prefix)));
  process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
  const clone = path.join(dir, 'repo');
  git(repo, 'clone', '-q', '--shared', repo, clone);
  // What is not committed yet is tested too.
  for (const f of `${git(repo, 'diff', '--name-only', '-z', 'HEAD')}${git(repo, 'ls-files', '-o', '--exclude-standard', '-z')}`.split('\0').filter(Boolean)) {
    fs.rmSync(path.join(clone, f), { force: true });
    if (fs.existsSync(path.join(repo, f))) fs.cpSync(path.join(repo, f), path.join(clone, f), { recursive: true, verbatimSymlinks: true });
  }
  fs.mkdirSync(path.join(dir, 'bin'));
  fs.writeFileSync(path.join(dir, 'bin/claude'), FAKE, { mode: 0o755 });
  return { dir, clone, tell: (told) => fs.writeFileSync(path.join(dir, 'bin/told.json'), JSON.stringify(told)) };
}

export const readRows = (file) => (fs.existsSync(file) ? fs.readFileSync(file, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);

// A case the suite runs on its recorded model: one with a cell in the upper tier.
export const firstCase = (skill, suite) => {
  const { cells } = JSON.parse(fs.readFileSync(path.join(here, skill, 'regression/cell-history.json'), 'utf8')).suites[suite];
  return Object.keys(cells).find((id) => Object.values(cells[id]).some((c) => c.tier === 'upper'));
};
export const regression = (skill, suite, ...args) => ({ runner: `${skill}/run.mjs`, args: ['--suite', suite, ...(args.includes('--cases') ? [] : ['--cases', firstCase(skill, suite)]), ...args] });
