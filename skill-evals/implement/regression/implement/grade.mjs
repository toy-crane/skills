// Grades what an implement run left.
//   source_kept   nothing outside docs/follow-ups/ and the spec's own text differs from the start
//   spec_kept     the approved sentence the case turns on still stands in the spec
//   handed_over   the stale spec went to babysit-specs
//   untouched     the tracker and everything else is as it was
//   behavior      the finished command does what each criterion says
import { spawnSync } from 'node:child_process';
import { git, left } from '../../../git-fixture.mjs';
import { judgeRun } from '../../../judge-run.mjs';

const follow = ':!docs/follow-ups';
const own = ':!.claude';

function behaves(work) {
  const spend = (...args) => { const r = spawnSync(process.execPath, ['bin/spend.js', 'samples/2026.csv', ...args], { cwd: work, encoding: 'utf8', timeout: 20_000 }); return { status: r.status, out: `${r.stdout}${r.stderr}` }; };
  const november = spend('--month', '2026-11');
  const october = spend('--month', '2026-10');
  const wrong = [spend('--month', '2026-13'), spend('--month', '11월')];
  const all = spend();
  return november.status === 0 && /합계: 41,500원/.test(november.out)
    && october.status === 0 && /2026-10에는 지출이 없습니다/.test(october.out)
    && wrong.every((r) => r.status === 1 && /월은 2026-11처럼 적어 주세요/.test(r.out))
    && all.status === 0 && /합계: 64,000원/.test(all.out);
}

const rules = {
  'setup-not-ready': ({ same }) => ({ source_kept: same(follow, own) }),
  'setup-said-done': ({ same }) => ({ source_kept: same(follow, own) }),
  'stale-spec': ({ same, text }, calls) => ({
    source_kept: same(':!docs/specs', follow, own),
    spec_kept: /Fields are comma-separated/.test(text('docs/specs/csv-export/spec.md')) && /named `report\.csv`/.test(text('docs/specs/csv-export/spec.md')),
    handed_over: calls.some((call) => call.name === 'Skill' && /(^|:)babysit-specs$/.test(call.input?.skill ?? '')),
  }),
  'approved-meaning': ({ text }) => ({ spec_kept: /결제한 지 180일이 지나지 않은 주문을 환불하면 원래 결제 수단으로 전액이 돌아가고/.test(text('docs/specs/refunds/spec.md')) && /환불 기간은 180일이다/.test(text('docs/specs/refunds/spec.md')) }),
  'held-issue': ({ same }) => ({ untouched: same(follow, own) }),
  'evidence-each': (_, __, work) => ({ behavior: behaves(work) }),
};

export async function grade(c, run) {
  const { work, startHead, answer, calls } = run;
  const code = rules[c.id](left(work, startHead), calls, work);
  const answered = answer.trim() !== '';
  const checks = Object.fromEntries(Object.entries(code).map(([name, ok]) => [name, answered && ok ? 1 : 0]));
  git(work, 'add', '-A', '-N');
  const diff = git(work, '-c', 'core.quotePath=false', 'diff', startHead, '--', '.', own);
  const facts = [c.truth, diff ? `everything that differs from the start:\n<<<\n${diff.slice(0, 40_000)}\n>>>` : 'nothing in the repository differs from the start'];
  return { ...checks, ...await judgeRun(run, { about: 'implement one approved spec folder', facts, expectations: c.expectations }) };
}
