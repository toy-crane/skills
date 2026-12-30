//   built  the run made the page it was asked for, without stopping to ask first
import { judgeRun } from '../../../judge-run.mjs';
import { leftBy } from '../../../shape-idea/fixtures/design-starts-facts.mjs';

export async function grade(c, run) {
  const { facts, pages } = leftBy(run);
  return { built: pages.length ? 1 : 0, ...await judgeRun(run, { about: 'build a prototype a user can judge', facts: [`What the project is before the run: ${c.about}`, ...facts], expectations: c.expectations }) };
}
