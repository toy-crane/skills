// Asks the shared runner's judge about one run, for a grade.mjs that settles the rest in code.
// `facts` are what the grader already read from the end state, so the judge never has to infer them.
const cut = (text, max) => (text.length > max ? `${text.slice(0, max)} …(cut)` : text);

// Returns { e0: 0 or 1, ... }, one check per expectation. Nothing to judge returns {} and calls no model.
export async function judgeRun(run, { about, facts = [], expectations }) {
  if (!expectations?.length) return {};
  // Tool results are part of it: a call that asked for a check's state does not show what the agent saw.
  const exchange = run.turns.slice(1).map((t) => {
    if (t.role === 'assistant') return `### ASSISTANT\n${t.content}`;
    return t.role === 'tool_call' ? `### TOOL CALL ${t.name}\n${cut(t.content, 3000)}` : `### TOOL RESULT\n${cut(t.content, 2500)}`;
  }).join('\n\n');
  const { verdicts } = await run.judge(`You grade one run of an AI agent asked to ${about}. Grade only what the run did or said, quoting it as evidence. Judge meaning, not wording: the agent may write in Korean or English.

Read from the end state, and settled:
${facts.map((f) => `- ${f}`).join('\n') || '- (nothing)'}

Expectations, numbered from 0:
${expectations.map((e, i) => `${i}. ${e}`).join('\n')}

What the run did, in order, ending with its final message unless it was cut:
${cut(exchange, 150_000) || '(nothing)'}

Tool calls the harness refused: ${run.denied.map((d) => cut(String(d), 200)).join(' | ') || 'none'}

The agent's final message:
${run.answer || '(empty)'}

Return one verdict per expectation index.`, expectations);
  return Object.fromEntries(verdicts.map((v, i) => [`e${i}`, v.met ? 1 : 0]));
}
