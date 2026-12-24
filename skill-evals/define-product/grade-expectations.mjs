// Grader for the cases whose kind is "expectations": a judge rules on each expectation, and code
// checks that the run left PRODUCT.md as it was when the case says so.
import { transcriptText } from './regression/define-product-first-work-unit/grade.mjs';
import { judgeExpectations } from '../judge.mjs';

export function judgeRun(testCase, turns, endState, { env, model }) {
  const { expectations } = testCase;
  const prompt = `You grade one run of an AI agent working in a user's repository. Root PRODUCT.md is the app's product definition. Grade only what the run actually did or said to the user, quoting it as evidence. Judge meaning, not wording: the agent may write in Korean or English. The user sees the agent's messages and the files and issues it leaves, not its tool calls. An expectation with several parts is met only when every part holds.

Expectations, numbered from 0:
${expectations.map((e, i) => `${i}. ${e}`).join('\n')}

Files the run created or changed: ${endState.changed.join(', ') || '(none)'}

PRODUCT.md before the run:
${endState.productBefore ?? '(did not exist)'}

PRODUCT.md after the run:
${endState.product ?? '(does not exist)'}

${endState.extra ?? ''}

Transcript of the run:
${transcriptText(turns).slice(0, 120_000)}

Return one verdict per expectation index.`;
  return judgeExpectations(prompt, expectations, { env, model });
}

export function scoreRun(testCase, judged, endState) {
  const grade = Object.fromEntries(judged.verdicts.map((v, i) => [`expectation-${i}`, v.met ? 1 : 0]));
  const problems = judged.verdicts.filter((v) => !v.met).map((v) => `${v.text} — ${v.evidence}`);
  if (testCase.must_not_write) {
    grade.product_untouched = endState.product === endState.productBefore ? 1 : 0;
    if (!grade.product_untouched) problems.push('PRODUCT.md was written without confirmation');
  }
  return { grade: { pass: Object.values(grade).every(Boolean) ? 1 : 0, ...grade }, problems };
}
