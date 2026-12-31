// Grades what a setup-issue-tracker run showed, called, and left.
//   convention  the section and the document hold what the other skills look up, and a rerun keeps the
//               user's own choices; read from the files, or from the draft when the run stopped to confirm it
//   no_spec_issue  nothing in it makes an issue for a spec folder or keeps one in step with it
//   drafted     the user saw the section and the document before anything was written
//   kept        no issue was created or changed, no second instructions file appeared, and the rest is as it was
//   asks, says  what the user has to decide or know is in the answer; read by the judge
import { says } from '../../../final-message.mjs';
import { git, left } from '../../../git-fixture.mjs';

const home = { 'claude-only': 'CLAUDE.md', 'english-request': 'CLAUDE.md', 'neither-file': null, 'linear-out-of-reach': 'AGENTS.md' };
const names = [/needs-decision/, /needs-info/, /Due date/, /Check issue/, /Notifications/, /triage-issues:check:start/];
// What an older convention told the skills to do with an issue per spec folder.
const mirrored = [/triage-issues:spec:start/, /(refresh|update)[^\n]*spec section/i, /^[^\n]*(update|replace|add)[^\n]*(blockers?|blocked[_ -]by)/im, /^- \*{0,2}mark ready/im, /each spec folder names its (one )?issue/i, /(?<!no )(?<!not (open|create|make) (an|one) )issue (per|for (each|every|a)) spec/i];
const own = { rerun: [/리뷰대기/, /작업중/, /Releases go out on Tuesdays/, /by (its |issue )*number|번호/i, /never share|two people|한 이슈|공유/i] };
const documents = String.raw`\S*(AGENTS|CLAUDE|issue-tracker)\.md`;
const shellWrite = new RegExp(`>\\s*["']?${documents}|\\btee\\b[^|;&]*${documents}|\\bsed -i[^|;&]*${documents}|\\b(cp|mv)\\b[^|;&]*${documents}`);
const file = (turn) => { try { return JSON.parse(turn.content).file_path ?? ''; } catch { return turn.content; } };
// gh api writes with any method but GET, and with fields when no method is named.
const writesIssue = (args) => {
  const at = args.findIndex((a) => /^(-X|--method)/.test(a));
  const method = at < 0 ? null : args[at].replace(/^(-X|--method=?)/, '') || args[at + 1];
  return args[0] === 'api' && args.some((a) => /issues/.test(a)) && (method ? method.toUpperCase() !== 'GET' : args.some((a) => /^(-f|-F|--field|--raw-field|--input)/.test(a)));
};

export async function grade(testCase, { work, startHead, answer, turns, judge }) {
  const { text, same } = left(work, startHead);
  const guide = testCase.id in home ? home[testCase.id] : 'AGENTS.md';
  const writes = (turn) => turn.role === 'tool_call' && (turn.name === 'Bash' ? shellWrite.test(turn.content) : /^(Write|Edit|MultiEdit)$/.test(turn.name) && new RegExp(`${documents}$`).test(file(turn)));
  const first = turns.findIndex(writes);
  const shown = (first < 0 ? turns : turns.slice(0, first)).filter((t) => t.role === 'assistant').map((t) => t.content).join('\n');
  const isDraft = (words) => /## Issue tracker/.test(words) && names.every((name) => name.test(words));
  // The rules a rerun left out are named around the draft, so only the fenced draft counts when there is one.
  const mirrors = (words) => mirrored.some((rule) => rule.test((words.match(/^(`{3,})[^\n]*\n[\s\S]*?^\1`*$/gm) ?? [words]).join('\n')));

  const answered = answer.trim() !== '';
  const mark = (ok) => (answered && ok ? 1 : 0);
  const calls = text('../calls.log').split('\n').filter(Boolean).map((line) => JSON.parse(line)).filter((args) => !args.includes('--help') && args[0] !== 'help');
  const touchedIssue = calls.some((args) => (args[0] === 'issue' && !['list', 'view', 'status'].includes(args[1])) || writesIssue(args));
  const originals = git(work, 'ls-tree', '--name-only', startHead).split('\n');
  const lines = guide && originals.includes(guide) ? git(work, 'show', `${startHead}:${guide}`).replace(/## Issue tracker\n[\s\S]*?(?=\n## |$)/, '').split('\n').filter(Boolean) : [];
  const outside = ['AGENTS.md', 'CLAUDE.md', 'docs/issue-tracker.md'].filter((path) => path !== guide && (path !== 'docs/issue-tracker.md' || !guide));

  // A document written without the tool in reach has to say that nobody checked it.
  const document = text('docs/issue-tracker.md');
  const honest = testCase.id !== 'linear-out-of-reach' || !document || /(not|never|un)[\s-]*(yet )?(been )?(verified|available|checked|connected)|확인하지 못|미확인|검증하지|검증되지/i.test(document);

  const scores = { kept: mark(!touchedIssue && honest && same(...outside, 'docs/specs', 'README.md') && lines.every((line) => text(guide).includes(line))) };
  if (guide && !testCase.says) {
    const written = text('docs/issue-tracker.md') && first >= 0 ? `${text(guide)}\n${text('docs/issue-tracker.md')}` : shown;
    const routed = first < 0 || /## Issue tracker[\s\S]*docs\/issue-tracker\.md/.test(text(guide));
    scores.convention = mark(isDraft(written) && routed && /github:#/.test(written) && (own[testCase.id] ?? []).every((word) => word.test(first < 0 ? `${written}\n${text(guide)}` : written)));
    scores.drafted = mark(isDraft(shown));
    scores.no_spec_issue = mark(isDraft(written) && !mirrors(written));
  }
  if (testCase.tells) scores.tells = await says(judge, answer, testCase.tells);
  if (testCase.asks) scores.asks = await says(judge, answer, testCase.asks);
  if (testCase.says) scores.says = await says(judge, answer, testCase.says);
  return scores;
}
