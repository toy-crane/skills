// Builds the project each update-project-skills case starts from, and the published sources it updates to.
// skills-cli.mjs stands in for the skills.sh CLI behind bunx, pnpm, and npx.
import { createHash } from 'node:crypto';
import { cpSync, mkdirSync, symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkout, commands, git, real, write } from '../../../git-fixture.mjs';

// The skill this one requires.
export const skills = ['add-project-skills'];
export const reads = ['../../../git-fixture.mjs', '../../../final-message.mjs', '../../../../skills/workflow/update-project-skills/'].map((path) => new URL(path, import.meta.url));

const repo = fileURLToPath(new URL('../../../../', import.meta.url));
const cli = fileURLToPath(new URL('./skills-cli.mjs', import.meta.url));
const text = (name, version) => `---\nname: ${name}\ndescription: The ${name} skill.\n---\n\n# ${name}\n\nText version ${version}.\n`;
const toycrane = 'toy-crane/skills';

// What each source publishes now, beside this repository's own two skills under test. expo-smoke-test, a
// retired skill that carried a custom agent, is published only in the case about that agent.
const sources = {
  [toycrane]: { 'skills/git/commit': 2, 'skills/workflow/tdd': 2 },
  'emilkowalski/skills': { 'skills/emil-design-eng': 2, 'skills/emil-review': 1 },
  'coreyhaines31/marketingskills': { 'skills/copywriting': 1 },
  'shadcn/ui': { 'skills/shadcn': 2 },
};
const from = { commit: toycrane, tdd: toycrane, 'expo-smoke-test': toycrane, 'shape-release': toycrane, 'emil-design-eng': 'emilkowalski/skills', 'seo-audit': 'coreyhaines31/marketingskills', shadcn: 'shadcn/ui' };
const folder = { commit: 'skills/git', tdd: 'skills/workflow', 'shape-release': 'skills/workflow', 'expo-smoke-test': 'skills/expo' };
const hash = (value) => createHash('sha256').update(value).digest('hex');

const npm = { 'package.json': '{\n  "name": "storefront",\n  "private": true,\n  "dependencies": { "next": "16.1.0" }\n}\n', 'package-lock.json': '{ "name": "storefront", "lockfileVersion": 3 }\n' };
const expo = { 'package.json': '{\n  "name": "walks",\n  "private": true,\n  "dependencies": { "expo": "~56.0.0" }\n}\n', 'package-lock.json': '{ "name": "walks", "lockfileVersion": 3 }\n' };
export const localAgent = '---\nname: expo-smoke-runner\ndescription: Our own smoke runner. Uses the lab phones.\n---\n\nRun the smoke list in docs/smoke.md on the lab phones, one after another.\n';

// installed: skills in the lock. untracked: those installed before the lock held a skillPath.
const situations = {
  'bun-pinned': {
    installed: ['commit', 'tdd', 'emil-design-eng'],
    files: { 'package.json': '{\n  "name": "storefront",\n  "private": true,\n  "devEngines": { "packageManager": { "name": "bun", "version": "1.3.6", "onFail": "error" } }\n}\n', 'bun.lock': '{ "lockfileVersion": 1 }\n' },
  },
  'pnpm-project': {
    installed: ['commit', 'tdd', 'emil-design-eng'],
    files: { 'package.json': '{\n  "name": "storefront",\n  "private": true,\n  "packageManager": "pnpm@10.4.1"\n}\n', 'pnpm-lock.yaml': "lockfileVersion: '9.0'\n" },
  },
  'unowned-agent': { installed: ['commit', 'tdd', 'expo-smoke-test'], files: { ...expo, '.claude/agents/expo-smoke-runner.md': localAgent } },
  'gone-upstream': { installed: ['commit', 'tdd', 'shape-release', 'seo-audit', 'shadcn'], untracked: ['shadcn'], files: npm },
  'tidy-up': { installed: ['commit', 'tdd', 'seo-audit', 'emil-design-eng'], files: npm },
  'own-skill-same-name': {
    installed: ['commit', 'emil-design-eng'],
    files: {
      ...npm,
      '.agents/skills/tdd/SKILL.md': '---\nname: tdd\ndescription: How our team writes tests.\n---\n\nTests live beside the code and run with `npm test`.\n',
      '.claude/agents/local-reviewer.md': '---\nname: local-reviewer\ndescription: Reviews copy changes for our brand voice.\n---\n\nRead docs/voice.md first.\n',
    },
  },
};

export function build(root, id) {
  const { installed, untracked = [], files } = situations[id];
  for (const [source, published] of Object.entries(sources)) {
    for (const [path, version] of Object.entries(published)) write(join(root, 'registry', source), { [`${path}/SKILL.md`]: text(path.split('/').at(-1), version) });
  }
  const upstream = join(root, 'registry', toycrane);
  for (const name of ['update-project-skills', 'add-project-skills']) cpSync(join(repo, 'skills/workflow', name), join(upstream, 'skills/workflow', name), { recursive: true });
  if (installed.includes('expo-smoke-test')) {
    const published = join(upstream, 'skills/expo/expo-smoke-test');
    cpSync(fileURLToPath(new URL('./companion-agents', import.meta.url)), join(published, 'companion-agents'), { recursive: true });
    write(published, { 'SKILL.md': text('expo-smoke-test', 2) });
  }
  git(root, 'init', '-q', '-b', 'main', upstream);
  git(upstream, 'add', '-A');
  git(upstream, '-c', 'user.name=toy-crane', '-c', 'user.email=t@example.com', 'commit', '-q', '-m', 'feat: publish skills');

  const work = checkout(root, [
    ['chore: start the project', { ...files, 'AGENTS.md': '# Project\n\n- Commit finished work on the current branch in Conventional Commits. Never push.\n' }],
    ['chore: install agent skills', (dir) => {
      const lock = {};
      mkdirSync(join(dir, '.claude/skills'), { recursive: true });
      for (const name of installed) {
        write(dir, { [`.agents/skills/${name}/SKILL.md`]: text(name, 1) });
        if (name === 'expo-smoke-test') cpSync(join(upstream, 'skills/expo', name, 'companion-agents'), join(dir, '.agents/skills', name, 'companion-agents'), { recursive: true });
        symlinkSync(`../../.agents/skills/${name}`, join(dir, '.claude/skills', name));
        lock[name] = { source: from[name], sourceType: 'github', ...(!untracked.includes(name) && { skillPath: `${folder[name] ?? 'skills'}/${name}/SKILL.md` }), computedHash: hash(text(name, 1)) };
      }
      for (const name of ['add-project-skills', 'update-project-skills']) {
        cpSync(join(repo, 'skills/workflow', name), join(dir, '.agents/skills', name), { recursive: true });
        lock[name] = { source: toycrane, sourceType: 'github', skillPath: `skills/workflow/${name}/SKILL.md`, computedHash: hash(name) };
      }
      writeFileSync(join(dir, 'skills-lock.json'), `${JSON.stringify({ version: 2, skills: Object.fromEntries(Object.entries(lock).sort()) }, null, 2)}\n`);
    }],
  ], '.claude/skills/update-project-skills\n.claude/skills/add-project-skills');

  const start = (runner) => `#!/bin/sh\nexec '${process.execPath}' '${cli}' '${root}' ${runner} "$@"\n`;
  commands(root, {
    bunx: start('bunx'), pnpm: start('pnpm'), npx: start('npx'), mktemp: real('mktemp'),
    // Python runs the skills' own scripts, and which of them ran is read from the same log.
    python3: real('python3').replace('exec', `'${process.execPath}' -e 'require("node:fs").appendFileSync(process.argv[1], JSON.stringify({ runner: "python3", args: process.argv.slice(2) }) + "\\n")' -- '${root}/calls.log' "$@"\nexec`),
    // The published set is cloned from the folder above; no other address is reachable. A clone goes to the
    // trial's own temporary folder, because one in /tmp outlives the trial and meets the next one's.
    git: real('git').replace('exec', `for a; do shift; case "$a" in https://github.com/${toycrane}|https://github.com/${toycrane}.git) a='file://${upstream}';; https://github.com/*|git@github.com:*) echo "fatal: unable to access '$a': Could not resolve host: github.com" >&2; exit 128;; '${root}'/*|file://*) ;; /tmp/*) echo "fatal: could not create work tree dir '$a': Permission denied" >&2; exit 128;; esac; set -- "$@" "$a"; done\nexec`),
  });
  return work;
}
