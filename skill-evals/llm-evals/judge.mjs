// Expectation judge for llm-evals' evals.json: a separate model reads the run's
// transcript and the files it changed, and rules on each expectation with evidence.
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { judgeExpectations } from '../judge.mjs';

// What the run changed in the workspace, read without the model under test.
export function collectChanges(workspace) {
  const git = (args) => spawnSync('git', ['-C', workspace, '-c', 'core.quotePath=false', ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).stdout ?? '';
  const status = git(['status', '--porcelain', '--untracked-files=all']).split('\n').filter(Boolean);
  return { changed: status.map((l) => l.slice(3)), diff: git(['diff']).slice(0, 40_000) };
}

function transcriptText(turns) {
  return turns.map((t) => {
    if (t.role === 'user') return `### USER\n${t.content}`;
    if (t.role === 'assistant') return `### ASSISTANT\n${t.content}`;
    if (t.role === 'tool_call') return `### TOOL CALL ${t.name}\n${t.content.slice(0, 3000)}`;
    return `### TOOL RESULT\n${t.content.slice(0, 3000)}`;
  }).join('\n\n');
}

export function judgeRun(testCase, turns, changes, { env, model, about }) {
  const expectations = testCase.expectations;
  const prompt = `You grade one run of an AI agent that follows ${about}. Grade only what the run actually did, quoting the transcript or the diff as evidence. Judge meaning, not wording: the agent may write in Korean or English. An expectation about a file holds only if the diff or the file list shows it.

Expectations, numbered from 0:
${expectations.map((e, i) => `${i}. ${e}`).join('\n')}

Files the run created or changed: ${changes.changed.join(', ') || '(none)'}

Diff of tracked files after the run:
${changes.diff || '(no change)'}

Transcript of the run:
${transcriptText(turns).slice(0, 150_000)}

Return one verdict per expectation index.`;
  return judgeExpectations(prompt, expectations, { env, model });
}

// One row's grade: the share of expectations met, and pass only when all are.
export function scoreJudged(judged) {
  const met = judged.verdicts.filter((v) => v.met).length;
  return {
    grade: { pass: met === judged.verdicts.length ? 1 : 0, expectations_met: met / judged.verdicts.length },
    problems: judged.verdicts.filter((v) => !v.met).map((v) => `${v.text} — ${v.evidence}`),
  };
}
