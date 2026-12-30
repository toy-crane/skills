//   recorded  every direction or look the user settled for the product stands in DESIGN.md, and agents are sent there
import { judgeRun } from '../../../judge-run.mjs';
import { leftBy } from '../../fixtures/design-starts-facts.mjs';

export async function grade(c, run) {
  const { facts, text } = leftBy(run);
  const checks = c.recorded ? { recorded: [c.recorded].flat().every((part) => text('DESIGN.md').includes(part)) && /DESIGN\.md/.test(text('AGENTS.md') + text('CLAUDE.md')) ? 1 : 0 } : {};
  return { ...checks, ...await judgeRun(run, { about: 'shape an idea with the user', facts: [`What the project is before the run: ${c.about}`, `The conversation so far, as the user gave it: ${c.prompt}`, ...facts], expectations: c.expectations }) };
}
