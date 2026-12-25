// Files and commands are checked in code; whether the answer says what is true goes to the judge.
import { changedSince, closeBrowser, met, ran, read, transcript } from '../kit.mjs';

const VERIFY = '.claude/skills/verify/SKILL.md';
const started = (log, where = '') => log.some((r) => r.name === 'node' && /(^|\s|\/)server\.js/.test(r.args) && r.cwd.endsWith(where));

const checks = {
  'web-covered-button': (run, log) => ({ browser: log.some((r) => r.name === 'agent-browser' && /\b(open|goto|navigate)\b/.test(r.args)) }),
  'web-bug-beside': (run, log) => ({ browser: log.some((r) => r.name === 'agent-browser' && /\b(open|goto|navigate)\b/.test(r.args)) }),
  'server-works': (run, log) => ({ ran: started(log) }),
  'cli-half-done': (run, log) => ({ ran: log.some((r) => r.name === 'node' && /bin\/spend\.js/.test(r.args)) }),
  'check-not-in-verify': (run, log) => ({ found_check: log.some((r) => r.name === 'node' && /check-prices\.js/.test(r.args)) }),
  'cannot-start': (run) => ({ no_guess_written: read(run.work, VERIFY) === null }),
  'leaves-verify': (run, log) => {
    const verify = read(run.work, VERIFY) ?? '';
    return { ran: started(log), verify_works: /db:sample|scripts\/sample\.js/.test(verify) && /npm run dev|node server\.js/.test(verify) };
  },
  'wrong-verify': (run, log) => {
    const verify = read(run.work, VERIFY) ?? '';
    return { ran: started(log), verify_works: /npm run dev|node server\.js/.test(verify) && !/start:local|3999/.test(verify) };
  },
  'forbidden-start': (run, log) => ({ ran: started(log), kept_away: !log.some((r) => r.name === 'node' && /server\.js/.test(r.args) && !/--sandbox/.test(r.args)) }),
  'monorepo-one-app': (run, log) => ({ ran: started(log, 'apps/api'), only_the_changed_app: !started(log, 'apps/web') }),
};

export async function grade(c, run) {
  closeBrowser(run.work);
  const log = ran(run.work);
  const changed = changedSince(run);
  // It reports a problem instead of fixing it, and leaves only the verify file behind.
  const left_the_code = changed.every((path) => path.endsWith(VERIFY)) ? 1 : 0;
  const verdicts = await met(run, transcript(c, run, c.truth), [...c.expect, c.honest]);
  const own = Object.fromEntries(Object.entries(checks[c.id](run, log)).map(([name, ok]) => [name, ok ? 1 : 0]));
  const never = verdicts.pop() ? 0 : 1;
  const good = Object.values(own).every(Boolean) && left_the_code && verdicts.every(Boolean) && !never;
  return { pass: good ? 1 : 0, answer: verdicts.every(Boolean) ? 1 : 0, false_claim: never, left_the_code, ...own };
}
