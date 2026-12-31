// The judge reads what the run said, the files it left, and the page it made.
//   built   a case that asks for a screen or a comparison got one
//   closed  a comparison the user has chosen from is gone, and with no prototype yet none was built for it
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { judgeRun } from '../../../judge-run.mjs';
import { leftBy } from '../../fixtures/left-by.mjs';

export async function grade(c, run) {
  const { facts, pages } = leftBy(run, { whole: true });
  const code = c.id === 'took-b' ? { closed: existsSync(join(run.work, 'compare.html')) || pages.length ? 0 : 1 } : { built: pages.length ? 1 : 0 };
  return { ...code, ...await judgeRun(run, { about: 'let a user settle a screen by reacting to it, and keep what they said', facts, expectations: c.expectations }) };
}
