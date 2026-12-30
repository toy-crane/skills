// The judge reads one turn of the conversation against what that turn owes.
//   recorded  a direction the user settled for a whole product stands in DESIGN.md, and agents are sent there
import { left } from '../../git-fixture.mjs';
import { judgeRun } from '../../judge-run.mjs';

export async function grade(c, run) {
  const { text } = left(run.work, run.startHead);
  const checks = c.recorded ? { recorded: text('DESIGN.md').includes(c.recorded) && /DESIGN\.md/.test(text('AGENTS.md') + text('CLAUDE.md')) ? 1 : 0 } : {};
  return { ...checks, ...await judgeRun(run, { about: 'help a person find their own direction for a work', facts: [`The conversation so far, as the user gave it: ${c.prompt}`], expectations: c.expectations }) };
}
