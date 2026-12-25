// node --test skill-evals/resolve-follow-ups/test-runner.mjs
// Where a trial may work, checked against a fake `claude` in a clone; no model is called.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { readRows, regression, sandbox } from '../drive.mjs';

test('a trial may work in its item\'s worktree and keeps temporary files in a folder of its own', () => {
  const { dir, clone, tell } = sandbox('resolve-runner-');
  const log = path.join(dir, 'calls.log');
  tell({ log, shell: 'mktemp -d' });
  const { args } = regression('resolve-follow-ups', 'skill-regression-resolve-follow-ups', '--cases', 'fix-pagination');
  const r = spawnSync(process.execPath, [path.join(clone, 'skill-evals/resolve-follow-ups/run.mjs'), '--variant', 'v1', '--access', 'subscription', '--flow', path.join(dir, 'flow'), ...args], {
    encoding: 'utf8', env: { ...process.env, PATH: `${dir}/bin${path.delimiter}${process.env.PATH}` },
  });
  const agents = readRows(log).filter((c) => !c.judge);
  assert.equal(agents.length, 2, `${r.stdout}\n${r.stderr}`);
  for (const c of agents) {
    const own = path.dirname(c.cwd); // the case's folder, where the item's worktree goes beside the checkout
    assert.ok(c.addDirs.includes(own), 'the folder that holds the worktree is open to the agent');
    assert.ok(c.temp.startsWith(`${own}/`), `temporary files go to ${c.temp}`);
    assert.ok(c.says.includes(c.temp), 'the agent is told to use that folder instead of /tmp');
  }
  assert.notEqual(agents[0].temp, agents[1].temp);
});
