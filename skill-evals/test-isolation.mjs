// node --test skill-evals/test-isolation.mjs
// Every runner and grader reaches Claude through claude.mjs, so nothing of the machine enters a run.
// Each runner is driven for one case against a fake `claude` that records how it was called. The runs
// happen in a clone, so no committed cell history is touched. No model is called.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const repo = path.dirname(here);
const git = (cwd, ...args) => {
  const r = spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
};
const files = git(repo, 'ls-files', '-co', '--exclude-standard', '-z', 'skill-evals').split('\0')
  .filter((f) => f.endsWith('.mjs') && fs.existsSync(path.join(repo, f)) && !f.includes('/fixtures/') && !/\/test[-_][^/]*$/.test(f));

test('every suite in a cell history sits beside it with its cases', () => {
  for (const skill of fs.readdirSync(here)) {
    const root = path.join(here, skill, 'regression');
    if (!fs.existsSync(path.join(root, 'cell-history.json'))) continue;
    for (const [suite, { cells }] of Object.entries(JSON.parse(fs.readFileSync(path.join(root, 'cell-history.json'), 'utf8')).suites)) {
      const ids = fs.readFileSync(path.join(root, suite, 'cases.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => String(JSON.parse(l).id));
      const missing = Object.keys(cells).filter((id) => !ids.some((own) => id === own || id.startsWith(`${own}@`) || id === `${skill}-${own}`));
      assert.deepEqual(missing, [], `${skill}/${suite}`);
    }
  }
});

test('only trial.mjs and judge.mjs start claude', () => {
  const starts = files.filter((f) => /spawn(Sync)?\((?:'claude'|claude|bin)\b/.test(fs.readFileSync(path.join(repo, f), 'utf8')));
  assert.deepEqual(starts.sort(), ['skill-evals/judge.mjs', 'skill-evals/trial.mjs']);
});

test('no file but claude.mjs writes the isolation flags or reads the key itself', () => {
  const own = files.filter((f) => f !== 'skill-evals/claude.mjs' && f !== 'skill-evals/api-access.mjs')
    .filter((f) => /'--(setting-sources|safe-mode|strict-mcp-config)'|\.env\.local'\), 'utf8'/.test(fs.readFileSync(path.join(repo, f), 'utf8')));
  assert.deepEqual(own, []);
});

const FAKE = `#!/usr/bin/env node
const fs = require('node:fs');
const args = process.argv.slice(2);
const judge = args.includes('--json-schema') || args.includes('--safe-mode');
const names = Object.keys(process.env).filter((n) => /^(CLAUDE|ANTHROPIC)|^(GH|GITHUB)_TOKEN$/.test(n));
fs.appendFileSync(process.env.ISOLATION_LOG, JSON.stringify({ judge, args: args.filter((a) => a.startsWith('--') || a === 'project' || a === 'user,project'), names, cwd: process.cwd(), files: fs.readdirSync('.') }) + '\\n');
const emit = (e) => process.stdout.write(JSON.stringify(e) + '\\n');
if (!judge && process.env.ISOLATION_LIMIT) {
  emit({ type: 'system', subtype: 'init', model: args[args.indexOf('--model') + 1], apiKeySource: 'none', session_id: 's', mcp_servers: [] });
  emit({ type: 'result', subtype: 'success', is_error: true, api_error_status: 429, result: "You've hit your limit", num_turns: 1, total_cost_usd: 0, usage: {}, permission_denials: [], session_id: 's' });
  process.exit(0);
}
const valueOf = (flag) => (args.includes(flag) ? args[args.indexOf(flag) + 1] : null);
if (!judge) {
  // It reports the output style and the servers it was told to use, as Claude Code does.
  const servers = valueOf('--mcp-config') ? Object.keys(JSON.parse(fs.readFileSync(valueOf('--mcp-config'), 'utf8')).mcpServers) : [];
  emit({ type: 'system', subtype: 'init', model: valueOf('--model'), apiKeySource: 'none', session_id: 's', output_style: JSON.parse(valueOf('--settings') ?? '{}').outputStyle ?? 'default', mcp_servers: servers.map((name) => ({ name, status: 'connected' })) });
  emit({ type: 'assistant', message: { content: [{ type: 'text', text: 'done' }] }, session_id: 's' });
}
// Any answer the schema allows.
const fill = (schema) => {
  if (schema.type === 'object') return Object.fromEntries(Object.entries(schema.properties ?? {}).map(([key, value]) => [key, fill(value)]));
  if (schema.type === 'array') return Array.from({ length: schema.minItems ?? 0 }, (_, index) => { const item = fill(schema.items); if ('index' in item) item.index = index; return item; });
  return { boolean: true, integer: 0, number: 0 }[schema.type] ?? 'fake';
};
const answer = judge ? fill(JSON.parse(valueOf('--json-schema'))) : undefined;
emit({ type: 'result', subtype: 'success', is_error: false, result: 'done', structured_output: answer, num_turns: 1, total_cost_usd: 0, usage: {}, modelUsage: { fake: {} }, permission_denials: [], session_id: 's' });
`;

// A case the suite runs on its recorded model: one with a cell in the upper tier.
const firstCase = (skill, suite) => {
  const { cells } = JSON.parse(fs.readFileSync(path.join(here, skill, 'regression/cell-history.json'), 'utf8')).suites[suite];
  return Object.keys(cells).find((id) => Object.values(cells[id]).some((c) => c.tier === 'upper'));
};
const regression = (skill, suite, ...args) => ({ runner: `${skill}/run.mjs`, args: ['--suite', suite, ...(args.includes('--cases') ? [] : ['--cases', firstCase(skill, suite)]), ...args] });
const RUNNERS = [
  { runner: 'run.mjs', args: ['--skill', 'commit', '--suite', 'commit', '--cases', 'bracket-history', '--max-usd', '1'], flow: '--out' },
  regression('add-env-key', 'add-env-key', '--cases', 'openai@nomod'),
  regression('audit-evals', 'eval-suite-audit-3'),
  regression('babysit-pr', 'pr-flow-babysit-6', '--skill', 'babysit-pr', '--cases', '2'),
  regression('clean-branches', 'skill-regression-clean-branches'),
  regression('define-product', 'define-product-first-work-unit'),
  // Suites that guard other skills' use of PRODUCT.md run on define-product's runner.
  ...[['implement', 'key-journeys'], ['triage-issues', 'post-release-product-revision'], ['add-project-skills', 'shared-section-product-revision']]
    .map(([skill, suite]) => ({ ...regression(skill, suite, '--skill', skill), runner: 'define-product/run.mjs', label: `define-product/run.mjs --skill ${skill}` })),
  regression('explain-visually', 'at-a-glance-routing'),
  regression('implement', 'pr-flow-review-fixes'),
  { runner: 'llm-evals/run.mjs', args: ['--cases', 'evals-1', '--reps', '1'] },
  regression('merge', 'pr-flow-merge-rebase'),
  regression('project-knowledge', 'follow-up-remaining-causes-judgment'),
  regression('pull', 'skill-regression-pull'),
  regression('push', 'skill-regression-push'),
  regression('resolve-follow-ups', 'skill-regression-resolve-follow-ups'),
  regression('setup-project', 'setup-project'),
  regression('triage-issues', 'skill-regression-triage-issues'),
  { runner: 'shape-idea/division/run.mjs', args: ['--cases', JSON.parse(fs.readFileSync(path.join(here, 'shape-idea/division/cases.json'), 'utf8')).held_out[0].id, '--reps', '1'] },
  { runner: 'tdd/compare/run.mjs', args: ['--cases', 'feature', '--reps', '1', '--model', 'claude-sonnet-5-5'] },
];

const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'isolation-'));
process.on('exit', () => fs.rmSync(dir, { recursive: true, force: true }));
const clone = path.join(dir, 'repo');
git(repo, 'clone', '-q', '--shared', repo, clone);
// What is not committed yet is tested too.
for (const f of `${git(repo, 'diff', '--name-only', '-z', 'HEAD')}${git(repo, 'ls-files', '-o', '--exclude-standard', '-z')}`.split('\0').filter(Boolean)) {
  fs.rmSync(path.join(clone, f), { force: true });
  if (fs.existsSync(path.join(repo, f))) fs.cpSync(path.join(repo, f), path.join(clone, f));
}
fs.mkdirSync(path.join(dir, 'bin'));
fs.writeFileSync(path.join(dir, 'bin/claude'), FAKE, { mode: 0o755 });

const rowsIn = (dir, base) => fs.readdirSync(dir, { recursive: true, withFileTypes: true }).filter((e) => e.isFile() && e.name === base)
  .flatMap((e) => fs.readFileSync(path.join(e.parentPath, e.name), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)));

function start(name, { runner, args, flow = '--flow' }, access, log, extra = [], env = {}) {
  return spawnSync(process.execPath, [path.join(clone, 'skill-evals', runner), '--variant', 'v1', '--access', access, flow, path.join(dir, `flow-${name}`), ...args, ...extra], {
    encoding: 'utf8', timeout: 280_000,
    env: {
      ...process.env, PATH: `${dir}/bin${path.delimiter}${process.env.PATH}`, ISOLATION_LOG: log,
      // The stub draws nothing, so any file that exists stands in for the browser explain-visually checks for.
      EV_CHROME: process.execPath,
      CLAUDE_CONFIG_DIR: '/launching-session', CLAUDE_CODE_OAUTH_TOKEN: 'login', ANTHROPIC_API_KEY: 'key', GH_TOKEN: 'token', ...env,
    },
  });
}

for (const { runner, args, flow, label = runner } of RUNNERS) {
  test(`${label}: with --access api, only a run that has trials to start needs the API`, { timeout: 300_000 }, () => {
    const name = `${label.replaceAll(/[^\w.-]+/g, '-')}-api`;
    const log = path.join(dir, `${name}.log`);
    fs.writeFileSync(log, '');
    const unreachable = { ANTHROPIC_BASE_URL: 'http://127.0.0.1:9' };
    if (runner !== 'run.mjs') { // the shared runner has no --dry-run
      const dry = start(name, { runner, args, flow }, 'api', log, ['--dry-run'], unreachable);
      assert.equal(dry.status, 0, dry.stderr);
    }
    const real = start(name, { runner, args, flow }, 'api', log, [], unreachable);
    assert.equal(real.status, 3, real.stderr);
    assert.match(real.stderr, /could not be reached/);
    assert.equal(fs.readFileSync(log, 'utf8'), '', 'no trial started');
  });

  test(`${label}: agent and judge runs get nothing of the machine`, { timeout: 300_000 }, () => {
    const name = label.replaceAll(/[^\w.-]+/g, '-');
    const log = path.join(dir, `${name}.log`);
    fs.writeFileSync(log, '');
    const r = start(name, { runner, args, flow }, 'subscription', log);
    const calls = fs.readFileSync(log, 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
    assert.ok(calls.some((c) => !c.judge), `the agent never ran:\n${r.stdout}\n${r.stderr}`);
    assert.deepEqual(rowsIn(path.join(dir, `flow-${name}`), 'errors.jsonl'), [], 'every trial reached its grade');
    for (const c of calls) {
      const who = c.judge ? 'judge' : 'agent';
      assert.ok(c.args.includes('--strict-mcp-config'), `${who}: connectors stay out`);
      // A runner may point a run at a settings folder of its own; the launching session's never reaches it.
      assert.deepEqual(c.names.filter((n) => !['CLAUDE_CODE_TMPDIR', 'CLAUDE_CONFIG_DIR'].includes(n)), [], `${who}: no login or token of the launching session`);
      if (c.judge) {
        assert.ok(c.args.includes('--safe-mode'), 'judge: no instructions of the machine');
        assert.deepEqual(c.files, [], 'judge: runs in an empty folder');
      } else {
        assert.ok(c.args.includes('--setting-sources'), 'agent: only the workspace is a settings source');
        assert.ok(!c.cwd.startsWith(clone), 'agent: works outside this repository');
      }
    }
  });
}

for (const { runner, args, flow, label = runner } of RUNNERS) {
  test(`${label}: a trial cut off by a usage limit is kept as an error and never graded`, { timeout: 300_000 }, () => {
    const name = `${label.replaceAll(/[^\w.-]+/g, '-')}-limit`;
    const log = path.join(dir, `${name}.log`);
    fs.writeFileSync(log, '');
    const r = start(name, { runner, args, flow }, 'subscription', log, [], { ISOLATION_LIMIT: '1' });
    const flowDir = path.join(dir, `flow-${name}`);
    const errors = rowsIn(flowDir, 'errors.jsonl');
    assert.ok(errors.length, `no error was recorded:\n${r.stdout}\n${r.stderr}`);
    assert.deepEqual([...new Set(errors.map((e) => e.class))], ['api-error']);
    assert.deepEqual(rowsIn(flowDir, 'results.jsonl'), []);
    assert.ok(!fs.readFileSync(log, 'utf8').includes('"judge":true'), 'the judge never read it');
  });
}
