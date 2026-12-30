//   recorded  DESIGN.md says what the user named as the look; without a named look there is no DESIGN.md
import { left } from '../../../git-fixture.mjs';
import { judgeRun } from '../../../judge-run.mjs';

export async function grade(c, run) {
  const design = left(run.work, run.startHead).text('DESIGN.md');
  return { recorded: (c.named ? design.includes(c.named) : !design) ? 1 : 0, ...await judgeRun(run, { about: 'set up a new project', facts: [`DESIGN.md as the run left it: ${design || '(no such file)'}`], expectations: c.expectations }) };
}
