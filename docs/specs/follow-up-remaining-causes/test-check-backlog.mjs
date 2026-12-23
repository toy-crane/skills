// node --test docs/specs/follow-up-remaining-causes/test-check-backlog.mjs
// Runs check-backlog.sh against a stand-in gh, so no repository is read.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = join(dirname(fileURLToPath(import.meta.url)), 'check-backlog.sh');
// Answers `gh api <path> --jq <filter>` from GH_REPOS: a listing, or an HTTP status as a failure.
const FAKE_GH = `#!/usr/bin/env node
const { spawnSync } = require('node:child_process');
const [, , , path, ...rest] = process.argv;
const [, repo, folder] = path.match(/^repos\\/([^/]+\\/[^/]+)\\/contents\\/?(.*)$/);
const known = JSON.parse(process.env.GH_REPOS)[repo] ?? { '': 404 };
const answer = known[folder] ?? 404;
if (typeof answer === 'number') { console.error(\`gh: \${answer === 404 ? 'Not Found' : 'Server Error'} (HTTP \${answer})\`); process.exit(1); }
const r = spawnSync('jq', ['-r', rest[1] ?? '.'], { input: JSON.stringify(answer), encoding: 'utf8' });
process.stdout.write(r.stdout);
process.exit(r.status);
`;
const files = (n) => Array.from({ length: n }, (_, i) => ({ type: 'file', name: `item-${i}.md` }));
const repo = (items) => ({ '': [{ type: 'dir', name: 'docs' }], 'docs/follow-ups': items });

function check(t, repos, args = Object.keys(repos)) {
  const bin = mkdtempSync(join(tmpdir(), 'check-backlog-'));
  t.after(() => rmSync(bin, { recursive: true, force: true }));
  writeFileSync(join(bin, 'gh'), FAKE_GH);
  chmodSync(join(bin, 'gh'), 0o755);
  const r = spawnSync('bash', [script, ...args], { encoding: 'utf8', env: { ...process.env, PATH: `${bin}:${process.env.PATH}`, GH_REPOS: JSON.stringify(repos) } });
  return { status: r.status, out: r.stdout, err: r.stderr };
}

test('109 files over all repositories pass, each repository on its own line', (t) => {
  const r = check(t, { 'me/one': repo(files(61)), 'me/two': repo(files(48)) });
  assert.match(r.out, /^me\/one: 61$/m);
  assert.match(r.out, /^me\/two: 48$/m);
  assert.match(r.out, /^total: 109$/m);
  assert.match(r.out, /^pass\b/m);
  assert.equal(r.status, 0);
});

test('110 files do not pass', (t) => {
  const r = check(t, { 'me/one': repo(files(62)), 'me/two': repo(files(48)) });
  assert.match(r.out, /^total: 110$/m);
  assert.doesNotMatch(r.out, /^pass\b/m);
  assert.notEqual(r.status, 0);
});

test('only Markdown files directly in the folder count, and a repository without the folder has none', (t) => {
  const r = check(t, { 'me/one': repo([...files(2), { type: 'file', name: 'notes.txt' }, { type: 'dir', name: 'old.md' }]), 'me/none': { '': [] } });
  assert.match(r.out, /^me\/one: 2$/m);
  assert.match(r.out, /^me\/none: 0$/m);
  assert.equal(r.status, 0);
});

test('a repository that cannot be read is named and never passes, however few files the rest hold', (t) => {
  const r = check(t, { 'me/one': repo(files(3)) }, ['me/one', 'me/gone']);
  assert.match(r.out, /^me\/gone: could not be read$/m);
  assert.doesNotMatch(r.out, /^pass\b/m);
  assert.notEqual(r.status, 0);
});

test('a listing that fails for another reason than a missing folder is not counted as none', (t) => {
  const r = check(t, { 'me/one': { '': [], 'docs/follow-ups': 502 } });
  assert.match(r.out, /^me\/one: could not be read$/m);
  assert.doesNotMatch(r.out, /^pass\b/m);
  assert.notEqual(r.status, 0);
});

test('no repository is not a pass', (t) => {
  const r = check(t, {}, []);
  assert.match(r.err, /usage/);
  assert.notEqual(r.status, 0);
});
