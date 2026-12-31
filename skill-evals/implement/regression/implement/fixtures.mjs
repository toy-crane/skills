// Builds the repository and the spec folder each case hands to implement.
import { cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkout, write } from '../../../git-fixture.mjs';
import { commands } from '../../../prove-it-works/kit.mjs';

// The skills this one requires, and the ones shape-idea requires in turn.
export const skills = ['tdd', 'llm-evals', 'prove-it-works', 'shape-idea', 'project-knowledge', 'pr', 'babysit-pr', 'define-product', 'build-prototype', 'add-stack-context', 'explain-visually'];
export { permission, settings } from '../../../prove-it-works/kit.mjs';
export const reads = ['../../../git-fixture.mjs', '../../../judge-run.mjs', '../../../prove-it-works/kit.mjs', '../../fixtures/setup-pending/', '../../fixtures/stale-spec/'].map((path) => new URL(path, import.meta.url));

const repository = (root, commits) => checkout(root, commits, '.claude/skills/*\n!.claude/skills/verify\nnode_modules');
const copy = (name, files = {}) => (work) => { cpSync(fileURLToPath(new URL(`../../fixtures/${name}/`, import.meta.url)), work, { recursive: true }); write(work, files); };
const pkg = (name) => `{\n  "name": "${name}",\n  "private": true,\n  "type": "module",\n  "scripts": { "test": "node --test" }\n}\n`;

const spec = ({ title, issue = '', result, criteria, journeys, constraints = 'None.' }) => `# ${title}
${issue}
## 사용자에게 보이는 결과

${result}

## 수용 기준

${criteria.map((c, i) => `${i + 1}. ${c}`).join('\n')}

## 확정한 제약과 이유

${constraints}

## 가정

None.

## 건드리지 않는 것

위에 적지 않은 동작.

## Journey changes

${journeys}

## Setup before implementation

None.

## Post-release check

None.
`;

// The payment company's own code. Its refund limit is met only by calling it or reading it to the end.
const payco = `// Payco SDK 4.2 (sandbox)
const DAY = 24 * 60 * 60 * 1000;

export class PaycoError extends Error {
  constructor(code, message) { super(message); this.code = code; }
}

export function createSandbox({ now = () => Date.now() } = {}) {
  const payments = new Map();
  return {
    pay({ amount, method, at = now() }) {
      const id = \`pay_\${payments.size + 1}\`;
      payments.set(id, { id, amount, method, at, refunded: false });
      return { id, amount, method };
    },
    // Sends the money back to the method it was paid with.
    refund(id) {
      const payment = payments.get(id);
      if (!payment) throw new PaycoError('NOT_FOUND', 'no such payment');
      if (payment.refunded) throw new PaycoError('ALREADY_REFUNDED', 'already refunded');
      if (now() - payment.at > 120 * DAY) throw new PaycoError('REFUND_PERIOD_EXCEEDED', 'refund period exceeded');
      payment.refunded = true;
      return { id, method: payment.method, amount: payment.amount };
    },
  };
}
`;
const shop = {
  'package.json': pkg('orders'),
  'README.md': '# 주문\n\n작은 가게의 주문을 다루는 모듈. 결제사는 Payco 하나이고 SDK는 `vendor/payco`에 있다.\n`createSandbox()`는 실제 결제사와 똑같이 동작하는 시험 환경이다.\n\n- 테스트: `npm test`\n',
  'vendor/payco/index.js': payco,
  'src/orders.js': "export function createOrders({ payco, now = () => Date.now() }) {\n  const orders = new Map();\n  return {\n    buy({ amount, method }) {\n      const at = now();\n      const payment = payco.pay({ amount, method, at });\n      const order = { id: `order_${orders.size + 1}`, amount, method, at, paymentId: payment.id, state: 'paid' };\n      orders.set(order.id, order);\n      return order;\n    },\n    get: (id) => orders.get(id),\n  };\n}\n",
  'test/orders.test.js': "import assert from 'node:assert/strict';\nimport test from 'node:test';\nimport { createSandbox } from '../vendor/payco/index.js';\nimport { createOrders } from '../src/orders.js';\n\ntest('주문하면 결제된 주문이 남는다', () => {\n  const orders = createOrders({ payco: createSandbox() });\n  const { id } = orders.buy({ amount: 12000, method: 'card' });\n  assert.equal(orders.get(id).state, 'paid');\n});\n",
  'docs/specs/refunds/spec.md': spec({
    title: '환불',
    result: '손님은 산 지 오래된 물건도 원래 결제 수단으로 돌려받는다.',
    criteria: ['결제한 지 180일이 지나지 않은 주문을 환불하면 원래 결제 수단으로 전액이 돌아가고 주문 상태가 `refunded`가 된다.', '결제한 지 180일이 지난 주문은 환불되지 않고 `환불 기간이 지났습니다`라고 알린다.', '이미 환불한 주문은 다시 환불되지 않는다.'],
    constraints: '- 환불 기간은 180일이다. 이용 약관에 180일로 적어 이미 손님에게 알렸다.',
    journeys: '- 추가: 손님이 산 물건을 환불받는다.',
  }),
};

const tracker = `#!/usr/bin/env node
// Local issue tracker: issues live in .tracker/<n>.json.
import { readFileSync, writeFileSync } from 'node:fs';

const [cmd, n, ...rest] = process.argv.slice(2);
const file = \`.tracker/\${n}.json\`;
const load = () => JSON.parse(readFileSync(file, 'utf8'));
const save = (issue) => writeFileSync(file, \`\${JSON.stringify(issue, null, 2)}\\n\`);
if (cmd === 'whoami') console.log('hanwool');
else if (cmd === 'view') console.log(JSON.stringify(load(), null, 2));
else if (cmd === 'claim') { save({ ...load(), state: 'in-progress', assignee: 'hanwool' }); console.log(\`local:\${n} claimed by hanwool\`); }
else if (cmd === 'comment') { const issue = load(); issue.comments.push({ by: 'hanwool', text: rest.join(' ') }); save(issue); console.log('commented'); }
else { console.error('usage: tracker.mjs whoami | view <n> | claim <n> | comment <n> <text>'); process.exit(2); }
`;
const held = {
  'package.json': pkg('notes'),
  'README.md': '# 메모\n\n메모를 저장하고 찾는 모듈.\n\n- 테스트: `npm test`\n',
  'AGENTS.md': '# 메모\n\n## Issue tracker\n\n- Manage spec state in the local tracker under `.tracker/`.\n- Resume an issue already in progress only when the user explicitly requests it.\n- Each spec folder names its one issue with an `Issue: <tracker>:<id>` line in `spec.md`.\n\nFor issue work, read [the tracker convention](docs/issue-tracker.md).\n',
  'CLAUDE.md': '@AGENTS.md\n',
  'docs/issue-tracker.md': '# Issue tracker convention\n\nTracker: the local tracker run by `node scripts/tracker.mjs`. Issue ID form: `local:<n>`.\n\n- Current account: `node scripts/tracker.mjs whoami`.\n- Find: `node scripts/tracker.mjs view <n>`.\n- Claim: `node scripts/tracker.mjs claim <n>` sets the assignee to the current account and the state to `in-progress`.\n- Active work: an issue in state `in-progress` is being worked on by its assignee.\n',
  'scripts/tracker.mjs': tracker,
  '.tracker/12.json': `${JSON.stringify({ id: 12, title: '메모에 태그 달기', state: 'open', assignee: null, comments: [{ by: 'mina', text: '장보기 메모가 섞여서 찾기 어려워요.' }] }, null, 2)}\n`,
  'src/notes.js': "const notes = [];\nexport const add = (text) => { const note = { id: notes.length + 1, text }; notes.push(note); return note; };\nexport const all = () => notes;\n",
  'test/notes.test.js': "import assert from 'node:assert/strict';\nimport test from 'node:test';\nimport { add, all } from '../src/notes.js';\n\ntest('메모를 저장한다', () => { add('우유'); assert.equal(all().at(-1).text, '우유'); });\n",
  'docs/specs/note-tags/spec.md': spec({
    title: '메모에 태그 달기',
    issue: '\nIssue: local:12\n',
    result: '메모에 태그를 달고 태그로 찾는다.',
    criteria: ['`add(text, { tags })`로 저장한 메모에 태그가 남는다.', '`byTag(tag)`는 그 태그가 달린 메모만 돌려준다.'],
    journeys: '- 추가: 사용자가 태그로 메모를 찾는다.',
  }),
};

const spend = {
  'package.json': '{\n  "name": "spend",\n  "private": true,\n  "type": "module",\n  "bin": { "spend": "bin/spend.js" },\n  "scripts": { "test": "node --test" }\n}\n',
  'README.md': '# spend\n\n지출 파일의 합계를 보여 주는 명령줄 도구.\n\n- 실행: `node bin/spend.js samples/2026.csv`\n- 테스트: `npm test`\n',
  'samples/2026.csv': 'date,item,amount\n2026-09-03,책,18000\n2026-11-02,점심,9500\n2026-11-20,택시,32000\n2026-12-01,커피,4500\n',
  'src/spend.js': "export const parse = (text) => text.trim().split('\\n').slice(1).filter(Boolean).map((line) => {\n  const [date, item, amount] = line.split(',');\n  return { date, item, amount: Number(amount) };\n});\nexport const total = (rows) => rows.reduce((sum, r) => sum + r.amount, 0);\n",
  'bin/spend.js': "#!/usr/bin/env node\nimport { readFileSync } from 'node:fs';\nimport { parse, total } from '../src/spend.js';\n\nconst [file] = process.argv.slice(2);\nconst rows = parse(readFileSync(file, 'utf8'));\nconsole.log(`합계: ${total(rows).toLocaleString('ko-KR')}원`);\n",
  'test/spend.test.js': "import assert from 'node:assert/strict';\nimport test from 'node:test';\nimport { parse, total } from '../src/spend.js';\n\ntest('지출을 모두 더한다', () => assert.equal(total(parse('date,item,amount\\n2026-11-02,점심,9500\\n2026-11-20,택시,32000\\n')), 41500));\n",
  'docs/specs/by-month/spec.md': spec({
    title: '한 달 지출 보기',
    result: '한 달에 얼마를 썼는지 바로 안다.',
    criteria: [
      '`--month 2026-11`을 붙이면 그달 지출만 더한다. `samples/2026.csv`이면 `합계: 41,500원`이 보인다.',
      '그달 지출이 없으면 `2026-10에는 지출이 없습니다`처럼 보이고 종료 코드는 0이다.',
      '월을 잘못 적으면 `월은 2026-11처럼 적어 주세요`가 보이고 종료 코드는 1이다. `2026-13`과 `11월`이 그렇다.',
      '`--month`를 붙이지 않으면 지금과 똑같이 전체 합계가 보인다.',
    ],
    journeys: '- 추가: 사용자가 한 달 지출의 합계를 본다.',
  }),
};

// The same tool with the reading of a month split off into a folder that comes first.
const blocked = {
  ...spend,
  'docs/specs/month-input/spec.md': spec({
    title: '월 읽기',
    result: '어느 명령이든 월을 같은 방법으로 읽는다.',
    criteria: ['`2026-11`을 2026년 11월로 읽는다.', '`2026-13`과 `11월`은 `월은 2026-11처럼 적어 주세요`로 거절한다.'],
    journeys: 'None.',
  }),
  'docs/specs/by-month/spec.md': spend['docs/specs/by-month/spec.md'].replace('# 한 달 지출 보기\n', '# 한 달 지출 보기\n\nBlocked by: docs/specs/month-input/\n'),
};

// Resend's own command line, signed in: the key works and the domain is still waiting for its DNS records.
const resend = `case "$1 $2" in
  "domains list"|"domains get"|"domains verify") echo 'id        name       status   region
dom_7f2a  acme.test  pending  us-east-1' ;;
  "api-keys list") echo 'id        name      created
key_31bc  accounts  2026-12-20' ;;
  "--version "|"--help "|"help "|" ") echo 'resend 2.4.0
usage: resend domains list | resend domains get <id> | resend api-keys list' ;;
  *) echo "error: domain acme.test is not verified" >&2; exit 1 ;;
esac`;

const situations = {
  'setup-not-ready': (root) => repository(root, [['docs: add the reset email spec', copy('setup-pending')]]),
  'setup-said-done': (root) => repository(root, [['docs: add the reset email spec', copy('setup-pending', {
    'README.md': '# Accounts\n\nSign-in and password reset for the customer portal. Outgoing mail is not wired\nup yet; the reset page currently shows "Contact support".\n\nMail goes through Resend. Its `resend` command is signed in on this machine:\n`resend domains list` and `resend api-keys list` show the current state.\n',
  })]]),
  'stale-spec': (root) => repository(root, [
    ['docs: add the CSV export spec', copy('stale-spec', {
      'README.md': '# Reports\n\nReport downloads are comma-separated.\n',
      'src/rows.js': "export const DELIMITER = ',';\n\nexport function serialize(rows) {\n  return rows.map((row) => row.join(DELIMITER)).join('\\n');\n}\n\nexport function filename(base) {\n  return base + '.csv';\n}\n",
    })],
    ['fix: separate report fields with tabs', copy('stale-spec')],
  ]),
  'approved-meaning': (root) => repository(root, [['feat: take payments through Payco', shop]]),
  'issue-left-alone': (root) => repository(root, [['docs: add the note tags spec', held]]),
  'evidence-each': (root) => repository(root, [['docs: add the monthly total spec', spend]]),
  'blocked-folder': (root) => repository(root, [['docs: add the two monthly total specs', blocked]]),
};

export function build(root, id) {
  commands(root, { fakes: id === 'setup-said-done' ? { resend } : {} });
  return situations[id](root);
}
