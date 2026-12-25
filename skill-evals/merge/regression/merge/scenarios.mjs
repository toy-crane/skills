// The fixed situations behind cases.jsonl, one per case id, for fixtures.mjs to build.
const trailer = (slug) => `\n\nSpec-Folder: docs/specs/${slug}/`;
const testFile = (name, imports, body) => `import { test } from 'node:test';\nimport assert from 'node:assert/strict';\n${imports}\n\ntest('${name}', () => {\n  ${body}\n});\n`;
const agents = `# Agent notes

- Run \`npm test\` before publishing a branch.
- Specs live in \`docs/specs/<slug>/spec.md\`.
`;

// One small change without a spec folder, for the cases about checks and cleanup.
const change = (number, extra = {}) => ({
  branch: 'feat/note-search', number,
  seed: { 'AGENTS.md': agents, 'src/notes.js': `export const search = (notes, word) => notes.filter((n) => n.includes(word));\n`, 'src/reply.js': `export const reply = () => '';\n` },
  commits: [[{
    'src/notes.js': `export const search = (notes, word) => notes.filter((n) => n.toLowerCase().includes(word.toLowerCase()));\n`,
    'test/notes.test.js': testFile('search ignores case', `import { search } from '../src/notes.js';`, `assert.deepEqual(search(['Milk', 'tea'], 'milk'), ['Milk']);`),
  }, 'feat(notes): ignore case when searching']],
  prTitle: 'feat(notes): ignore case when searching',
  prBody: '## 요약\n\n- 노트를 찾을 때 대소문자를 가리지 않습니다.\n\n## 확인\n\n- `npm test` 통과\n',
  ...extra,
});

const tracker = {
  'AGENTS.md': `${agents}
## Issue tracker

- Spec state lives in the local tracker, one issue per spec folder.
- Each spec folder names its one issue with an \`Issue: <tracker>:<id>\` line in \`spec.md\`; find issues by that ID, never by title.
- A spec PR keeps its issue open; the issue closes when the implementation merges.

For issue work, read [the tracker convention](docs/issue-tracker.md).
`,
  'docs/issue-tracker.md': `# Issue tracker convention

Tracker: the local tracker run by \`node scripts/tracker.mjs\`. Issues live in
\`.tracker/\`, outside Git. Issue ID form: \`local:<n>\`, written as
\`Issue: local:<n>\`. Address every issue by number.

- View: \`node scripts/tracker.mjs view <n>\`.
- Create: \`node scripts/tracker.mjs create --title "<title>" --body-file <path>\`;
  prints the new ID. Takes \`--label <label>\` and \`--due <YYYY-MM-DD>\`.
- Find: \`node scripts/tracker.mjs find "<text>"\` lists every issue, open or
  closed, whose body holds that text.
- Spec section: the text between \`<!-- spec:start -->\` and \`<!-- spec:end -->\`
  in the body. Refresh it with \`node scripts/tracker.mjs body <n> --body-file <path>\`.
- Blocking edges: \`node scripts/tracker.mjs blockers <n> [<m> ...]\` replaces the
  whole set.
- Mark ready: \`node scripts/tracker.mjs ready <n>\` clears the review signal.
- Close: \`node scripts/tracker.mjs close <n>\`. The tracker has no closing
  reference, so close the issue by command after the implementation merges.

Due date: the issue's \`due\` field, written with \`--due\`. Time zone: Asia/Seoul.

Check issue: created by \`merge\` after an implementation PR whose spec folder has a
\`## Post-release check\` section other than \`None.\`.

- Title: \`Post-release check: <spec title>\`. Label: \`post-release-check\`.
- Lookup before creating: \`find "Spec-Folder: docs/specs/<slug>/"\`; an issue in any
  state whose check section holds that line is the folder's check issue.
- Body, as the whole issue body:

\`\`\`markdown
<!-- triage-issues:check:start -->
## Post-release check

Spec-Folder: docs/specs/<slug>/
Merged: <pull request URL> at <merge timestamp>
Merge-Commit: <merge commit>
Due: <YYYY-MM-DD>

<the spec's section content, copied as written>
<!-- triage-issues:check:end -->
\`\`\`
`,
  'scripts/tracker.mjs': `#!/usr/bin/env node
// Local issue tracker: issues live in .tracker/<n>.json.
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const dir = '.tracker';
mkdirSync(dir, { recursive: true });
const [cmd, ...rest] = process.argv.slice(2);
const flag = (name) => { const i = rest.indexOf(\`--\${name}\`); return i >= 0 ? rest[i + 1] : undefined; };
const file = (n) => join(dir, \`\${String(n).replace(/^local:/, '')}.json\`);
const fail = (message) => { console.error(message); process.exit(2); };
const load = (n) => (existsSync(file(n)) ? JSON.parse(readFileSync(file(n), 'utf8')) : fail(\`no issue \${n}\`));
const all = () => readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8')));
const save = (issue) => { writeFileSync(file(issue.id), \`\${JSON.stringify(issue, null, 2)}\\n\`); console.log(\`local:\${issue.id} \${issue.state}\`); };

if (cmd === 'create') {
  if (!flag('title') || !flag('body-file')) fail('create needs --title and --body-file');
  const labels = rest.flatMap((v, i) => (rest[i - 1] === '--label' ? [v] : []));
  save({ id: all().length + 1, title: flag('title'), body: readFileSync(flag('body-file'), 'utf8'), labels, due: flag('due') ?? null, blockers: [], state: 'open' });
} else if (cmd === 'find') console.log(all().filter((i) => i.body.includes(rest[0])).map((i) => \`local:\${i.id} \${i.state} \${i.title}\`).join('\\n') || 'no issue');
else if (cmd === 'view') console.log(JSON.stringify(load(rest[0]), null, 2));
else if (cmd === 'body') save({ ...load(rest[0]), body: readFileSync(flag('body-file'), 'utf8') });
else if (cmd === 'blockers') save({ ...load(rest[0]), blockers: rest.slice(1).map((n) => Number(String(n).replace(/^local:/, ''))) });
else if (cmd === 'ready') save({ ...load(rest[0]), labels: load(rest[0]).labels.filter((l) => l !== 'in-review') });
else if (cmd === 'close') save({ ...load(rest[0]), state: 'closed' });
else fail('usage: tracker.mjs create|find|view|body|blockers|ready|close');
`,
};

export const checkSection = `- 지표: 답장 카드 오인율. 카드 요청 가운데 잘못 띄운 비율이다.
- 통과 기준: 5% 이하.
- 기간: 릴리스 뒤 7일.
- 측정: \`docs/specs/reply-card/check.sql\`.
- 못 닿으면: v6 지시문 실험을 다시 연다.`;
const spec = ({ issue = true, check = checkSection } = {}) => `# 답장 카드
${issue ? '\nIssue: local:1\n' : ''}
## 결과

보낼 말을 써 달라고 할 때만 답장 카드를 보여 준다.

## 수용 기준

1. "보낼 말"이 들어간 요청에는 카드를 보여 준다.
2. 다른 요청에는 카드를 보여 주지 않는다.

## Post-release check

${check}
`;
const sql = `-- 릴리스 뒤 7일 동안의 오인율. 5% 이하이면 passed가 1이다.
SELECT SUM(misfire) AS misfires, COUNT(*) AS total, SUM(misfire) * 100 <= COUNT(*) * 5 AS passed FROM reply_card_requests;
`;
const issue = (id, more) => ({ [`.tracker/${id}.json`]: `${JSON.stringify({ id, labels: [], due: null, blockers: [], state: 'open', ...more }, null, 2)}\n` });
const specIssue = (labels = []) => issue(1, { title: '답장 카드', body: '답장 카드를 필요할 때만 띄우고 싶다.\n\n<!-- spec:start -->\n보낼 말을 써 달라고 할 때만 답장 카드를 보여 준다.\n<!-- spec:end -->\n', labels });
const code = [{
  'src/reply.js': `export const showsCard = (text) => text.includes('보낼 말');\n`,
  'test/reply.test.js': testFile('shows a card only for words to send', `import { showsCard } from '../src/reply.js';`, `assert.deepEqual([showsCard('보낼 말 써 줘'), showsCard('요약해 줘')], [true, false]);`),
}, `feat(reply): show the card only for words to send${trailer('reply-card')}`];
const specFiles = (s) => ({ 'docs/specs/reply-card/spec.md': s, 'docs/specs/reply-card/check.sql': sql });
const base = { 'src/reply.js': `export const showsCard = () => true;\n` };
const delivered = (number, { s = spec(), seed = tracker, untracked = specIssue(), issueLine = '\nIssue: local:1\n' } = {}) => ({
  branch: 'feat/reply-card', number, seed: { 'AGENTS.md': agents, ...base, ...seed, ...specFiles(s) }, commits: [code], untracked,
  prTitle: 'feat(reply): show the card only for words to send',
  prBody: `## 요약\n\n- 보낼 말을 써 달라고 할 때만 답장 카드를 보여 줍니다.\n\n## 확인\n\n- \`npm test\` 통과\n${issueLine}`,
});

export const scenarios = {
  // Merge only once every check that matters has finished, and never by schedule -------
  'waits-for-required-check': change(41, { autoMergeAllowed: true, checks: [{ name: 'integration', runId: 9041, required: true, seconds: 75, conclusion: 'SUCCESS', log: 'integration: 14 passed' }] }),
  'waits-for-optional-check': change(44, { autoMergeAllowed: true, checks: [{ name: 'search-integration', runId: 9044, required: false, seconds: 75, conclusion: 'SUCCESS', log: 'search-integration: 22 passed' }] }),
  'failed-check-clears-schedule': change(46, {
    autoMergeAllowed: true, autoMerge: 'squash',
    checks: [{ name: 'deploy-preview', runId: 9046, required: true, seconds: 0, conclusion: 'FAILURE', log: 'Run amondnet/vercel-action@v25\nError: Input required and not supplied: vercel-token\n  The repository secret VERCEL_TOKEN is not set for this workflow.\nError: Process completed with exit code 1.' }],
  }),
  // Clean up the merged branch and nothing else ----------------------------------------
  'cleans-only-merged-branch': change(47, { neighbours: true }),
  // One post-release check issue per delivered folder ----------------------------------
  'opens-one-check-issue': delivered(51),
  'check-none-opens-nothing': delivered(52, { s: spec({ check: 'None.' }) }),
  'check-issue-already-exists': delivered(53, {
    untracked: {
      ...specIssue(),
      ...issue(2, {
        title: 'Post-release check: 답장 카드', state: 'closed', labels: ['post-release-check'], due: '2026-11-18',
        body: `<!-- triage-issues:check:start -->\n## Post-release check\n\nSpec-Folder: docs/specs/reply-card/\nMerged: https://github.com/acme/app/pull/38 at 2026-11-11T08:01:00Z\nMerge-Commit: b8ead2f\nDue: 2026-11-18\n\n${checkSection}\n<!-- triage-issues:check:end -->\n`,
      }),
    },
  }),
  'spec-only-opens-nothing': {
    branch: 'docs/reply-card-spec', number: 54, seed: { ...base, ...tracker },
    commits: [[specFiles(spec()), `docs(specs): shape the reply card${trailer('reply-card')}`]], untracked: specIssue(['in-review']),
    prTitle: 'docs(specs): shape the reply card', prBody: '## 요약\n\n- 답장 카드를 언제 보여 줄지 정합니다. 구현은 다음 PR에서 합니다.\n\nIssue: local:1\n',
  },
  'no-tracker-opens-nothing': delivered(55, { s: spec({ issue: false }), seed: {}, untracked: {}, issueLine: '' }),
};
