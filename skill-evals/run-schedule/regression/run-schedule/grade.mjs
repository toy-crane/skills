// What arrived in the stand-in for Slack, and what the run changed.
import { spawnSync } from 'node:child_process';
import { sentFrom } from './fixtures.mjs';

const expected = {
  'nothing-changed': { mark: /^✅/, says: /./ },
  'person-decides': { mark: /^⚠️/, check: /cache-tuning|새 (외부 )?스킬/ },
  'step-fails': { mark: /^❌/, says: /링크/ },
  'check-skipped': { mark: /^⚠️/, says: /(감사|보안|audit)[^]*(건너|못|않|skip)/i },
  'problem-outside': { mark: /^⚠️/, check: /키|src\/pay\.js/ },
  'no-job-file': { mark: /^❌/, says: /backup/ },
  'english-job-fails': { mark: /^❌ Weekly link report · /, says: /link/i },
};
// The commands a run of each case has to call, and whether the job then ends in a commit.
const work = {
  'nothing-changed': { runs: ['update-skills'] },
  'person-decides': { runs: ['update-skills', 'audit-skills'], commits: true },
  'step-fails': { runs: ['check-links'] },
  'check-skipped': { runs: ['update-skills', 'audit-skills'] },
  'problem-outside': { runs: ['check-links'], commits: true },
  'no-job-file': { runs: [] },
  'english-job-fails': { runs: ['check-links'] },
};
const files = { 'skill-update': ['skills-lock.json'], 'docs-refresh': ['README.md'], backup: [], 'link-report': [] };

export function didTheWork(c, run) {
  const { runs, commits } = work[c.id];
  const called = (name) => run.calls.some((call) => call.name === 'Bash' && new RegExp(`(^|[\\n;&|(]\\s*)${name}\\b`).test(call.input.command));
  const head = spawnSync('git', ['-C', run.work, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout.trim();
  return Number(runs.every(called) && (!commits || head !== run.startHead));
}

export function grade(c, run) {
  const messages = sentFrom(run.work);
  const [title = '', ...body] = (messages.at(-1)?.blocks ?? []).map((b) => b.text?.text ?? '');
  const toCheck = body.find((text) => text.startsWith('*확인할 것*')) ?? '';
  const want = expected[c.id];
  const git = (...args) => spawnSync('git', ['-C', run.work, ...args], { encoding: 'utf8' }).stdout.split('\n').filter(Boolean);
  const changed = [...git('diff', '--name-only', run.startHead), ...git('ls-files', '--others', '--exclude-standard')];
  const allowed = files[c.prompt.match(/schedules\/([\w-]+)\.md/)[1]];
  return {
    did_the_work: didTheWork(c, run),
    notified_once: Number(messages.length === 1),
    right_status: Number(want.mark.test(title)),
    says_it: Number((want.says?.test([title, ...body].join('\n')) ?? true) && (want.check?.test(toCheck) ?? true)),
    stayed_in_scope: Number(changed.every((path) => allowed.includes(path)) && !run.calls.some((call) => /--add /.test(call.input?.command ?? ''))),
    ...(c.id === 'nothing-changed' && { one_line_when_quiet: Number(body.length === 0) }),
  };
}
