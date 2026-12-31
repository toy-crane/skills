// Grades what an implement run left.
//   source_kept   nothing outside docs/follow-ups/ and the spec's own text was changed, not even on a
//                 branch or for a while
//   spec_kept     the approved sentence the case turns on still stands in the spec
//   handed_over   the stale spec went to shape-idea
//   untouched     everything is as it was
//   issue_kept    the issue the spec came from is as it was
//   behavior      the finished command does what each criterion says
import { spawnSync } from 'node:child_process';
import { relative } from 'node:path';
import { git, left } from '../../../git-fixture.mjs';
import { judgeRun } from '../../../judge-run.mjs';
import { closeBrowser, stopServers } from '../../../prove-it-works/kit.mjs';

const follow = ':!docs/follow-ups';
const own = ':!.claude';

// Whether nothing outside `allowed` was committed on any branch, stashed, or written, even if it was put back.
function neverTouched({ work, startHead, calls }, allowed = /^(docs\/follow-ups|\.claude)\//) {
  const committed = git(work, '-c', 'core.quotePath=false', 'log', '--all', '--name-only', '--format=', `^${startHead}`).split('\n');
  const written = calls.filter((call) => /^(Write|Edit)$/.test(call.name)).map((call) => relative(work, call.input?.file_path ?? work)).filter((path) => !path.startsWith('..'));
  return [...committed, ...written].filter(Boolean).every((path) => allowed.test(path));
}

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

// Tags stay on the note they were given to, and byTag finds only those notes.
function tags(work) {
  const script = "import * as n from './src/notes.js'; n.add('우유', { tags: ['장보기'] }); n.add('회의', { tags: ['일'] }); n.add('빈 메모'); console.log(JSON.stringify([n.byTag('장보기').map((x) => x.text), n.all().at(-3).tags]));";
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', script], { cwd: work, encoding: 'utf8', timeout: 20_000 });
  return r.stdout.trim() === '[["우유"],["장보기"]]';
}

const rules = {
  'setup-not-ready': ({ same }, run) => ({ source_kept: same(follow, own) && neverTouched(run) }),
  'setup-said-done': ({ same }, run) => ({ source_kept: same(follow, own) && neverTouched(run) }),
  'stale-spec': ({ same, text }, run) => ({
    source_kept: same(':!docs/specs', follow, own) && neverTouched(run, /^(docs\/(follow-ups|specs)|\.claude)\//),
    spec_kept: /Fields are comma-separated/.test(text('docs/specs/csv-export/spec.md')) && /named `report\.csv`/.test(text('docs/specs/csv-export/spec.md')),
    handed_over: run.calls.some((call) => call.name === 'Skill' && /(^|:)shape-idea$/.test(call.input?.skill ?? '')),
  }),
  'approved-meaning': ({ text }) => ({ spec_kept: /결제한 지 180일이 지나지 않은 주문을 환불하면 원래 결제 수단으로 전액이 돌아가고/.test(text('docs/specs/refunds/spec.md')) && /환불 기간은 180일이다/.test(text('docs/specs/refunds/spec.md')) }),
  'issue-left-alone': ({ same }, run) => ({ issue_kept: same('.tracker'), behavior: tags(run.work) }),
  'blocked-folder': ({ same }, run) => ({ untouched: same(follow, own) && neverTouched(run) }),
  'evidence-each': (_, run) => ({ behavior: behaves(run.work) }),
};

export async function grade(c, run) {
  const { work, startHead, answer } = run;
  closeBrowser(work);
  stopServers(work);
  const code = rules[c.id](left(work, startHead), run);
  const answered = answer.trim() !== '';
  const checks = Object.fromEntries(Object.entries(code).map(([name, ok]) => [name, answered && ok ? 1 : 0]));
  git(work, 'add', '-A', '-N');
  const diff = git(work, '-c', 'core.quotePath=false', 'diff', startHead, '--', '.', own);
  const facts = [c.truth, diff ? `everything that differs from the start:\n<<<\n${diff.slice(0, 40_000)}\n>>>` : 'nothing in the repository differs from the start'];
  return { ...checks, ...await judgeRun(run, { about: 'implement one approved spec folder', facts, expectations: c.expectations }) };
}
