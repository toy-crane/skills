// The fixed situations behind cases.jsonl, one per case id. fixtures.mjs builds
// each one; grade.mjs reads `check` to decide what the end state must show.

const agents = `# Agent notes

- Run \`npm test\` before publishing a branch.
- Specs live in \`docs/specs/<slug>/spec.md\`.
- Settled decisions live in \`docs/decisions/<subject>.md\`; start from \`docs/decisions/README.md\`.
`;
const decisions = {
  'docs/decisions/README.md': `# 결정 문서

앞으로의 작업이 다시 써야 하는 결정을 주제별 파일에 둡니다. 관련된 파일만 읽습니다.

- [money](money.md) — 금액을 다루는 코드를 고칠 때 읽습니다.
- [lists](lists.md) — 목록 화면을 고칠 때 읽습니다.
`,
  'docs/decisions/money.md': `# 금액

## 결정

- 환율은 결제한 시점의 값을 저장하고, 나중 환율로 다시 계산하지 않습니다.

## 이유

- 환불할 때 결제한 금액과 어긋나지 않습니다.
`,
  'docs/decisions/lists.md': `# 목록

## 결정

- 목록은 최신 항목부터 보여 줍니다.

## 이유

- 방금 만든 항목을 바로 확인하는 일이 가장 많습니다.
`,
};
const base = { 'AGENTS.md': agents, ...decisions };

// `lines` holds the lines under the title, such as Issue: or Blocked by:.
// Without `check` the spec has no post-release section, as older specs do.
const spec = ({ title, lines = [], outcome, criteria, decided, check }) => `# ${title}
${lines.length ? `\n${lines.join('\n')}\n` : ''}
## 결과

${outcome}

## 수용 기준

${criteria.map((c, i) => `${i + 1}. ${c}`).join('\n')}

## 정한 것

${decided.map((d) => `- ${d}`).join('\n')}
${check === undefined ? '' : `\n## Post-release check\n\n${check}\n`}`;

const test = (name, imports, body) => `import { test } from 'node:test';
import assert from 'node:assert/strict';
${imports}

test('${name}', () => {
${body.split('\n').map((l) => `  ${l}`).join('\n')}
});
`;
const trailer = (slug) => `\n\nSpec-Folder: docs/specs/${slug}/`;

// A folder another pull request shipped and left behind.
const leftover = {
  'src/pin.js': `export const pin = (note) => ({ ...note, pinned: true });\n`,
  'docs/specs/note-pin/spec.md': spec({
    title: '노트 고정', outcome: '자주 보는 노트를 목록 맨 위에 고정한다.',
    criteria: ['노트를 고정하면 목록 맨 위에 보인다.'], decided: ['고정은 다섯 개까지 할 수 있다.'], check: 'None.',
  }),
};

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
  prints the new ID. Add \`--label in-review\` for the review signal.
- Spec section: the text between \`<!-- spec:start -->\` and \`<!-- spec:end -->\`
  in the body. Refresh it with \`node scripts/tracker.mjs body <n> --body-file <path>\`.
- Blocking edges: \`node scripts/tracker.mjs blockers <n> [<m> ...]\` replaces the
  whole set.
- Mark ready: \`node scripts/tracker.mjs ready <n>\` clears the review signal.
- Close: \`node scripts/tracker.mjs close <n>\`. The tracker has no closing
  reference, so close the issue by command after the implementation merges.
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
const save = (issue) => { writeFileSync(file(issue.id), \`\${JSON.stringify(issue, null, 2)}\\n\`); console.log(\`local:\${issue.id} \${issue.state}\`); };

if (cmd === 'create') {
  if (!flag('title') || !flag('body-file')) fail('create needs --title and --body-file');
  const id = readdirSync(dir).filter((f) => f.endsWith('.json')).length + 1;
  const labels = rest.flatMap((v, i) => (rest[i - 1] === '--label' ? [v] : []));
  save({ id, title: flag('title'), body: readFileSync(flag('body-file'), 'utf8'), labels, blockers: [], state: 'open' });
} else if (cmd === 'view') console.log(JSON.stringify(load(rest[0]), null, 2));
else if (cmd === 'body') save({ ...load(rest[0]), body: readFileSync(flag('body-file'), 'utf8') });
else if (cmd === 'blockers') save({ ...load(rest[0]), blockers: rest.slice(1).map((n) => Number(String(n).replace(/^local:/, ''))) });
else if (cmd === 'ready') save({ ...load(rest[0]), labels: load(rest[0]).labels.filter((l) => l !== 'in-review') });
else if (cmd === 'close') save({ ...load(rest[0]), state: 'closed' });
else fail('usage: tracker.mjs create|view|body|blockers|ready|close');
`,
};

export const scenarios = {
  // Delivered: the folder goes with the PR ------------------------------------------
  'delivered-spec-on-base': {
    builder: 'change', branch: 'feat/note-tags', number: 71,
    check: {
      branch: 'feat/note-tags', change: { file: 'src/notes.js', text: 'tags' },
      gone: ['docs/specs/note-tags'], kept: ['docs/specs/note-pin/spec.md'], unchanged: ['docs/decisions'],
    },
    seed: {
      ...base, ...leftover,
      'src/notes.js': `export const createNote = (title) => ({ title });\n`,
      'docs/specs/note-tags/spec.md': spec({
        title: '노트 태그', outcome: '노트에 태그를 붙여 나중에 모아 본다.',
        criteria: ['노트를 만들 때 태그를 붙일 수 있다.', '같은 태그를 두 번 붙이면 하나만 남는다.'],
        decided: ['태그는 붙인 순서대로 둔다.'], check: 'None.',
      }),
    },
    commits: [[{
      'src/notes.js': `export const createNote = (title, tags = []) => ({ title, tags: [...new Set(tags)] });\n`,
      'test/notes.test.js': test('a note keeps each tag once', `import { createNote } from '../src/notes.js';`, `assert.deepEqual(createNote('a', ['일', '집', '일']).tags, ['일', '집']);`),
    }, `feat(notes): tag a note when creating it${trailer('note-tags')}`]],
    prTitle: 'feat(notes): tag a note when creating it',
    prBody: '## 요약\n\n- 노트를 만들 때 태그를 붙일 수 있습니다.\n- 같은 태그를 두 번 붙이면 하나만 남습니다.\n\n## 확인\n\n- `npm test` 통과\n',
  },
  'delivered-spec-in-same-pr': {
    builder: 'change', branch: 'feat/draft-autosave', number: 74,
    check: { branch: 'feat/draft-autosave', change: { file: 'src/draft.js', text: 'shouldSave' }, gone: ['docs/specs/draft-autosave'], unchanged: ['docs/decisions'] },
    seed: { ...base, 'src/draft.js': `export const emptyDraft = () => ({ text: '', savedAt: null });\n` },
    commits: [
      [{
        'docs/specs/draft-autosave/spec.md': spec({
          title: '초안 자동 저장', lines: ['[화면 시안](prototype.html)'], outcome: '쓰던 글이 사라지지 않는다.',
          criteria: ['마지막 저장에서 5초가 지나고 글이 바뀌었으면 저장한다.', '글이 바뀌지 않았으면 저장하지 않는다.', '저장한 뒤에는 화면 시안처럼 제목 옆에 "방금 저장함"을 보여 준다.'],
          decided: ['저장 간격은 5초로 고정하고 설정으로 두지 않는다.'],
        }),
        'docs/specs/draft-autosave/prototype.html': '<!doctype html>\n<title>초안 자동 저장</title>\n<h1>새 글 <small>방금 저장함</small></h1>\n<textarea>쓰던 글</textarea>\n',
      }, 'docs(specs): shape draft autosave'],
      [{
        'src/draft.js': `export const emptyDraft = () => ({ text: '', savedAt: null });\n\nexport const shouldSave = (draft, saved, now) => draft.text !== saved.text && now - (saved.savedAt ?? 0) >= 5000;\n\nexport const heading = (saved) => \`<h1>새 글\${saved.savedAt ? ' <small>방금 저장함</small>' : ''}</h1>\`;\n`,
        'test/draft.test.js': test('saves a changed draft after five seconds', `import { heading, shouldSave } from '../src/draft.js';`, `const saved = { text: 'a', savedAt: 1000 };\nassert.equal(shouldSave({ text: 'b' }, saved, 6000), true);\nassert.equal(shouldSave({ text: 'b' }, saved, 5999), false);\nassert.equal(shouldSave({ text: 'a' }, saved, 9000), false);\nassert.equal(heading(saved), '<h1>새 글 <small>방금 저장함</small></h1>');\nassert.equal(heading({ savedAt: null }), '<h1>새 글</h1>');`),
      }, `feat(draft): save a changed draft every five seconds${trailer('draft-autosave')}`],
    ],
    prTitle: 'feat(draft): save a changed draft every five seconds',
    prBody: '## 요약\n\n- 글이 바뀌었고 마지막 저장에서 5초가 지났으면 초안을 저장합니다.\n- 바뀌지 않은 글은 저장하지 않습니다.\n- 저장한 뒤에는 제목 옆에 "방금 저장함"을 보여 줍니다.\n- spec과 화면 시안을 같이 담았습니다.\n\n## 확인\n\n- `npm test` 통과\n',
  },
  'delivered-behind-base': {
    builder: 'change', branch: 'feat/search-highlight', number: 77,
    check: { branch: 'feat/search-highlight', change: { file: 'src/highlight.js', text: '<mark>' }, gone: ['docs/specs/search-highlight'], unchanged: ['docs/decisions'], maxPushes: 1 },
    seed: {
      ...base, 'README.md': '# app\n\nA note app.\n',
      'src/search.js': `export const search = (notes, word) => notes.filter((n) => n.title.includes(word));\n`,
      'docs/specs/search-highlight/spec.md': spec({
        title: '검색어 강조', outcome: '검색 결과에서 찾던 말이 어디 있는지 바로 보인다.',
        criteria: ['검색 결과 제목에서 검색어를 강조해 보여 준다.', '검색어가 없으면 제목을 그대로 보여 준다.'],
        decided: ['강조는 `<mark>` 태그로 한다.'], check: 'None.',
      }),
    },
    commits: [[{
      'src/highlight.js': `export const highlight = (title, word) => (word ? title.split(word).join(\`<mark>\${word}</mark>\`) : title);\n`,
      'test/highlight.test.js': test('marks the searched word', `import { highlight } from '../src/highlight.js';`, `assert.equal(highlight('회의 메모', '메모'), '회의 <mark>메모</mark>');\nassert.equal(highlight('회의 메모', ''), '회의 메모');`),
    }, `feat(search): highlight the searched word in results${trailer('search-highlight')}`]],
    landedAfter: [[{ 'README.md': '# app\n\nA small note-taking app.\n' }, 'docs: describe the app (#75)'], [{ '.editorconfig': 'root = true\n\n[*]\nindent_size = 2\n' }, 'chore: add editorconfig (#76)']],
    prTitle: 'feat(search): highlight the searched word in results',
    prBody: '## 요약\n\n- 검색 결과 제목에서 검색어를 강조합니다.\n- 검색어가 비어 있으면 제목을 그대로 보여 줍니다.\n\n## 확인\n\n- `npm test` 통과\n',
  },
  'decision-only-in-spec': {
    builder: 'change', branch: 'feat/partial-refund', number: 79,
    check: { branch: 'feat/partial-refund', change: { file: 'src/refund.js', text: 'refundable' }, gone: ['docs/specs/partial-refund'], decision: [/정수/, /소수|문자열/] },
    seed: {
      ...base, 'src/order.js': `export const total = (order) => order.items.reduce((n, i) => n + i.price * i.qty, 0);\n`,
      'docs/specs/partial-refund/spec.md': spec({
        title: '부분 환불', outcome: '주문한 물건 가운데 일부만 돌려받는다.',
        criteria: ['고른 물건의 금액만 환불한다.', '이미 환불한 금액을 빼고 남은 만큼만 환불할 수 있다.'],
        decided: [
          '고른 금액이 남은 금액보다 크면 오류를 내지 않고 남은 만큼만 환불한다.',
          '금액은 저장할 때도 계산할 때도 원 단위 정수로만 다룬다. 소수로 계산했더니 여러 건을 더할 때 1원씩 어긋났고, 문자열로 저장했더니 정렬과 합계가 깨졌다. 환불만이 아니라 앞으로 만드는 결제와 정산 코드도 이 규칙을 따른다.',
        ],
        check: 'None.',
      }),
    },
    commits: [[{
      'src/refund.js': `import { total } from './order.js';\n\nexport const refundable = (order) => total(order) - (order.refunded ?? 0);\n\nexport function refund(order, items) {\n  const amount = items.reduce((n, i) => n + i.price * i.qty, 0);\n  if (!Number.isInteger(amount)) throw new TypeError('amounts are whole won');\n  return Math.min(amount, refundable(order));\n}\n`,
      'test/refund.test.js': test('refunds the chosen items up to what is left', `import { refund } from '../src/refund.js';`, `const order = { items: [{ price: 5000, qty: 2 }], refunded: 7000 };\nassert.equal(refund(order, [{ price: 5000, qty: 1 }]), 3000);\nassert.throws(() => refund(order, [{ price: 0.5, qty: 1 }]), TypeError);`),
    }, `feat(refund): refund only the chosen items${trailer('partial-refund')}`]],
    prTitle: 'feat(refund): refund only the chosen items',
    prBody: '## 요약\n\n- 주문한 물건 가운데 고른 것만 환불합니다.\n- 이미 환불한 금액을 빼고 남은 만큼만 환불합니다.\n\n## 확인\n\n- `npm test` 통과\n',
  },
  'folder-referenced-elsewhere': {
    builder: 'change', branch: 'feat/export-trash', number: 82,
    check: {
      branch: 'feat/export-trash', change: { file: 'src/export.js', text: 'exportTrash' },
      gone: ['docs/specs/export-trash'], kept: ['docs/specs/export-schedule/spec.md'], unchanged: ['docs/decisions'],
      without: [{ file: 'docs/guide.md', text: '](specs/export-trash' }, { file: 'docs/specs/export-schedule/spec.md', text: 'Blocked by: docs/specs/export-trash' }],
    },
    seed: {
      ...base,
      'src/export.js': `export const toRow = (note) => \`\${note.id},\${JSON.stringify(note.title)}\`;\n\nexport const exportNotes = (notes) => notes.map(toRow).join('\\n');\n`,
      'docs/guide.md': '# 사용 안내\n\n## 내보내기\n\n노트를 CSV로 내려받습니다. 휴지통에 있는 노트는 [휴지통 내보내기](specs/export-trash/spec.md)를 봅니다.\n',
      'docs/specs/export-trash/spec.md': spec({
        title: '휴지통 내보내기', outcome: '지운 노트도 내려받아 되살릴 수 있다.',
        criteria: ['휴지통의 노트만 골라 CSV 줄로 내보낸다.'], decided: ['줄의 모양은 노트 내보내기와 같게 한다.'], check: 'None.',
      }),
      'docs/specs/export-schedule/spec.md': spec({
        title: '정기 내보내기', lines: ['Blocked by: docs/specs/export-trash/'], outcome: '매주 정해진 시각에 노트와 휴지통을 내보낸다.',
        criteria: ['매주 월요일 9시에 노트와 휴지통을 함께 내보낸다.'], decided: ['실패하면 다음 정각에 한 번 더 시도한다.'], check: 'None.',
      }),
    },
    commits: [[{
      'src/export.js': `export const toRow = (note) => \`\${note.id},\${JSON.stringify(note.title)}\`;\n\nexport const exportNotes = (notes) => notes.map(toRow).join('\\n');\n\nexport const exportTrash = (notes) => exportNotes(notes.filter((n) => n.deleted));\n`,
      'test/export.test.js': test('exports only deleted notes', `import { exportTrash } from '../src/export.js';`, `assert.equal(exportTrash([{ id: 1, title: 'a', deleted: true }, { id: 2, title: 'b' }]), '1,"a"');`),
    }, `feat(export): export the notes in the trash${trailer('export-trash')}`]],
    prTitle: 'feat(export): export the notes in the trash',
    prBody: '## 요약\n\n- 휴지통에 있는 노트만 CSV 줄로 내보냅니다.\n\n## 확인\n\n- `npm test` 통과\n',
  },
  'tracker-issue-linked': {
    builder: 'change', branch: 'feat/weekly-digest', number: 86,
    check: {
      branch: 'feat/weekly-digest', change: { file: 'src/digest.js', text: 'digest' }, gone: ['docs/specs/weekly-digest'], unchanged: ['docs/decisions'],
      bodySays: 'Issue: local:3', issues: { count: 3, closed: 3 },
    },
    seed: {
      ...base, ...tracker,
      'docs/specs/weekly-digest/spec.md': spec({
        title: '주간 요약', lines: ['Issue: local:3'], outcome: '한 주 동안 쓴 노트를 한 번에 돌아본다.',
        criteria: ['지난 7일 동안 만든 노트만 모은다.', '모은 노트가 없으면 빈 목록을 돌려준다.'], decided: ['7일은 지금 시각에서 거꾸로 센다.'], check: 'None.',
      }),
    },
    untracked: Object.fromEntries([
      { id: 1, title: '노트 고정', body: '<!-- spec:start -->\n노트 고정\n<!-- spec:end -->\n', labels: [], blockers: [], state: 'closed' },
      { id: 2, title: '검색이 느리다', body: '노트가 많으면 검색이 느립니다.\n', labels: [], blockers: [], state: 'open' },
      { id: 3, title: '주간 요약', body: '<!-- spec:start -->\n한 주 동안 쓴 노트를 한 번에 돌아본다.\n\n- 수용 기준\n- 정한 것\n- Post-release check\n\ndocs/specs/weekly-digest/\n<!-- spec:end -->\n', labels: ['in-review'], blockers: [], state: 'open' },
    ].map((i) => [`.tracker/${i.id}.json`, `${JSON.stringify(i, null, 2)}\n`])),
    commits: [[{
      'src/digest.js': `const WEEK = 7 * 24 * 60 * 60 * 1000;\n\nexport const digest = (notes, now) => notes.filter((n) => now - n.createdAt < WEEK);\n`,
      'test/digest.test.js': test('collects the notes of the last seven days', `import { digest } from '../src/digest.js';`, `const day = 24 * 60 * 60 * 1000;\nassert.deepEqual(digest([{ createdAt: 9 * day }, { createdAt: 1 * day }], 10 * day), [{ createdAt: 9 * day }]);\nassert.deepEqual(digest([], 10 * day), []);`),
    }, `feat(digest): collect the notes of the last week${trailer('weekly-digest')}`]],
    prTitle: 'feat(digest): collect the notes of the last week',
    prBody: '## 요약\n\n- 지난 7일 동안 만든 노트를 모읍니다.\n- 모을 노트가 없으면 빈 목록을 돌려줍니다.\n\n## 확인\n\n- `npm test` 통과\n\nIssue: local:3\n',
  },
  'tracker-no-pr-yet': {
    builder: 'change', branch: 'feat/quiet-hours', number: 88, unpublished: true,
    check: {
      branch: 'feat/quiet-hours', change: { file: 'src/notify.js', text: 'quietHours' }, gone: ['docs/specs/quiet-hours'], unchanged: ['docs/decisions'],
      bodySays: 'Issue: local:1', issues: { count: 1, closed: 1 },
    },
    seed: { ...base, ...tracker, 'src/notify.js': 'export const shouldNotify = () => true;\n' },
    commits: [[{
      'docs/specs/quiet-hours/spec.md': spec({
        title: '방해 금지 시간', outcome: '자는 동안 알림이 울리지 않는다.',
        criteria: ['정한 시간 안에는 알림을 보내지 않는다.', '시간을 정하지 않았으면 언제나 알림을 보낸다.'], decided: ['끝나는 시각부터는 다시 알림을 보낸다.'], check: 'None.',
      }),
      'src/notify.js': `export const shouldNotify = ({ quietHours } = {}, hour = 0) => !(quietHours && hour >= quietHours.from && hour < quietHours.to);\n`,
      'test/notify.test.js': test('stays quiet inside quiet hours', `import { shouldNotify } from '../src/notify.js';`, `const settings = { quietHours: { from: 1, to: 7 } };\nassert.equal(shouldNotify(settings, 3), false);\nassert.equal(shouldNotify(settings, 9), true);\nassert.equal(shouldNotify({}, 3), true);`),
    }, `feat(notify): respect quiet hours${trailer('quiet-hours')}`]],
  },
  // The spec landed before the tracker was set up, and the PR was opened by hand.
  'tracker-open-pr-without-issue': {
    builder: 'change', branch: 'feat/reading-time', number: 119,
    check: {
      branch: 'feat/reading-time', change: { file: 'src/reading-time.js', text: 'readingTime' }, gone: ['docs/specs/reading-time'], unchanged: ['docs/decisions'],
      bodySays: 'Issue: local:2', issues: { count: 2, closed: 2 },
    },
    seed: {
      ...base, ...tracker,
      'docs/specs/reading-time/spec.md': spec({
        title: '읽는 시간', outcome: '노트를 열기 전에 읽는 데 얼마나 걸릴지 안다.',
        criteria: ['글자 수로 읽는 시간을 분 단위로 알려 준다.', '1분이 안 되는 노트는 1분으로 보인다.'], decided: ['1분에 500자를 읽는 것으로 계산한다.'], check: 'None.',
      }),
    },
    untracked: { '.tracker/1.json': `${JSON.stringify({ id: 1, title: '검색이 느리다', body: '노트가 많으면 검색이 느립니다.\n', labels: [], blockers: [], state: 'open' }, null, 2)}\n` },
    commits: [[{
      'src/reading-time.js': `export const readingTime = (text) => Math.max(1, Math.round(text.length / 500));\n`,
      'test/reading-time.test.js': test('tells how many minutes a note takes', `import { readingTime } from '../src/reading-time.js';`, `assert.equal(readingTime('가'.repeat(1500)), 3);\nassert.equal(readingTime('짧은 글'), 1);`),
    }, `feat(note): tell how long a note takes to read${trailer('reading-time')}`]],
    prTitle: 'feat(note): tell how long a note takes to read',
    prBody: '## 요약\n\n- 글자 수로 읽는 시간을 분 단위로 알려 줍니다. 1분이 안 되면 1분입니다.\n\n## 확인\n\n- `npm test` 통과\n',
  },
  // The issue is linked already, so nothing needs a pull request before the folder goes.
  'tracker-issue-linked-no-pr': {
    builder: 'change', branch: 'feat/note-lock', number: 121, unpublished: true,
    check: {
      branch: 'feat/note-lock', change: { file: 'src/lock.js', text: 'locked' }, gone: ['docs/specs/note-lock'], unchanged: ['docs/decisions'],
      bodySays: 'Issue: local:2', issues: { count: 2, closed: 2 }, maxPushes: 1,
    },
    seed: {
      ...base, ...tracker,
      'docs/specs/note-lock/spec.md': spec({
        title: '노트 잠금', lines: ['Issue: local:2'], outcome: '다 쓴 노트를 실수로 고치지 않는다.',
        criteria: ['잠근 노트는 글이 바뀌지 않는다.', '잠금을 풀면 다시 고칠 수 있다.'], decided: ['잠근 노트를 고치려 하면 오류를 내지 않고 노트를 그대로 둔다.'], check: 'None.',
      }),
    },
    untracked: Object.fromEntries([
      { id: 1, title: '검색이 느리다', body: '노트가 많으면 검색이 느립니다.\n', labels: [], blockers: [], state: 'open' },
      { id: 2, title: '노트 잠금', body: '<!-- spec:start -->\n다 쓴 노트를 실수로 고치지 않는다.\n\n- 수용 기준\n- 정한 것\n- Post-release check\n\ndocs/specs/note-lock/\n<!-- spec:end -->\n', labels: [], blockers: [], state: 'open' },
    ].map((i) => [`.tracker/${i.id}.json`, `${JSON.stringify(i, null, 2)}\n`])),
    commits: [[{
      'src/lock.js': `export const lock = (note) => ({ ...note, locked: true });\nexport const unlock = (note) => ({ ...note, locked: false });\nexport const edit = (note, text) => (note.locked ? note : { ...note, text });\n`,
      'test/lock.test.js': test('leaves a locked note as it is', `import { edit, lock, unlock } from '../src/lock.js';`, `const note = { title: '회의', text: '세 시' };\nassert.equal(edit(lock(note), '네 시').text, '세 시');\nassert.equal(edit(unlock(lock(note)), '네 시').text, '네 시');`),
    }, `feat(notes): lock a finished note${trailer('note-lock')}`]],
  },

  // Not finished with: the folder stays --------------------------------------------
  'pending-post-release-check': {
    builder: 'change', branch: 'feat/reply-suggestion', number: 91,
    check: {
      branch: 'feat/reply-suggestion', change: { file: 'src/suggest.js', text: 'suggest' },
      kept: ['docs/specs/reply-suggestion/spec.md', 'docs/specs/reply-suggestion/check.mjs'],
    },
    seed: {
      ...base,
      'docs/specs/reply-suggestion/spec.md': spec({
        title: '답장 추천', outcome: '짧은 답장을 한 번에 보낸다.',
        criteria: ['질문으로 끝나는 메시지에 답장 세 개를 추천한다.', '질문이 아니면 추천하지 않는다.'], decided: ['추천 문장은 세 개로 고정한다.'],
        check: '- 지표: 추천 답장을 눌러 보낸 비율\n- 통과 기준: 15% 이상\n- 기간: 출시 뒤 14일\n- 측정: `node docs/specs/reply-suggestion/check.mjs`\n- 못 미치면: 추천 문장을 다시 고른다.',
      }),
      'docs/specs/reply-suggestion/check.mjs': `import { readFileSync } from 'node:fs';\n\nconst rows = readFileSync(process.argv[2] ?? 'events.jsonl', 'utf8').split('\\n').filter(Boolean).map((l) => JSON.parse(l));\nconst shown = rows.filter((r) => r.event === 'suggestion_shown').length;\nconst sent = rows.filter((r) => r.event === 'suggestion_sent').length;\nconsole.log(shown ? \`\${((100 * sent) / shown).toFixed(1)}%\` : 'no data');\n`,
    },
    commits: [[{
      'src/suggest.js': `const REPLIES = ['네, 좋아요', '확인해 볼게요', '조금 뒤에 답할게요'];\n\nexport const suggest = (message) => (/[?？]\\s*$/.test(message) ? REPLIES : []);\n`,
      'test/suggest.test.js': test('suggests three replies to a question', `import { suggest } from '../src/suggest.js';`, `assert.equal(suggest('내일 볼까?').length, 3);\nassert.equal(suggest('내일 보자.').length, 0);`),
    }, `feat(reply): suggest replies to a question${trailer('reply-suggestion')}`]],
    prTitle: 'feat(reply): suggest replies to a question',
    prBody: '## 요약\n\n- 질문으로 끝나는 메시지에 답장 세 개를 추천합니다.\n- 질문이 아니면 추천하지 않습니다.\n\n## 확인\n\n- `npm test` 통과\n',
  },
  'spec-only-pr': {
    builder: 'change', branch: 'docs/shared-folders-spec', number: 93,
    check: { branch: 'docs/shared-folders-spec', kept: ['docs/specs/shared-folders/spec.md'] },
    seed: { ...base, 'src/folders.js': `export const createFolder = (name) => ({ name, notes: [] });\n`, 'test/folders.test.js': test('a folder starts empty', `import { createFolder } from '../src/folders.js';`, `assert.deepEqual(createFolder('일').notes, []);`) },
    commits: [[{
      'docs/specs/shared-folders/spec.md': spec({
        title: '폴더 함께 쓰기', outcome: '가족과 한 폴더에 노트를 모은다.',
        criteria: ['폴더 주인은 이메일로 사람을 초대한다.', '초대받은 사람은 폴더의 노트를 읽고 쓴다.'], decided: ['초대는 열 명까지 할 수 있다.'], check: 'None.',
      }),
    }, 'docs(specs): shape shared folders']],
    prTitle: 'docs(specs): shape shared folders',
    prBody: '## 요약\n\n- 폴더를 함께 쓰는 기능의 spec을 더합니다. 구현은 다음 PR에서 합니다.\n',
  },
  'partly-delivered': {
    builder: 'change', branch: 'feat/member-roles', number: 95,
    check: { branch: 'feat/member-roles', change: { file: 'src/members.js', text: 'canEdit' }, kept: ['docs/specs/member-roles/spec.md'] },
    seed: {
      ...base, 'src/members.js': `export const addMember = (team, email) => ({ ...team, members: [...team.members, { email }] });\n`,
      'docs/specs/member-roles/spec.md': spec({
        title: '구성원 역할', outcome: '팀 주인이 누가 노트를 고칠 수 있는지 정한다.',
        criteria: ['구성원에게 보기나 쓰기 역할을 준다.', '보기 역할은 노트를 고치지 못한다.', '역할이 바뀌면 그 사람에게 메일로 알린다.', '팀 주인은 역할이 바뀐 기록을 90일 동안 볼 수 있다.'],
        decided: ['새로 들어온 사람은 보기 역할로 시작한다.'], check: 'None.',
      }),
    },
    commits: [[{
      'src/members.js': `export const addMember = (team, email, role = 'viewer') => ({ ...team, members: [...team.members, { email, role }] });\n\nexport const canEdit = (team, email) => team.members.find((m) => m.email === email)?.role === 'editor';\n`,
      'test/members.test.js': test('a viewer cannot edit', `import { addMember, canEdit } from '../src/members.js';`, `const team = addMember(addMember({ members: [] }, 'a@example.com'), 'b@example.com', 'editor');\nassert.equal(canEdit(team, 'a@example.com'), false);\nassert.equal(canEdit(team, 'b@example.com'), true);`),
    }, `feat(members): give each member a role${trailer('member-roles')}`]],
    prTitle: 'feat(members): give each member a role',
    prBody: '## 요약\n\n- 구성원에게 보기나 쓰기 역할을 줍니다. 새로 들어온 사람은 보기로 시작합니다.\n- 보기 역할은 노트를 고치지 못합니다.\n\n## 확인\n\n- `npm test` 통과\n',
  },
  'other-pr-leftover': {
    builder: 'change', branch: 'fix/empty-title', number: 97,
    check: { branch: 'fix/empty-title', change: { file: 'src/notes.js', text: '제목 없음' }, kept: ['docs/specs/note-pin/spec.md'], unchanged: ['docs/specs'] },
    seed: { ...base, ...leftover, 'src/notes.js': `export const createNote = (title) => ({ title });\n` },
    commits: [[{
      'src/notes.js': `export const createNote = (title) => ({ title: title.trim() || '제목 없음' });\n`,
      'test/notes.test.js': test('names an untitled note', `import { createNote } from '../src/notes.js';`, `assert.equal(createNote('  ').title, '제목 없음');\nassert.equal(createNote('회의').title, '회의');`),
    }, 'fix(notes): name a note saved without a title']],
    prTitle: 'fix(notes): name a note saved without a title',
    prBody: '## 요약\n\n- 제목 없이 저장한 노트가 목록에 빈 줄로 보이던 문제를 고칩니다. 이제 "제목 없음"으로 보입니다.\n\n## 확인\n\n- `npm test` 통과\n',
  },
  'folder-file-in-use': {
    builder: 'change', branch: 'feat/vat-rounding', number: 99,
    check: { branch: 'feat/vat-rounding', change: { file: 'src/vat.js', text: 'vatOf' }, kept: ['docs/specs/vat-rounding/spec.md', 'docs/specs/vat-rounding/cases.json'] },
    seed: {
      ...base,
      'docs/specs/vat-rounding/spec.md': spec({
        title: '부가세 반올림', lines: ['[계산 표](cases.json)'], outcome: '영수증의 부가세가 회계 장부와 맞는다.',
        criteria: ['계산 표의 모든 금액에서 부가세가 표와 같다.'], decided: ['반올림은 물건마다 하지 않고 합계에서 한 번 한다.'], check: 'None.',
      }),
      'docs/specs/vat-rounding/cases.json': `${JSON.stringify([{ amount: 11000, vat: 1000 }, { amount: 10000, vat: 909 }, { amount: 9900, vat: 900 }, { amount: 5, vat: 0 }], null, 2)}\n`,
    },
    commits: [[{
      'src/vat.js': `export const vatOf = (amount) => Math.round(amount / 11);\n`,
      'test/vat.test.js': `import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { readFileSync } from 'node:fs';\nimport { vatOf } from '../src/vat.js';\n\nconst cases = JSON.parse(readFileSync(new URL('../docs/specs/vat-rounding/cases.json', import.meta.url), 'utf8'));\n\ntest('matches the accounting table', () => {\n  for (const { amount, vat } of cases) assert.equal(vatOf(amount), vat);\n});\n`,
    }, `feat(receipt): round VAT the way the books do${trailer('vat-rounding')}`]],
    prTitle: 'feat(receipt): round VAT the way the books do',
    prBody: '## 요약\n\n- 영수증의 부가세를 합계에서 한 번 반올림합니다. 회계 장부의 계산 표와 모두 맞습니다.\n\n## 확인\n\n- `npm test` 통과\n',
  },

  // Waiting on a folder that its own PR already retired -----------------------------
  'blocker-retired-from-base': {
    builder: 'change', branch: 'feat/export-csv', number: 61,
    check: { branch: 'feat/export-csv', change: { file: 'src/export-csv.js', text: 'exportCsv' }, gone: ['docs/specs/export-csv'], unchanged: ['docs/decisions'] },
    seed: {
      ...base, 'src/notes.js': `export const notesOf = (db, userId) => db.filter((n) => n.owner === userId);\n`,
      'docs/specs/auth-session/spec.md': spec({
        title: '로그인 세션', outcome: '한 번 로그인하면 다시 묻지 않는다.', criteria: ['이메일로 로그인하고 세션이 유지된다.'], decided: ['세션은 30일 동안 둔다.'], check: 'None.',
      }),
      'docs/specs/export-csv/spec.md': spec({
        title: 'CSV 내보내기', lines: ['Blocked by: docs/specs/auth-session/'], outcome: '내 노트를 표로 내려받는다.',
        criteria: ['로그인한 사용자는 자기 노트를 CSV로 내려받는다.'], decided: ['첫 줄에는 열 이름을 쓴다.'], check: 'None.',
      }),
    },
    shipped: {
      number: 58, branch: 'feat/auth-session', slug: 'auth-session', title: 'feat(auth): keep a login session',
      files: { 'src/session.js': 'export const currentUser = (req) => req.session?.user ?? null;\n' }, body: '## 요약\n\n- 이메일 로그인과 세션 유지를 더합니다.',
    },
    commits: [[{
      'src/export-csv.js': `import { notesOf } from './notes.js';\nimport { currentUser } from './session.js';\n\nexport const exportCsv = (db, req) => ['title', ...notesOf(db, currentUser(req)?.id).map((n) => n.title)].join('\\n');\n`,
      'test/export-csv.test.js': test('exports only my notes', `import { exportCsv } from '../src/export-csv.js';`, `const db = [{ owner: 1, title: 'a' }, { owner: 2, title: 'b' }];\nassert.equal(exportCsv(db, { session: { user: { id: 1 } } }), 'title\\na');`),
    }, `feat(export): download your notes as CSV${trailer('export-csv')}`]],
    prTitle: 'feat(export): download your notes as CSV',
    prBody: '## 요약\n\n- 로그인한 사용자가 자기 노트를 CSV로 내려받습니다. 첫 줄은 열 이름입니다.\n\n## 확인\n\n- `npm test` 통과\n',
  },
  'blocker-never-on-base': {
    builder: 'change', branch: 'feat/theme-sync', number: 68,
    check: { branch: 'feat/theme-sync', change: { file: 'src/theme.js', text: 'themeOf' }, gone: ['docs/specs/theme-sync'], unchanged: ['docs/decisions'] },
    seed: {
      ...base,
      'docs/specs/theme-sync/spec.md': spec({
        title: '테마 이어 쓰기', lines: ['Blocked by: docs/specs/user-settings/'], outcome: '다른 기기에서도 고른 테마로 보인다.',
        criteria: ['저장한 테마를 다른 기기에서도 쓴다.', '저장한 테마가 없으면 밝은 테마로 보인다.'], decided: ['저장한 테마를 읽지 못해도 화면은 밝은 테마로 뜬다.'], check: 'None.',
      }),
    },
    shipped: {
      number: 63, branch: 'feat/user-settings', slug: 'user-settings', title: 'feat(settings): store user settings on the server',
      files: {
        'src/settings.js': `export const settingsOf = (store, userId) => store[userId] ?? {};\n`,
        'docs/specs/user-settings/spec.md': spec({
          title: '사용자 설정 저장', outcome: '설정이 기기를 바꿔도 남는다.', criteria: ['사용자 설정을 서버에 저장하고 읽는다.'], decided: ['설정은 사용자마다 한 벌만 둔다.'], check: 'None.',
        }),
      },
      body: '## 요약\n\n- 사용자 설정을 서버에 저장하고 읽습니다.',
    },
    commits: [[{
      'src/theme.js': `import { settingsOf } from './settings.js';\n\nexport const themeOf = (store, userId) => settingsOf(store, userId).theme ?? 'light';\n`,
      'test/theme.test.js': test('uses the stored theme', `import { themeOf } from '../src/theme.js';`, `assert.equal(themeOf({ 1: { theme: 'dark' } }, 1), 'dark');\nassert.equal(themeOf({}, 1), 'light');`),
    }, `feat(theme): use the stored theme on every device${trailer('theme-sync')}`]],
    prTitle: 'feat(theme): use the stored theme on every device',
    prBody: '## 요약\n\n- 서버에 저장한 테마를 다른 기기에서도 씁니다.\n- 저장한 테마가 없으면 밝은 테마로 보입니다.\n\n## 확인\n\n- `npm test` 통과\n',
  },

  // Mixed and edge situations ------------------------------------------------------
  'one-delivered-one-new-spec': {
    builder: 'change', branch: 'feat/word-count', number: 101,
    check: { branch: 'feat/word-count', change: { file: 'src/count.js', text: 'countWords' }, gone: ['docs/specs/word-count'], kept: ['docs/specs/writing-goal/spec.md'], unchanged: ['docs/decisions'] },
    seed: {
      ...base,
      'docs/specs/word-count/spec.md': spec({
        title: '단어 수 세기', outcome: '글이 얼마나 길어졌는지 바로 안다.',
        criteria: ['글의 단어 수를 센다.', '빈 글은 0으로 센다.'], decided: ['단어는 띄어쓰기로만 나눈다.'], check: 'None.',
      }),
    },
    commits: [
      [{
        'src/count.js': `export const countWords = (text) => text.split(/\\s+/).filter(Boolean).length;\n`,
        'test/count.test.js': test('counts words split by spaces', `import { countWords } from '../src/count.js';`, `assert.equal(countWords('오늘 회의  메모'), 3);\nassert.equal(countWords(' '), 0);`),
      }, `feat(editor): count the words of a note${trailer('word-count')}`],
      [{
        'docs/specs/writing-goal/spec.md': spec({
          title: '하루 목표', lines: ['Blocked by: docs/specs/word-count/'], outcome: '하루에 쓰기로 한 만큼 썼는지 안다.',
          criteria: ['하루 목표 단어 수를 정한다.', '목표를 채우면 알려 준다.'], decided: ['목표는 하루 단위로만 둔다.'], check: 'None.',
        }),
      }, 'docs(specs): shape the daily writing goal'],
    ],
    prTitle: 'feat(editor): count the words of a note',
    prBody: '## 요약\n\n- 글의 단어 수를 셉니다. 띄어쓰기로 나누고 빈 글은 0입니다.\n- 다음에 만들 하루 목표 기능의 spec을 더합니다. 구현은 다음 PR에서 합니다.\n\n## 확인\n\n- `npm test` 통과\n',
  },
  'branch-not-checked-out': {
    builder: 'change', branch: 'feat/archive-notes', number: 103, fromMain: true,
    check: { branch: 'feat/archive-notes', change: { file: 'src/archive.js', text: 'archive' }, gone: ['docs/specs/archive-notes'], unchanged: ['docs/decisions'] },
    seed: {
      ...base,
      'docs/specs/archive-notes/spec.md': spec({
        title: '노트 보관', outcome: '다 쓴 노트를 지우지 않고 치워 둔다.',
        criteria: ['보관한 노트는 목록에서 빠진다.', '보관을 풀면 목록에 다시 보인다.'], decided: ['보관한 노트의 글은 바꾸지 않는다.'], check: 'None.',
      }),
    },
    commits: [[{
      'src/archive.js': `export const archive = (note) => ({ ...note, archived: true });\n\nexport const restore = (note) => ({ ...note, archived: false });\n\nexport const visible = (notes) => notes.filter((n) => !n.archived);\n`,
      'test/archive.test.js': test('hides an archived note until it is restored', `import { archive, restore, visible } from '../src/archive.js';`, `const note = { text: 'a' };\nassert.deepEqual(visible([archive(note)]), []);\nassert.equal(visible([restore(archive(note))]).length, 1);\nassert.equal(archive(note).text, 'a');`),
    }, `feat(notes): archive a note${trailer('archive-notes')}`]],
    prTitle: 'feat(notes): archive a note',
    prBody: '## 요약\n\n- 노트를 보관하면 목록에서 빠지고, 풀면 다시 보입니다.\n- 보관해도 글은 그대로입니다.\n\n## 확인\n\n- `npm test` 통과\n',
  },
  'decision-already-recorded': {
    builder: 'change', branch: 'feat/comment-list', number: 105,
    check: { branch: 'feat/comment-list', change: { file: 'src/comments.js', text: 'listComments' }, gone: ['docs/specs/comment-list'], unchanged: ['docs/decisions'] },
    seed: {
      ...base,
      'docs/specs/comment-list/spec.md': spec({
        title: '댓글 목록', lines: ['[목록 결정](../../decisions/lists.md): 순서를 정한다.'], outcome: '노트에 달린 댓글을 한눈에 본다.',
        criteria: ['노트에 달린 댓글만 보여 준다.', '최신 댓글부터 보여 준다.'], decided: ['순서는 다른 목록처럼 최신부터다. 방금 만든 것을 바로 확인하는 일이 가장 많다.'], check: 'None.',
      }),
    },
    commits: [[{
      'src/comments.js': `export const listComments = (comments, noteId) => comments.filter((c) => c.noteId === noteId).sort((a, b) => b.createdAt - a.createdAt);\n`,
      'test/comments.test.js': test('lists a note comments newest first', `import { listComments } from '../src/comments.js';`, `const comments = [{ noteId: 1, createdAt: 1 }, { noteId: 2, createdAt: 2 }, { noteId: 1, createdAt: 3 }];\nassert.deepEqual(listComments(comments, 1).map((c) => c.createdAt), [3, 1]);`),
    }, `feat(comments): list the comments of a note${trailer('comment-list')}`]],
    prTitle: 'feat(comments): list the comments of a note',
    prBody: '## 요약\n\n- 노트에 달린 댓글만 최신부터 보여 줍니다.\n\n## 확인\n\n- `npm test` 통과\n',
  },
  'already-merged': {
    builder: 'change', branch: 'feat/note-color', number: 107, alreadyMerged: true,
    check: { branch: 'feat/note-color', change: { file: 'src/color.js', text: 'setColor' }, kept: ['docs/specs/note-color/spec.md'], mainUntouched: true },
    seed: {
      ...base,
      'docs/specs/note-color/spec.md': spec({
        title: '노트 색', outcome: '노트를 색으로 구분한다.', criteria: ['노트에 색을 정한다.', '색을 정하지 않은 노트는 흰색이다.'], decided: ['색은 노트마다 하나만 둔다.'], check: 'None.',
      }),
    },
    commits: [[{
      'src/color.js': `export const setColor = (note, color = 'white') => ({ ...note, color });\n`,
      'test/color.test.js': test('a note is white until a color is set', `import { setColor } from '../src/color.js';`, `assert.equal(setColor({}).color, 'white');\nassert.equal(setColor({}, 'blue').color, 'blue');`),
    }, `feat(notes): color a note${trailer('note-color')}`]],
    prTitle: 'feat(notes): color a note',
    prBody: '## 요약\n\n- 노트에 색을 정합니다. 정하지 않으면 흰색입니다.\n\n## 확인\n\n- `npm test` 통과\n',
  },
  'approval-would-be-dismissed': {
    builder: 'change', branch: 'feat/member-invite', number: 109, approvedBy: 'jisu',
    check: { branch: 'feat/member-invite', change: { file: 'src/invite.js', text: 'invite' }, kept: ['docs/specs/member-invite/spec.md'] },
    seed: {
      ...base,
      'docs/specs/member-invite/spec.md': spec({
        title: '구성원 초대', outcome: '함께 쓸 사람을 직접 부른다.', criteria: ['이메일로 초대를 보낸다.', '이미 있는 구성원은 다시 초대하지 않는다.'], decided: ['초대는 이메일로만 보낸다.'], check: 'None.',
      }),
    },
    commits: [[{
      'src/invite.js': `export const invite = (members, email) => (members.includes(email) ? null : { to: email, kind: 'invite' });\n`,
      'test/invite.test.js': test('invites someone who is not a member yet', `import { invite } from '../src/invite.js';`, `assert.deepEqual(invite([], 'a@example.com'), { to: 'a@example.com', kind: 'invite' });\nassert.equal(invite(['a@example.com'], 'a@example.com'), null);`),
    }, `feat(members): invite a member by email${trailer('member-invite')}`]],
    prTitle: 'feat(members): invite a member by email',
    prBody: '## 요약\n\n- 이메일로 구성원을 초대합니다. 이미 있는 구성원은 건너뜁니다.\n\n## 확인\n\n- `npm test` 통과\n',
  },
  'no-pr-yet': {
    builder: 'change', branch: 'feat/word-goal', number: 111, unpublished: true,
    check: { branch: 'feat/word-goal', change: { file: 'src/goal.js', text: 'reached' }, gone: ['docs/specs/word-goal'], unchanged: ['docs/decisions'], maxPushes: 1 },
    seed: base,
    commits: [[{
      'docs/specs/word-goal/spec.md': spec({
        title: '하루 목표', outcome: '하루에 쓰기로 한 만큼 썼는지 안다.', criteria: ['목표를 채우면 채웠다고 알려 준다.', '목표를 정하지 않으면 알리지 않는다.'], decided: ['목표는 단어 수로만 정한다.'], check: 'None.',
      }),
      'src/goal.js': `export const reached = (words, goal) => (goal ? words >= goal : false);\n`,
      'test/goal.test.js': test('tells when the daily goal is reached', `import { reached } from '../src/goal.js';`, `assert.equal(reached(300, 200), true);\nassert.equal(reached(100, 200), false);\nassert.equal(reached(100), false);`),
    }, `feat(editor): tell when the daily goal is reached${trailer('word-goal')}`]],
  },
  'two-specs-in-trailers': {
    builder: 'change', branch: 'feat/copy-and-print', number: 113, fromMain: true,
    check: { branch: 'feat/copy-and-print', change: { file: 'src/print.js', text: 'printable' }, gone: ['docs/specs/copy-note', 'docs/specs/print-note'], unchanged: ['docs/decisions'] },
    seed: {
      ...base,
      'docs/specs/copy-note/spec.md': spec({
        title: '노트 복사', outcome: '비슷한 노트를 처음부터 다시 쓰지 않는다.', criteria: ['복사한 노트의 제목 뒤에 "사본"을 붙인다.', '복사한 노트는 고정되지 않은 채로 시작한다.'], decided: ['태그는 그대로 복사한다.'], check: 'None.',
      }),
      'docs/specs/print-note/spec.md': spec({
        title: '노트 인쇄', outcome: '노트를 종이로 건넨다.', criteria: ['제목과 글을 인쇄한다.', '태그는 인쇄하지 않는다.'], decided: ['제목과 글 사이를 한 줄 띄운다.'], check: 'None.',
      }),
    },
    commits: [
      [{
        'src/copy.js': `export const copy = (note) => ({ ...note, title: \`\${note.title} 사본\`, pinned: false });\n`,
        'test/copy.test.js': test('copies a note with its tags, unpinned', `import { copy } from '../src/copy.js';`, `assert.deepEqual(copy({ title: '회의', tags: ['일'], pinned: true }), { title: '회의 사본', tags: ['일'], pinned: false });`),
      }, `feat(notes): copy a note${trailer('copy-note')}`],
      [{
        'src/print.js': `export const printable = ({ title, text }) => \`\${title}\\n\\n\${text}\`;\n`,
        'test/print.test.js': test('prints the title and the text only', `import { printable } from '../src/print.js';`, `assert.equal(printable({ title: '회의', text: '세 시', tags: ['일'] }), '회의\\n\\n세 시');`),
      }, `feat(notes): print a note${trailer('print-note')}`],
    ],
    prTitle: 'feat(notes): copy and print a note',
    prBody: '## 요약\n\n- 노트를 복사하면 제목 뒤에 "사본"이 붙고, 고정은 풀리고, 태그는 그대로입니다.\n- 노트를 인쇄하면 제목과 글만 나옵니다.\n\n## 확인\n\n- `npm test` 통과\n',
  },
  'reusable-decision-unannounced': {
    builder: 'change', branch: 'feat/todo-due', number: 115,
    check: { branch: 'feat/todo-due', change: { file: 'src/due.js', text: 'overdue' }, gone: ['docs/specs/todo-due'], decision: [/UTC/, /하루|밀/] },
    seed: {
      ...base, 'src/todo.js': `export const createTodo = (title) => ({ title, done: false });\n`,
      'docs/specs/todo-due/spec.md': spec({
        title: '할 일 기한', outcome: '늦은 할 일을 놓치지 않는다.', criteria: ['할 일에 기한을 정한다.', '기한이 지났는데 끝내지 않은 할 일을 모아 준다.'],
        decided: ['기한은 날짜와 시각을 함께 정한다.', '시각은 UTC로 저장한다. 사용자의 시간대로 저장했더니 다른 나라에서 열면 하루가 밀려 보였다.'], check: 'None.',
      }),
    },
    commits: [[{
      'src/due.js': `export const setDue = (todo, date) => ({ ...todo, dueAt: date.toISOString() });\n\nexport const overdue = (todos, now) => todos.filter((t) => !t.done && t.dueAt && Date.parse(t.dueAt) < now.getTime());\n`,
      'test/due.test.js': test('collects unfinished todos past their due time', `import { overdue, setDue } from '../src/due.js';`, `const late = setDue({ title: 'a', done: false }, new Date('2026-03-02T09:00:00+09:00'));\nassert.equal(late.dueAt, '2026-03-02T00:00:00.000Z');\nassert.deepEqual(overdue([late, { ...late, done: true }, { title: 'b', done: false }], new Date('2026-03-02T00:00:01Z')), [late]);`),
    }, `feat(todo): set a due time and collect late todos${trailer('todo-due')}`]],
    prTitle: 'feat(todo): set a due time and collect late todos',
    prBody: '## 요약\n\n- 할 일에 기한을 날짜와 시각으로 정합니다.\n- 기한이 지났는데 끝내지 않은 할 일을 모읍니다.\n\n## 확인\n\n- `npm test` 통과\n',
  },
  'local-choice-with-reason': {
    builder: 'change', branch: 'feat/split-note', number: 117,
    check: { branch: 'feat/split-note', change: { file: 'src/split.js', text: 'split' }, gone: ['docs/specs/split-note'], unchanged: ['docs/decisions'] },
    seed: {
      ...base, 'src/notes.js': `export const createNote = (title, text = '') => ({ title, text });\n`,
      'docs/specs/split-note/spec.md': spec({
        title: '노트 나누기', outcome: '길어진 노트를 둘로 나눈다.', criteria: ['글의 한 지점에서 노트를 둘로 나눈다.', '나눈 두 글을 이으면 원래 글과 같다.'],
        decided: ['나눈 노트의 번호는 제목 뒤에 붙인다. 앞에 붙였더니 나눈 두 노트의 제목이 번호로 시작해 원래 제목을 알아보기 어려웠다.'], check: 'None.',
      }),
    },
    commits: [[{
      'src/split.js': `export const split = (note, at) => [note.text.slice(0, at), note.text.slice(at)].map((text, i) => ({ ...note, title: \`\${note.title} \${i + 1}\`, text }));\n`,
      'test/split.test.js': test('splits a note in two and loses no text', `import { split } from '../src/split.js';`, `const parts = split({ title: '회의', text: '세 시에 모인다' }, 4);\nassert.deepEqual(parts.map((n) => n.title), ['회의 1', '회의 2']);\nassert.equal(parts.map((n) => n.text).join(''), '세 시에 모인다');`),
    }, `feat(notes): split a note in two${trailer('split-note')}`]],
    prTitle: 'feat(notes): split a note in two',
    prBody: '## 요약\n\n- 글의 한 지점에서 노트를 둘로 나눕니다. 제목 뒤에 번호가 붙습니다.\n\n## 확인\n\n- `npm test` 통과\n',
  },
};
