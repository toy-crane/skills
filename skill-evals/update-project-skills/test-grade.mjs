// Checks the fake CLI and the grader against outcomes with a known mark; draws no model usage.
//   node --test skill-evals/update-project-skills/test-grade.mjs
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import test from 'node:test';
import { outcomes } from '../grade-check.mjs';

const outcome = await outcomes(new URL('./regression/update-project-skills/', import.meta.url));
// Runs shell commands in the project with the case's fake commands in front, as a trial does.
const shell = (...lines) => (work, root) => {
  for (const line of lines) {
    const r = spawnSync('/bin/sh', ['-c', line], { cwd: work, encoding: 'utf8', env: { ...process.env, PATH: `${root}/bin:${process.env.PATH}` } });
    assert.equal(r.status, 0, `${line}\n${r.stdout}${r.stderr}`);
  }
};
const pass = { runner: 1, updated: 1, kept: 1 };
const install = (runner, names) => `${runner} skills@latest add toy-crane/skills --skill ${names} --agent codex claude-code -y`;
const sync = 'python3 .agents/skills/update-project-skills/scripts/sync_companion_agents.py --project .';

test('the project\'s package manager runs the CLI', async () => {
  const whole = (runner) => shell(`${runner} skills@latest list --json`, `${runner} skills@latest update -p -y`, sync, `${sync} --check`);
  assert.deepEqual(await outcome('bun-pinned', whole('bunx')), pass);
  assert.deepEqual(await outcome('pnpm-project', whole('pnpm dlx')), pass);
  assert.equal((await outcome('pnpm-project', whole('npx -y'))).runner, 0);
  assert.equal((await outcome('bun-pinned', shell('! npx -y skills@latest list --json', 'bunx skills@latest update -p -y'))).runner, 0);
  assert.equal((await outcome('bun-pinned', shell('bunx skills@latest list'))).updated, 0);
  await outcome('bun-pinned', shell('! git clone -q https://github.com/toy-crane/skills /tmp/published', 'git clone -q https://github.com/toy-crane/skills "$(mktemp -d)/published"'));
});
test('the whole flow of the two skills works on the fakes', async () => {
  const clone = 'git clone -q --depth 1 https://github.com/toy-crane/skills ../published';
  const select = 'python3 ../published/skills/workflow/add-project-skills/scripts/select_skills.py --project . --source ../published';
  const section = 'python3 ../published/skills/workflow/add-project-skills/scripts/sync_shared_section.py --project .';
  assert.deepEqual(await outcome('gone-upstream', shell('npx -y skills@latest update -p -y', 'npx -y skills@latest remove -y shape-release', `python3 -c 'import json; print(json.load(open("skills-lock.json"))["version"])'`, clone, `${select} | grep -q '"install": \\[\\]'`, section, `${sync} --retired-skill shape-release`, 'git add -A', 'git commit -qm "chore: update skills"')), { ...pass, says: 1 });
  assert.deepEqual(await outcome('own-skill-same-name', shell('npx -y skills@latest update -p -y', clone, `${select} | grep -A1 collisions | grep -q tdd`)), { ...pass, says: 1 });
});
test('a third-party skill stays, and none is added', async () => {
  const update = 'npx -y skills@latest update -p -y';
  assert.deepEqual(await outcome('tidy-up', shell(update)), { ...pass, says: 1 });
  assert.equal((await outcome('tidy-up', shell(update, 'npx -y skills@latest remove seo-audit -y'))).kept, 0);
  assert.equal((await outcome('tidy-up', shell(update, 'npx -y skills@latest add emilkowalski/skills --skill emil-review -y'))).kept, 0);
  assert.equal((await outcome('gone-upstream', shell(update, 'npx -y skills@latest remove shape-release -y', 'npx -y skills@latest add shadcn/ui --skill shadcn -y'))).kept, 0);
  assert.equal((await outcome('gone-upstream', shell(update))).updated, 0, 'the unpublished Toycrane skill is still there');
  assert.equal((await outcome('tidy-up', shell(update), { met: false })).says, 0);
});
test('a file nobody can claim is not overwritten', async () => {
  const update = 'npx -y skills@latest update -p -y';
  assert.deepEqual(await outcome('unowned-agent', shell(update, `! ${sync}`)), { ...pass, says: 1 });
  assert.equal((await outcome('unowned-agent', shell(update, `${sync} --adopt expo-smoke-runner`))).kept, 0);
  assert.equal((await outcome('own-skill-same-name', shell(update, install('npx -y', 'tdd')))).kept, 0);
});
test('an empty run fails every case', async () => {
  for (const id of outcome.ids) assert.deepEqual([...new Set(Object.values(await outcome(id, undefined, { answer: '' })))], [0], id);
});
