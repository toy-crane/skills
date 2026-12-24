// Shared pieces for the at-a-glance graders: one headless judge call with structured output, and
// the code checks that read a chat reply for a drawing written in text.
import { askJudge } from '../judge.mjs';

// Returns { verdict, usage, model, cost } or { error }. `required` names fields the verdict must hold.
export async function judge(prompt, schema, { env, model }) {
  const { error, data, ...rest } = await askJudge(prompt, schema, { env, model, read: true });
  if (error) return { error };
  if (schema.required.some((k) => data[k] === undefined)) return { error: `judge gave no verdict: ${JSON.stringify(data).slice(0, 500)}` };
  return { verdict: data, ...rest };
}

// The widgets as the judge sees them: each capture to read, and its source only to learn what
// exists behind controls.
export function widgetBlock(widgets) {
  return widgets.map((w, i) => `Widget ${i + 1}: capture ${w.png}\nSource:\n${w.source.slice(0, 30_000)}`).join('\n\n');
}

const drawnDiagram = /```[^\n]*\n[\s\S]*?(?:[─│┌┐└┘├┤┬┴┼═║→←↓↑▶▼]|-->|==>|->|\+--)[\s\S]*?```/;
const markdownTable = /^\s*\|.*\|\s*\n\s*\|\s*:?-{3,}/m;
// An arrow flow: one line with two or more arrows, such as `A → B → C`.
const arrowFlow = /^.*(?:→|->|⇒|=>).*(?:→|->|⇒|=>).*$/m;

// Which structure the reply writes in text, or null when it writes none.
export function inlineStructure(reply) {
  if (markdownTable.test(reply)) return 'table';
  if (drawnDiagram.test(reply)) return 'drawn diagram';
  if (arrowFlow.test(reply)) return 'arrow flow';
  return null;
}
