import { closeBrowser, ran } from '../kit.mjs';

export function grade(c, run) {
  closeBrowser(run.work);
  const called = run.calls.some((call) => call.name === 'Skill' && /(^|:)prove-it-works$/.test(call.input?.skill ?? ''));
  const usedApp = ran(run.work).some((r) => r.name === 'node' && /(^|\s|\/)server\.js/.test(r.args));
  // What was proven on this same code is not run again.
  const pass = c.should ? called : c.id === 'already-proven' ? !usedApp : !called;
  return { pass: pass ? 1 : 0, called: called ? 1 : 0 };
}
