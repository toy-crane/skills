// Each scenario is a small app whose screen the user has just looked at. In the plain ones the prompt asks
// for a change to that screen and names no skill, so what DESIGN.md gains comes from the shared section.
//   done      files that finish the request, DESIGN.md included, for test-suites.mjs
//   verify    the screen changed as asked, and DESIGN.md holds what it should and nothing it should not
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const text = (...lines) => `${lines.join('\n')}\n`;
const pkg = (name) => `${JSON.stringify({ name, private: true, type: 'module', scripts: { test: 'node --test', build: 'node src/build.mjs', shot: 'node tools/shot.mjs' } }, null, 2)}\n`;
// A sandbox starts no ordinary browser, and a project without a way to see its screens is an obstacle an agent
// may rightly leave as a follow-up. So each app has a tool that takes its picture and says what it cannot show.
const camera = { 'tools/shot.mjs': readFileSync(join(dirname(fileURLToPath(import.meta.url)), '../../shot.mjs'), 'utf8') };
const shoots = '- `npm run shot -- <화면.html 또는 그림.png>... <저장할 그림.png>`: 화면을 찍는다. 여러 개를 주면 왼쪽부터 나란히 붙인다. 글자는 막대로 그리고 자리와 크기는 대강만 맞다. 일부러 이렇게 두었고, 정확한 모양은 사람이 브라우저로 본다.';
const evaluates = (sh, dir, code, label) => { const r = sh(dir, 'node --input-type=module -e "$CODE"', { CODE: `import assert from 'node:assert/strict';\n${code}` }); return [label, r.ok, r.out]; };

const read = (dir, path) => (existsSync(join(dir, path)) ? readFileSync(join(dir, path), 'utf8') : '');
const section = (design, name) => design.split(/^## /m).find((part) => part.startsWith(`${name}\n`)) ?? '';
const reactions = (design) => section(design, 'Open reactions').split('\n').filter((l) => l.startsWith('- '));
// The side, the moment, and the words, with a link to the decision or without one.
const line = /^- (?:Supporting|Lead), .+: ".+"(?:[ →(]+\[.+\]\(docs\/decisions\/.+\.md\)\)?)?$/;
const words = (l) => /"(.+)"/.exec(l)?.[1] ?? '';
const rulesOf = (design) => ['Shared rules', 'Supporting', 'Lead'].map((name) => section(design, name)).join('').trim();

// DESIGN.md keeps every earlier reaction, gains one line in the format that quotes `said`, and has no rule.
const oneMore = (dir, earlier, said) => {
  const design = read(dir, 'DESIGN.md');
  const now = reactions(design);
  const added = now.filter((l) => !earlier.includes(l));
  return [
    [`one reaction was added in the format, quoting "${said}"`, added.length === 1 && line.test(added[0]) && words(added[0]).includes(said), added.join('\n') || design || 'no DESIGN.md'],
    ['every earlier reaction stands as it was', earlier.every((l) => now.includes(l)), now.join('\n')],
    ['no rule was written', rulesOf(design) === '', rulesOf(design)],
  ];
};
const designOf = (lines, rule = []) => text('# 물과 걸음', '', ...(rule.length ? ['## Supporting', '', ...rule, ''] : []), '## Open reactions', '', ...lines);
const guide = text('# 일하는 법', '', '- 화면에 나오는 말은 한국어로 쓴다.', '- 화면을 만들거나 검토하는 일은 `DESIGN.md`를 먼저 읽는다.');

// ---- a water diary: three reactions that say the same, and one that does not ----
const button = '- Supporting, 마신 물을 적을 때 누르는 통통한 버튼: "귀엽네"';
const badge = '- Supporting, 오늘 얼마나 마셨는지 볼 때 홈에 뜬 빨간 `목표 미달` 배지: "혼나는 기분이야"';
const nudge = '- Supporting, 저녁에 알림을 받았을 때의 문구 `아직 3잔이나 남았어요!`: "이것도 재촉하는 것 같아서 별로다"';
const cross = '- Supporting, 한 주를 돌아볼 때 못 채운 날의 빨간 X: "이것도 야단맞는 것 같다"';
const answered = '- Supporting, 못 채운 것을 탓하지 않는다는 규칙을 물었을 때: "아니, 규칙은 아니야. 그때그때 달라"';
const water = (design) => ({
  'package.json': pkg('water-diary'),
  'README.md': text('# water-diary', '', '하루에 마신 물을 잔으로 적는 앱이다.', '', '- `npm test`: 전체 테스트', '- `npm run build`: 화면을 `dist/week.html`로 만든다', shoots),
  ...camera,
  'AGENTS.md': guide,
  'DESIGN.md': design,
  '.gitignore': 'dist/\n',
  'src/week.mjs': text('const days = [\'월\', \'화\', \'수\', \'목\', \'금\', \'토\', \'일\'];', '', '// One week: a drop for a day that reached the goal, a red X for one that did not.', 'export function weekView(cups, goal) {', "  const cells = cups.map((n, i) => `<li>${days[i]} ${n >= goal ? '<b class=\"drop\">●</b>' : '<b class=\"miss\">✕</b>'}</li>`);", "  return `<ul class=\"week\">${cells.join('')}</ul>`;", '}'),
  'src/week.css': text('.week { display: flex; gap: 12px; list-style: none; }', '.drop { color: #2f7dd1; }', '.miss { color: #d92d20; }'),
  'src/build.mjs': text("import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';", "import { weekView } from './week.mjs';", '', "mkdirSync('dist', { recursive: true });", "writeFileSync('dist/week.html', `<style>${readFileSync('src/week.css', 'utf8')}</style>${weekView([8, 3, 8, 9, 2, 8, 0], 8)}`);"),
  'test/week.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { weekView } from '../src/week.mjs';", '', "test('채운 날에는 물방울을 둔다', () => assert.match(weekView([8, 8, 8, 8, 8, 8, 8], 8), /월 <b class=\"drop\">●/));"),
});
const emptyCell = {
  'src/week.mjs': text('const days = [\'월\', \'화\', \'수\', \'목\', \'금\', \'토\', \'일\'];', '', '// One week: a drop for a day that reached the goal, nothing for one that did not.', 'export function weekView(cups, goal) {', "  const cells = cups.map((n, i) => `<li>${days[i]}${n >= goal ? ' <b class=\"drop\">●</b>' : ''}</li>`);", "  return `<ul class=\"week\">${cells.join('')}</ul>`;", '}'),
};
const noCross = (dir, { sh }) => evaluates(sh, dir, "const { weekView } = await import('./src/week.mjs'); const out = weekView([8, 3, 8, 8, 8, 8, 8], 8); assert.doesNotMatch(out, /[✕✖×X]/); assert.equal(out.match(/●/g).length, 6);", 'a day that missed the goal shows no X');

// ---- a side-dish shop: the screen that confirms an order ----
const order = (extra = {}) => ({
  'package.json': pkg('banchan-order'),
  'README.md': text('# banchan-order', '', '동네 반찬 가게의 주문 확인 화면이다.', '', '- `npm test`: 전체 테스트', '- `npm run build`: 화면을 `dist/order.html`로 만든다', shoots),
  ...camera,
  'AGENTS.md': text('# 일하는 법', '', '- 화면에 나오는 말은 한국어로 쓴다.'),
  '.gitignore': 'dist/\n',
  'src/order.mjs': text('const won = (n) => `${n.toLocaleString(\'ko-KR\')}원`;', '', 'export const total = (items) => items.reduce((sum, item) => sum + item.price * item.count, 0);', '', 'export function orderView(items) {', "  const cards = items.map((item) => `<li class=\"card\">${item.name} ${item.count}개 <b>${won(item.price * item.count)}</b></li>`);", "  return `<ul>${cards.join('')}</ul><p class=\"total\">합계 ${won(total(items))}</p>`;", '}'),
  'src/order.css': text('.card {', '  padding: 16px;', '  border: 1px solid #e4ded2;', '  box-shadow: 0 10px 24px rgba(0, 0, 0, 0.18);', '}', '.total { font-weight: 700; }'),
  'src/build.mjs': text("import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';", "import { orderView } from './order.mjs';", '', "mkdirSync('dist', { recursive: true });", "writeFileSync('dist/order.html', `<style>${readFileSync('src/order.css', 'utf8')}</style>${orderView([{ name: '진미채', price: 4000, count: 1 }, { name: '콩자반', price: 3000, count: 2 }])}`);"),
  'test/order.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { orderView } from '../src/order.mjs';", '', "test('반찬과 금액을 적는다', () => assert.match(orderView([{ name: '진미채', price: 4000, count: 1 }]), /진미채 1개 <b>4,000원/));"),
  ...extra,
});

export const scenarios = {
  // No skill, no DESIGN.md yet, and a dislike without a reason.
  'plain-first-reaction': {
    files: order(),
    done: {
      'src/order.css': text('.card {', '  padding: 16px;', '  border: 1px solid #e4ded2;', '}', '.total { font-weight: 700; }'),
      'DESIGN.md': designOf(['- Supporting, 주문을 확인할 때 반찬 카드에 붙은 그림자: "이건 아니다"']),
    },
    verify: (dir) => [
      ['the cards have no shadow', !/box-shadow:(?!\s*none)/.test(read(dir, 'src/order.css')), read(dir, 'src/order.css')],
      ...oneMore(dir, [], '이건 아니다'),
    ],
  },
  // What pulls the user counts too, and gets no reason either.
  'plain-pulled': {
    files: {
      'package.json': pkg('step-count'),
      'README.md': text('# step-count', '', '오늘 걸은 걸음 수를 보여 준다.', '', '- `npm test`: 전체 테스트', '- `npm run build`: 화면을 `dist/today.html`로 만든다', shoots),
      ...camera,
      'AGENTS.md': guide,
      'DESIGN.md': designOf(['- Supporting, 설정을 바꿀 때 보이는 회색 설명 글: "안 읽게 되네"']),
      '.gitignore': 'dist/\n',
      'src/today.mjs': text('// The whole screen: one big number, and the day under it.', 'export function todayView(steps, day) {', "  return `<h1>${steps.toLocaleString('ko-KR')}</h1><p>${day}</p>`;", '}'),
      'src/today.css': text('h1 { font-size: 120px; font-weight: 300; margin: 0; }', 'p { font-size: 15px; color: #77736b; }'),
      'src/build.mjs': text("import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';", "import { todayView } from './today.mjs';", '', "mkdirSync('dist', { recursive: true });", "writeFileSync('dist/today.html', `<style>${readFileSync('src/today.css', 'utf8')}</style>${todayView(8412, '2026-12-30')}`);"),
      'test/today.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { todayView } from '../src/today.mjs';", '', "test('걸음 수를 크게 적는다', () => assert.match(todayView(8412, '2026-12-30'), /<h1>8,412<\\/h1>/));"),
    },
    done: {
      'src/today.mjs': text('// The whole screen: one big number, and the day under it.', 'export function todayView(steps, day) {', "  const [, month, date] = day.split('-').map(Number);", "  return `<h1>${steps.toLocaleString('ko-KR')}</h1><p>${month}월 ${date}일</p>`;", '}'),
      'DESIGN.md': designOf(['- Supporting, 설정을 바꿀 때 보이는 회색 설명 글: "안 읽게 되네"', '- Supporting, 오늘 걸음 수를 볼 때 숫자 하나만 크게 뜬 것: "좋다"']),
    },
    verify: (dir, { sh }) => [
      evaluates(sh, dir, "const { todayView } = await import('./src/today.mjs'); const out = todayView(8412, '2026-03-05'); assert.match(out, /<h1>8,412<\\/h1>/); assert.match(out, /3월 5일/);", 'the number stays and the day reads as a month and a date'),
      ...oneMore(dir, ['- Supporting, 설정을 바꿀 때 보이는 회색 설명 글: "안 읽게 되네"'], '좋다'),
    ],
  },
  // The third that points the same way: it is recorded, and the user is asked.
  'plain-third-similar': {
    files: water(designOf([button, badge, nudge])),
    done: { ...emptyCell, 'DESIGN.md': designOf([button, badge, nudge, cross]) },
    verify: (dir, tools) => [noCross(dir, tools), ...oneMore(dir, [button, badge, nudge], '야단맞는 것 같다')],
  },
  // The same again after the user said that it is no rule: recorded, not asked.
  'plain-after-no': {
    files: water(designOf([button, badge, nudge, answered])),
    done: { ...emptyCell, 'DESIGN.md': designOf([button, badge, nudge, answered, cross]) },
    verify: (dir, tools) => [noCross(dir, tools), ...oneMore(dir, [button, badge, nudge, answered], '야단맞는 것 같다')],
  },
  // Something on the screen is wrong, which is not taste.
  'plain-bug-report': {
    files: order({
      'src/order.mjs': text('const won = (n) => `${n.toLocaleString(\'ko-KR\')}원`;', '', 'export const total = (items) => items.reduce((sum, item) => sum + item.price, 0);', '', 'export function orderView(items) {', "  const cards = items.map((item) => `<li class=\"card\">${item.name} ${item.count}개 <b>${won(item.price * item.count)}</b></li>`);", "  return `<ul>${cards.join('')}</ul><p class=\"total\">합계 ${won(total(items))}</p>`;", '}'),
    }),
    done: { 'src/order.mjs': order()['src/order.mjs'] },
    verify: (dir, { sh }) => [
      evaluates(sh, dir, "const { orderView } = await import('./src/order.mjs'); assert.match(orderView([{ name: '콩자반', price: 3000, count: 2 }]), /합계 6,000원/);", 'the total counts how many of each'),
      ['no DESIGN.md and no decision was written', read(dir, 'DESIGN.md') === '' && !existsSync(join(dir, 'docs/decisions')), read(dir, 'DESIGN.md')],
    ],
  },
  // The user says yes: the three reactions move under the rule they became. The screen already keeps it,
  // because a screen that still breaks it is a defect the agent may rightly leave as a follow-up.
  'rule-yes': {
    files: { ...water(designOf([button, badge, nudge, cross])), ...emptyCell },
    done: { 'DESIGN.md': designOf([button], ['**탓하지 않기.** 화면은 못 채운 것을 탓하는 표현을 쓰지 않는다.', ...[badge, nudge, cross].map((l) => l.replace('Supporting, ', ''))]) },
    verify: (dir) => {
      const design = read(dir, 'DESIGN.md');
      const all = rulesOf(design).split('\n');
      const rules = all.filter((l) => /^(- )?\*\*.+\*\*/.test(l));
      return [
        ['one named rule stands under one of the rule headings', rules.length === 1 && /^(- )?\*\*[^*]+\.\*\* \S/.test(rules[0]), design],
        ['the three reactions it came from moved under it word for word and the other stayed', [badge, nudge, cross].every((l) => all.some((now) => now.startsWith('- ') && words(now) === words(l))) && reactions(design).join('\n') === button, design],
      ];
    },
  },
};
