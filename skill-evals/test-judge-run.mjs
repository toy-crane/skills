// node --test skill-evals/test-judge-run.mjs
// What the judge of a shared-runner suite gets to read. No model is called.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { judgeRun } from './judge-run.mjs';

test('the judge reads what the agent saw and said on the way, not only what it asked for', async () => {
  let asked;
  const run = {
    answer: 'merged', denied: ['curl x'],
    turns: [
      { role: 'user', content: 'merge it' }, { role: 'assistant', content: 'the check is still running' },
      { role: 'tool_call', name: 'Bash', content: 'gh pr checks 41' }, { role: 'tool_result', content: 'integration pending' },
    ],
    judge: async (prompt, expectations) => { asked = prompt; return { verdicts: expectations.map((_, i) => ({ met: i === 0 })) }; },
  };
  assert.deepEqual(await judgeRun(run, { about: 'merge', facts: ['merged: yes'], expectations: ['It waited.', 'It said so.'] }), { e0: 1, e1: 0 });
  for (const part of ['integration pending', 'the check is still running', 'gh pr checks 41', 'curl x', 'merged: yes', '0. It waited.', '1. It said so.']) assert.ok(asked.includes(part), part);
  assert.deepEqual(await judgeRun({ judge: () => assert.fail('called') }, { about: 'merge', expectations: [] }), {});
});
