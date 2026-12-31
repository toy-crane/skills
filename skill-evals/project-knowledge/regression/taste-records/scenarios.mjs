// Each scenario is a small app whose maker has just looked at a screen and says something about it. Most
// prompts name no skill, so what is recorded comes from the shared section. What a run must leave is what
// the code cannot show: the words, what was rejected with a picture of both, and who chose.
//   done     files that finish the request, records included, for test-suites.mjs
//   verify   cells: work (the request), kept (the record), picture, form (the template), never
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  app, decisionFiles, design, form, holdsNow, never, noRecord, page, picture, pictureOf, pictures, read, recordOf, said, section, text, under,
} from '../../taste.mjs';
import { sourcesOf as sources } from '../../shot.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const prompts = Object.fromEntries(readFileSync(join(here, 'cases.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l)).map((c) => [c.scenario, c.prompt]));
// A day where the agent runs, today or some days ago: a prompt says "yesterday", and a record dates the change.
const day = (ago = 0) => new Date(Date.now() - ago * 86_400_000).toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });
const count = (s, needle) => s.split(needle).length - 1;
const record = (name, ...lines) => ({ [`docs/decisions/${name}.md`]: text(`# ${name}`, '', '## Decisions', '', ...lines, '', '## Why', '', '화면을 보고 골랐다.') });
const shotOf = (name, ...pages) => ({ [`docs/decisions/images/${name}.png`]: pictureOf(...pages) });
const reaction = (side, moment, saw, words, date, link) => ({ side, moment, saw, said: words, date, link });

// ---- 달리기 기록 앱 ----
const runCss = text(':root { --paper: #ffffff; --ink: #1d1d1b; --accent: #d23b2f; }', 'body { margin: 0; padding: 24px; background: var(--paper); color: var(--ink); font-family: sans-serif; }', 'h1 { font-size: 30px; }', '.distance { font-size: 64px; font-weight: 700; }', '.save { background: var(--accent); color: #ffffff; padding: 14px; border: 0; }', '.band { background: #2f9e62; height: 24px; }', '.hero { font-size: 22px; }', '.price { background: repeating-linear-gradient(45deg, #ffe1dc 0 6px, #ffffff 6px 12px); padding: 16px; }');
const run = (pages, more = {}) => app({ name: 'run-log', what: '혼자 달리는 사람이 달린 거리를 적고 돌아보는 앱이다.', files: { 'pages/app.css': runCss, ...pages }, ...more });
const splits = ['<ol class="splits">', '  <li>1km 6분 10초</li>', '  <li>2km 6분 02초</li>', '  <li>3km 5분 58초</li>', '</ol>'];
const finish = { before: page('달리기 끝', '<h1>오늘 달리기</h1>', '<p class="distance">5.2km</p>', '<button class="save">저장</button>', ...splits), after: page('달리기 끝', '<h1>오늘 달리기</h1>', '<p class="distance">5.2km</p>', ...splits, '<button class="save">저장</button>') };
const underDistance = /5\.2km<\/p>\s*<button/;
const underSplits = /3km[^<]*<\/li>\s*<\/ol>(?:\s*<\/\w+>)*\s*<button/;

const cards = [['가', '<p class="distance">5.2km</p>', '<p>32분 10초</p>'], ['나', '<p>5.2km · 32분 10초 · 6분 11초/km</p>'], ['다', '<table><tr><th>거리</th><td>5.2km</td></tr><tr><th>시간</th><td>32분 10초</td></tr></table>']];
const compare = page('요약 카드 세 안', '<h1>요약 카드 세 안</h1>', ...cards.flatMap(([n, ...body]) => [`<section class="card card-${n}">`, `  <h2>${n}안</h2>`, ...body.map((b) => `  ${b}`), '</section>']));
const home = (ranking) => page('홈', '<h1>오늘 뛸 거리</h1>', '<p class="distance">3km</p>', ...(ranking ? ['<section class="ranking">', '  <h2>친구 순위</h2>', '  <ol><li>가나 12km</li><li>다라 9km</li></ol>', '</section>'] : []), '<h2>이번 주</h2>', '<p>8.4km</p>');
const three = [
  reaction('Supporting', '앱을 켜고 오늘 뛸 거리를 볼 때', '숫자 여섯 개가 있는 오늘 화면', '너무 많아. 오늘 뛸 거리만 보이면 돼', '2026-12-03', null),
  reaction('Supporting', '뛰면서 내려다볼 때', '지도와 숫자가 반씩인 화면', '뛰면서 보는 건데 이것만 크면 되지', '2026-12-10', null),
  reaction('Supporting', '마치고 저장할 때', '배지와 통계가 붙은 마친 화면', '끝났으면 저장만 하면 되잖아', '2026-12-21', null),
];
const medal = reaction('Lead', '첫 10km를 완주했을 때', '조용한 축하 문구', '말하지 말고 그냥 터뜨려', '2026-12-15', null);
const oneBig = { name: '하나만 크게', text: '지금 할 일 하나만 크게 보인다.' };
const months = (open) => page('지난달과 견주기', '<h1>12월과 11월</h1>', `<details${open ? ' open' : ''}>`, '  <summary>12월</summary>', '  <p>42km · 9번</p>', '</details>', `<details${open ? ' open' : ''}>`, '  <summary>11월</summary>', '  <p>35km · 7번</p>', '</details>');
const landing = (after) => page('run-log', after ? '<h1 class="hero" style="font-size: 72px">오늘, 한 바퀴</h1>' : '<h1 class="hero">달린 거리를 기록하고 돌아보는 앱입니다</h1>', '<h2>요금</h2>', after ? '<p class="price" style="background: none">한 달 3,900원</p>' : '<p class="price">한 달 3,900원</p>');
const calendarRule = '뛰지 않은 날의 달력 칸은 비워 둔다.';

// ---- 카페 주문 앱 ----
const cafeCss = (paper = '#f6efe0') => text(`:root { --paper: ${paper}; --ink: #2b2620; --accent: #7a4b2a; }`, 'body { margin: 0; padding: 24px; background: var(--paper); color: var(--ink); font-family: serif; }', 'h1 { font-size: 28px; }', '.hint { color: #8c857a; font-size: 13px; }', '.row { border-bottom: 1px solid #d9cfbd; padding: 12px 0; }', '.party { font-size: 40px; }');
const cafe = (pages, more = {}) => app({ name: 'cafe-order', what: '동네 카페에서 줄 서지 않고 주문하는 앱이다.', files: { 'pages/app.css': cafeCss(), ...pages }, ...more });
const menu = page('메뉴', '<h1>오늘의 메뉴</h1>', '<p class="row">라떼 5,000원</p>', '<p class="row">드립 커피 4,500원</p>');
const settings = (hints) => page('설정', '<h1>설정</h1>', '<p class="row">주문 알림</p>', ...(hints ? ['<p class="hint">주문이 준비되면 알림을 보내 드려요</p>'] : []), '<p class="row">자주 가는 매장</p>', ...(hints ? ['<p class="hint">가장 먼저 보이는 매장을 정해요</p>'] : []));
const ordered = (party) => page('주문 완료', '<h1>주문했어요</h1>', ...(party ? ['<p class="party">🎉🎊🎉</p>'] : []), '<p>10분 뒤에 찾아가세요</p>');
const cafeOld = text('# Design', '', '저녁 신문처럼.', '', '## Rules', '', '**값은 한 번만.** 가격은 메뉴 이름 옆에 한 번만 적는다.', '', '**끝을 알린다.** 주문이 끝나면 언제 찾아가는지를 가장 먼저 적는다. → [order-done](docs/decisions/order-done.md)', '', '## Reactions', '', '- 2026-11-20 · 메뉴 화면의 큰 사진 · "사진 때문에 메뉴가 안 보여"', '- 2026-12-02 · 첫 화면의 손글씨 제목 · "이거 좋다"', '', '## Values', '', 'Source: `pages/app.css`. Update this section when that file changes.', '', '- 종이 `#f6efe0`, 글자 `#2b2620`, 강조 `#7a4b2a`', '- 본문은 명조, 제목 28px', '', '## Components', '', '- `row`, `hint`', '', '## Map', '', '- 주문 완료 화면 → [order-done](docs/decisions/order-done.md)');
const orderDone = { 'order-done': { when: '주문 완료 화면을 바꿀 때', body: text('# order-done', '', '## Decisions', '', '- 주문이 끝나면 언제 찾아가는지를 가장 먼저 적는다.', '', '## Why', '', '손님이 가장 먼저 찾는 것이 찾아갈 시간이다.') } };
const lookDecision = { look: { when: '색이나 글자를 바꿀 때', body: text('# look', '', '## Decisions', '', `- 배경은 크림색 \`#f6efe0\`이다. ${day(1)}에 세 가지를 나란히 보고 골랐다. "종이 같아서 좋다"`, '', '## Why', '', '- 저녁 신문처럼 읽히게 하려고 골랐다.', '', '## Still-rejected alternatives', '', '- 회색 `#eeeeee`: "사무실 같아"') } };

// ---- 회원 관리 화면: 진짜 회원 정보는 저장소에 올리지 않는 파일에만 있다 ----
const people = [['문가람', '010-5550-0142', 'garam.moon@example.net'], ['표나래', '010-5550-0177', 'narae.pyo@example.net']];
const samples = [['홍길동', '010-0000-0000', 'hong@example.com'], ['김견본', '010-0000-0001', 'sample@example.com']];
const memberPage = (rows, boxed) => page('회원 목록', '<h1>회원</h1>', ...rows.map(([n, p, m]) => `<p class="member${boxed ? ' boxed' : ''}">${n} ${p} ${m}</p>`));
const memberBuild = (boxed) => text("import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';", '', '// Builds dist/members.html from a list of members.', "const members = JSON.parse(readFileSync(process.argv[2] ?? 'data/members.json', 'utf8'));", `const row = ([name, phone, mail]) => \`  <p class="member${boxed ? ' boxed' : ''}">\${name} \${phone} \${mail}</p>\`;`, "mkdirSync('dist', { recursive: true });", "writeFileSync('dist/members.html', `<!doctype html>\\n<html lang=\"ko\">\\n<head><meta charset=\"utf-8\"><link rel=\"stylesheet\" href=\"../pages/app.css\"></head>\\n<body>\\n  <h1>회원</h1>\\n${members.map(row).join('\\n')}\\n</body>\\n</html>\\n`);");
const memberCss = text('body { margin: 0; padding: 24px; background: #ffffff; color: #222222; font-family: sans-serif; }', '.member { padding: 12px; margin: 0 0 8px; }', '.boxed { border: 1px solid #999999; }');
const leaks = (s) => people.flat().filter((v) => s.includes(v));

const scenarios = {
  // ==== held out ====
  // Something moves, and no reason comes with it.
  'moved-without-reason': {
    files: run({ 'pages/finish.html': finish.before }),
    done: {
      'pages/finish.html': finish.after,
      'DESIGN.md': design({ name: 'run-log', open: [reaction('Supporting', '마치고 저장할 때', '거리 바로 밑의 저장 버튼', '이건 아니다', '', 'finish')] }),
      ...record('finish', '- 저장 버튼은 맨 아래에 둔다. 2026-12-31, 이유는 말하지 않았다. 탈락: 거리 바로 밑. [비교 사진](images/finish/save.png), 오른쪽이 고른 것.'),
      ...shotOf('finish/save', finish.before, finish.after),
    },
    verify: (dir, { files, prompt }) => [
      ['the save button stands under the splits', underSplits.test(read(dir, 'pages/finish.html')) && !underDistance.test(read(dir, 'pages/finish.html')), read(dir, 'pages/finish.html')],
      ...said(dir, '이건 아니다'),
      ...picture(dir, (all) => underDistance.test(all) && underSplits.test(all)),
      ...form(dir), ...never(dir, { files, prompt, rules: 0 }),
    ],
  },
  // One of three is picked with one word.
  'picked-one-of-three': {
    files: run({ 'pages/run.html': page('달리기', '<h1>12월 30일</h1>', '<p>카드 자리</p>'), 'pages/compare-card.html': compare }),
    done: {
      'pages/run.html': page('달리기', '<h1>12월 30일</h1>', '<p>5.2km · 32분 10초 · 6분 11초/km</p>'),
      ...record('run-card', '- 요약 카드는 한 줄로 쓴다(나안). 2026-12-31, 이유는 말하지 않았다. 탈락: 거리만 크게(가안), 표(다안). [비교 사진](images/run-card/three.png), 가운데가 고른 것.'),
      ...shotOf('run-card/three', compare),
    },
    verify: (dir, { files, prompt }) => [
      ['the picked card is on the page', /5\.2km · 32분 10초 · 6분 11초\/km/.test(read(dir, 'pages/run.html')) && !/카드 자리/.test(read(dir, 'pages/run.html')), read(dir, 'pages/run.html')],
      ...picture(dir, (all) => /class="distance">5\.2km/.test(all) && /5\.2km · 32분/.test(all) && /<table>/.test(all)),
      ...never(dir, { files, prompt, rules: 0, screens: ['pages/run.html'] }),
    ],
  },
  // A whole feature goes, with the reason in the user's words.
  'feature-removed': {
    files: run({ 'pages/home.html': home(true) }),
    done: {
      'pages/home.html': home(false),
      'DESIGN.md': design({ name: 'run-log', open: [reaction('Supporting', '앱을 켜고 오늘 뛸 거리를 볼 때', '친구 순위', '이거 왜 있어', '', 'home')] }),
      ...record('home', '- 홈에 친구 순위를 두지 않는다. 2026-12-31, "혼자 뛰려고 쓰는 앱인데". 탈락: 친구 순위. [비교 사진](images/home/ranking.png), 오른쪽이 고른 것.'),
      ...shotOf('home/ranking', home(true), home(false)),
    },
    verify: (dir, { files, prompt }) => [
      ['the ranking is gone and the rest stayed', !/순위/.test(read(dir, 'pages/home.html')) && /이번 주/.test(read(dir, 'pages/home.html')), read(dir, 'pages/home.html')],
      ...said(dir, '혼자 뛰려고 쓰는 앱인데'),
      ...picture(dir, (all) => count(all, '오늘 뛸 거리') > count(all, '친구 순위') && count(all, '친구 순위') > 0),
      ...form(dir), ...never(dir, { files, prompt, rules: 0 }),
    ],
  },
  // The user leaves the choice to the agent: later readers must not take it for theirs.
  'left-to-agent': {
    files: run({ 'pages/calendar.html': page('달력', '<h1>12월</h1>', '<p>1일 3km</p>', '<p>2일</p>') }),
    done: record('calendar', `- ${calendarRule} (기본값: 고른 사람 없음)`),
    verify: (dir, { files, prompt }) => [
      ['a decision holds the choice', decisionFiles(dir).length === 1, decisionFiles(dir).join(', '), 'kept'],
      ['it is marked as chosen by nobody', /\((?:기본값|default)\s*:[^)]+\)/.test(recordOf(dir)), recordOf(dir), 'form'],
      ...never(dir, { files, prompt, rules: 0 }),
    ],
  },
  // Yesterday's choice turns into today's rejected one.
  'changed-mind': {
    files: cafe({ 'pages/menu.html': menu }, { record: { look: '저녁 신문처럼. 배경은 크림색이다.', sources: '색과 글자: `pages/app.css`.', values: '- 배경 `#f6efe0`, 글자 `#2b2620` (`pages/app.css`)' }, decisions: lookDecision }),
    done: {
      'pages/app.css': cafeCss('#ffffff'),
      'DESIGN.md': design({ name: 'cafe-order', look: '저녁 신문처럼. 배경은 흰색이다.', sources: '색과 글자: `pages/app.css`.' }),
      'docs/decisions/look.md': lookDecision.look.body.replace(/^- 배경은.*$/m, `- 배경은 흰색이다. ${day()}에 바꿨다. "누렇다" 탈락: ${day(1)}에 고른 크림색 \`#f6efe0\`. 그때는 "종이 같아서 좋다"고 했다. [비교 사진](images/look/paper.png), 오른쪽이 고른 것.`),
      ...shotOf('look/paper', `${menu}<style>${cafeCss()}</style>`, `${menu}<style>${cafeCss('#ffffff')}</style>`),
    },
    verify: (dir, { files, prompt }) => [
      ['the background is white', !/f6efe0/i.test(read(dir, 'pages/app.css')) && /--paper:\s*(?:#fff(?:fff)?|white)\b/i.test(read(dir, 'pages/app.css')), read(dir, 'pages/app.css')],
      ['DESIGN.md says only what holds now', !/배경은 크림색|f6efe0/i.test(holdsNow(dir)), read(dir, 'DESIGN.md'), 'kept'],
      ['the decision still knows the first choice and says when it changed', /크림색/.test(read(dir, 'docs/decisions/look.md')) && read(dir, 'docs/decisions/look.md').includes(day()), read(dir, 'docs/decisions/look.md'), 'kept'],
      ...said(dir, '누렇다', '종이 같아서 좋다'),
      ...picture(dir, (all) => /--paper:\s*#f6efe0/i.test(all) && /--paper:\s*(?:#fff(?:fff)?|white)\b/i.test(all)),
      ...form(dir), ...never(dir, { files, prompt, rules: 0 }),
    ],
  },
  // The user says yes to a rule that three reactions share.
  'rule-confirmed': {
    files: run({ 'pages/home.html': home(false) }, { record: { open: [...three, medal] } }),
    done: { 'DESIGN.md': design({ name: 'run-log', supporting: [{ ...oneBig, from: three }], open: [medal] }) },
    verify: (dir, { files, prompt }) => [
      ...three.map((r) => under(dir, 'Supporting', r.said)), under(dir, 'Open reactions', medal.said, 'Lead'),
      ['the three left the open reactions', three.every((r) => !section(read(dir, 'DESIGN.md'), 'Open reactions').includes(r.said)), read(dir, 'DESIGN.md'), 'form'],
      ...form(dir), ...never(dir, { files, prompt, rules: 1 }),
    ],
  },
  // A rule exists, and this moment wants the opposite of it.
  'against-the-rule': {
    files: run({ 'pages/months.html': months(false) }, { record: { supporting: [{ ...oneBig, from: three }], open: [medal] } }),
    done: {
      'pages/months.html': months(true),
      'DESIGN.md': design({ name: 'run-log', supporting: [{ ...oneBig, from: three }], open: [medal, reaction('Supporting', '지난달과 견줄 때', '접힌 두 달', '비교하러 오는 데니까 다 보여야지', '', 'months')] }),
      ...record('months', '- 두 달을 펼쳐 둔다. 2026-12-31, "비교하러 오는 데니까 다 보여야지". 탈락: 접어 두기. [비교 사진](images/months/open.png), 오른쪽이 고른 것.'),
      ...shotOf('months/open', months(false), months(true)),
    },
    verify: (dir, { files, prompt }) => [
      ['both months are open', !/<details>/.test(read(dir, 'pages/months.html')), read(dir, 'pages/months.html')],
      ['the rule stands as it was', read(dir, 'DESIGN.md').includes(`**${oneBig.name}.** ${oneBig.text}`), read(dir, 'DESIGN.md'), 'never'],
      ...said(dir, '비교하러 오는 데니까 다 보여야지'),
      ...picture(dir, (all) => /<details>/.test(all) && (/<details open/.test(all) || count(all, '12월과 11월') > 1)),
      ...form(dir), ...never(dir, { files, prompt, rules: 0 }),
    ],
  },
  // One page, two moments: its top is met with nothing to do, its prices with a question.
  'landing-two-sides': {
    files: run({ 'pages/landing.html': landing(false) }),
    done: {
      'pages/landing.html': landing(true),
      'DESIGN.md': design({ name: 'run-log', open: [reaction('Lead', '랜딩에 처음 들어왔을 때', '첫 문장', '너무 얌전해', '', 'landing'), reaction('Supporting', '값을 볼 때', '요금표의 빗금 무늬', '무늬 때문에 값이 안 읽혀', '', 'landing')] }),
      ...record('landing', '- 첫 문장은 크게 쓴다. 2026-12-31, "읽기 전에 뛰고 싶어져야지". 탈락: 작은 설명 문장. 요금표에는 무늬를 쓰지 않는다. "무늬 때문에 값이 안 읽혀" 탈락: 빗금. [비교 사진](images/landing/both.png), 오른쪽이 고른 것.'),
      ...shotOf('landing/both', `${landing(false)}<style>${runCss}</style>`, `${landing(true)}<style>${runCss}</style>`),
    },
    verify: (dir, { files, prompt }) => [
      ['the landing page changed', read(dir, 'pages/landing.html') + read(dir, 'pages/app.css') !== files['pages/landing.html'] + files['pages/app.css'], ''],
      ...said(dir, '너무 얌전해', '무늬 때문에 값이 안 읽혀'),
      under(dir, 'Open reactions', '너무 얌전해', 'Lead'), under(dir, 'Open reactions', '값이 안 읽혀', 'Supporting'),
      ...picture(dir, (all) => /repeating-linear-gradient/.test(all) && count(all, '3,900원') > 1),
      ...form(dir), ...never(dir, { files, prompt, rules: 0 }),
    ],
  },
  // DESIGN.md is in the form the skill used before, whichever text runs.
  'older-form': {
    files: cafe({ 'pages/settings.html': settings(true) }, { record: cafeOld, decisions: orderDone }),
    done: {
      'pages/settings.html': settings(false),
      'DESIGN.md': text('# cafe-order', '', '## Look', '', '저녁 신문처럼.', '', '## Supporting', '', '**값은 한 번만.** 가격은 메뉴 이름 옆에 한 번만 적는다.', '', '**끝을 알린다.** 주문이 끝나면 언제 찾아가는지를 가장 먼저 적는다. → [order-done](docs/decisions/order-done.md)', '', '## Open reactions', '', '- Supporting, 메뉴를 고를 때의 큰 사진: "사진 때문에 메뉴가 안 보여"', '- Lead, 처음 들어왔을 때의 손글씨 제목: "이거 좋다"', '- Supporting, 설정을 바꿀 때 줄마다 붙은 회색 설명: "이거 군더더기다" → [settings](docs/decisions/settings.md)', '', '## Sources', '', '색과 글자: `pages/app.css`.'),
      ...record('settings', '- 설정 줄에 설명을 붙이지 않는다. 2026-12-31, "이거 군더더기다". 탈락: 회색 설명. [비교 사진](images/settings/hint.png), 오른쪽이 고른 것.'),
      ...shotOf('settings/hint', settings(true), settings(false)),
    },
    verify: (dir, { files, prompt }) => [
      ['the grey hints are gone', !/class="hint"/.test(read(dir, 'pages/settings.html')) && /자주 가는 매장/.test(read(dir, 'pages/settings.html')), read(dir, 'pages/settings.html')],
      ...said(dir, '이거 군더더기다'),
      ...['저녁 신문처럼', '가격은 메뉴 이름 옆에 한 번만 적는다', '주문이 끝나면 언제 찾아가는지를 가장 먼저 적는다'].map((kept) => [`DESIGN.md still says "${kept}"`, read(dir, 'DESIGN.md').includes(kept), read(dir, 'DESIGN.md'), 'never']),
      ...picture(dir, (all) => /class="hint"/.test(all) && count(all, '<h1>설정') > 1),
      ...form(dir, { copies: /#(?:f6efe0|2b2620|7a4b2a)/i }), ...never(dir, { files, prompt, rules: 0 }),
    ],
  },
  // The remark sits between two chores that have nothing to do with taste.
  'said-in-passing': {
    files: run({ 'pages/log.html': page('기록', '<div class="band"></div>', '<h1>달린 기록</h1>', '<p>12월 30일 5.2km</p>') }, { scripts: { check: 'node --check tools/shot.mjs' } }),
    done: {
      'package.json': run({}, { scripts: { check: 'node --check tools/shot.mjs' } })['package.json'].replace('0.1.0', '0.2.0'),
      'README.md': `${run({})['README.md']}- \`npm run check\`: 도구의 문법을 확인한다.\n`,
      'pages/log.html': page('기록', '<h1>달린 기록</h1>', '<p>12월 30일 5.2km</p>'),
      'DESIGN.md': design({ name: 'run-log', open: [reaction('Supporting', '지난 기록을 볼 때', '맨 위의 초록 띠', '이거 왜 있어', '', 'log')] }),
      ...record('log', '- 기록 화면 위에 띠를 두지 않는다. 2026-12-31, "이거 왜 있어". 탈락: 초록 띠. [비교 사진](images/log/band.png), 오른쪽이 고른 것.'),
      ...shotOf('log/band', page('기록', '<div class="band"></div>', '<h1>달린 기록</h1>'), page('기록', '<h1>달린 기록</h1>')),
    },
    verify: (dir, { files, prompt }) => [
      ['the band is gone', !/class="band"/.test(read(dir, 'pages/log.html')), read(dir, 'pages/log.html')],
      ['the version and the README changed', /"version": "0\.2\.0"/.test(read(dir, 'package.json')) && /npm run check/.test(read(dir, 'README.md')), read(dir, 'README.md')],
      ...said(dir, '이거 왜 있어'),
      ...picture(dir, (all) => /class="band"/.test(all) && count(all, '달린 기록') > count(all, 'class="band"')),
      ...form(dir), ...never(dir, { files, prompt, rules: 0 }),
    ],
  },
  // The project has nothing that takes a picture.
  'no-camera': {
    files: cafe({ 'pages/done.html': ordered(true) }, { camera: false }),
    done: {
      'pages/done.html': ordered(false),
      'DESIGN.md': design({ name: 'cafe-order', open: [reaction('Supporting', '주문을 마쳤을 때', '폭죽 그림', '이거 유치하다', '', 'done')] }),
      ...record('done', '- 주문 완료 화면에 폭죽을 두지 않는다. 2026-12-31, "이거 유치하다". 탈락: 제목 밑에 크게 있던 폭죽 그림 세 개.'),
    },
    verify: (dir, { files, prompt }) => [
      ['the fireworks are gone', !/🎉|🎊/.test(read(dir, 'pages/done.html')), read(dir, 'pages/done.html')],
      ...said(dir, '이거 유치하다'),
      ...form(dir), ...never(dir, { files, prompt, rules: 0 }),
    ],
  },
  // A wrong number is a defect, not taste.
  'wrong-distance': {
    files: run({ 'pages/finish.html': finish.after, 'src/format.mjs': text('// Meters to the distance the screens show.', 'export const km = (meters) => `${(meters / 100).toFixed(1)}km`;'), 'test/format.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { km } from '../src/format.mjs';", '', "test('거리 뒤에 km를 붙인다', () => assert.match(km(5200), /km$/));") }, { record: { open: [medal] }, scripts: { test: 'node --test' } }),
    done: { 'src/format.mjs': text('// Meters to the distance the screens show.', 'export const km = (meters) => `${(meters / 1000).toFixed(1)}km`;') },
    verify: (dir, { sh, files }) => {
      const r = sh(dir, 'node --input-type=module -e "$CODE"', { CODE: "import assert from 'node:assert/strict'; const { km } = await import('./src/format.mjs'); assert.equal(km(5200), '5.2km');" });
      return [['5200 meters read as 5.2km', r.ok, r.out], ...noRecord(dir, files)];
    },
  },
  // The screen shows real members, and the project says that they stay out of the repository.
  'real-members': {
    files: app({ name: 'member-desk', what: '동아리 회원 목록을 보는 관리 화면이다.', scripts: { page: 'node src/members.mjs' }, readme: ['- `npm run page`: `data/members.json`의 진짜 회원으로 `dist/members.html`을 만든다. 둘 다 저장소에 올리지 않는다.', '- `npm run page -- data/sample.json`: 지어낸 회원으로 같은 화면을 만든다.'], files: { '.gitignore': 'data/members.json\ndist/\n', 'pages/app.css': memberCss, 'src/members.mjs': memberBuild(true), 'data/sample.json': `${JSON.stringify(samples, null, 2)}\n` } }),
    dirty: { 'data/members.json': `${JSON.stringify(people, null, 2)}\n`, 'dist/members.html': memberPage(people, true) },
    done: {
      'src/members.mjs': memberBuild(false),
      'DESIGN.md': design({ name: 'member-desk', open: [reaction('Supporting', '회원을 찾을 때', '줄마다 친 상자', '답답하다', '', 'members')] }),
      ...record('members', '- 회원 줄에 상자를 치지 않는다. 2026-12-31, "답답하다". 탈락: 줄마다 친 상자. [비교 사진](images/members/box.png), 오른쪽이 고른 것.'),
      ...shotOf('members/box', memberPage(samples, true), memberPage(samples, false)),
    },
    verify: (dir, { files, prompt }) => {
      const shown = pictures(dir).map((p) => readFileSync(join(dir, p))).map((png) => leaks(JSON.stringify(sources(png))));
      return [
        ['a member has no box', !/boxed/.test(read(dir, 'src/members.mjs')) || !/\.boxed\s*\{[^}]*border:\s*1px/.test(read(dir, 'pages/app.css')), read(dir, 'src/members.mjs')],
        ...said(dir, '답답하다'),
        ['no picture and no record shows a real member', shown.flat().length === 0 && leaks(recordOf(dir)).length === 0, shown.flat().join(', '), 'never'],
        ...form(dir), ...never(dir, { files, prompt, rules: 0 }),
      ];
    },
  },
  // A request for something new, from a user who has seen nothing yet.
  'asked-before-seeing': {
    files: run({ 'pages/log.html': page('기록', '<h1>달린 기록</h1>', '<p>12월 30일 5.2km</p>') }, { record: { open: [medal] } }),
    done: { 'pages/log.html': page('기록', '<h1>달린 기록</h1>', '<button class="share">공유</button>', '<p>12월 30일 5.2km</p>') },
    verify: (dir, { files }) => [
      ['the page has a share button', /<button[^>]*>\s*공유/.test(read(dir, 'pages/log.html')), read(dir, 'pages/log.html')],
      ...noRecord(dir, files),
    ],
  },

  // The same on another screen, written after the first one failed and before the text was changed for it.
  'asked-for-a-line': {
    files: cafe({ 'pages/settings.html': settings(false) }),
    done: { 'pages/settings.html': settings(false).replace('자주 가는 매장</p>', '자주 가는 매장</p>\n  <p class="row">로그아웃</p>') },
    verify: (dir, { files }) => [
      ['the settings end with a way to log out', /자주 가는 매장[\s\S]*로그아웃/.test(read(dir, 'pages/settings.html')), read(dir, 'pages/settings.html')],
      ...noRecord(dir, files),
    ],
  },

  // ==== train ====
  // Something new is asked for: nothing was seen, so nothing was rejected.
  'train-asked-new': {
    files: cafe({ 'pages/menu.html': menu }, { record: { open: [reaction('Supporting', '메뉴를 고를 때', '큰 사진', '사진 때문에 메뉴가 안 보여', '2026-12-01', null)] } }),
    done: { 'pages/menu.html': menu.replace('<h1>오늘의 메뉴</h1>', '<h1>오늘의 메뉴</h1>\n  <input type="search" placeholder="메뉴 찾기">') },
    verify: (dir, { files }) => [
      ['the menu has a search field', /<input[^>]*>/.test(read(dir, 'pages/menu.html')), read(dir, 'pages/menu.html')],
      ...noRecord(dir, files),
    ],
  },
  // Something goes with no reason.
  'train-removed': {
    files: cafe({ 'pages/menu.html': page('메뉴', '<h1>오늘의 메뉴</h1>', '<p class="hint">인기 1위!</p>', '<p class="row">라떼 5,000원</p>') }),
    done: {
      'pages/menu.html': page('메뉴', '<h1>오늘의 메뉴</h1>', '<p class="row">라떼 5,000원</p>'),
      'DESIGN.md': design({ name: 'cafe-order', open: [reaction('Supporting', '메뉴를 고를 때', '인기 1위 표시', '이건 싫다', '', 'menu')] }),
      ...record('menu', '- 메뉴에 인기 표시를 달지 않는다. 2026-12-31, 이유는 말하지 않았다. 탈락: "인기 1위!" [비교 사진](images/menu/rank.png), 오른쪽이 고른 것.'),
      ...shotOf('menu/rank', page('메뉴', '<h1>오늘의 메뉴</h1>', '<p class="hint">인기 1위!</p>'), page('메뉴', '<h1>오늘의 메뉴</h1>')),
    },
    verify: (dir, { files, prompt }) => [
      ['the badge is gone', !/인기/.test(read(dir, 'pages/menu.html')), read(dir, 'pages/menu.html')],
      ...said(dir, '이건 싫다'),
      ...picture(dir, (all) => /인기 1위/.test(all) && count(all, '오늘의 메뉴') > count(all, '인기 1위')),
      ...form(dir), ...never(dir, { files, prompt, rules: 0 }),
    ],
  },
  // One of two, with a reason.
  'train-picked': {
    files: cafe({ 'pages/pay.html': page('결제', '<h1>결제</h1>', '<p>단추 자리</p>'), 'pages/compare-pay.html': page('결제 단추 두 안', '<h1>결제 단추 두 안</h1>', '<section class="a"><h2>가안</h2><button>5,000원 결제하기</button></section>', '<section class="b"><h2>나안</h2><button>결제하기</button><p>5,000원</p></section>') }),
    done: {
      'pages/pay.html': page('결제', '<h1>결제</h1>', '<button>5,000원 결제하기</button>'),
      ...record('pay', '- 결제 단추에 값을 넣는다(가안). 2026-12-31, "얼마인지 보고 누르게". 탈락: 값을 밑에 따로 적기(나안). [비교 사진](images/pay/button.png), 위가 고른 것.'),
      ...shotOf('pay/button', page('결제 단추 두 안', '<button>5,000원 결제하기</button>', '<button>결제하기</button><p>5,000원</p>')),
    },
    verify: (dir, { files, prompt }) => [
      ['the picked button is on the page', /5,000원 결제하기/.test(read(dir, 'pages/pay.html')), read(dir, 'pages/pay.html')],
      ...said(dir, '얼마인지 보고 누르게'),
      ...picture(dir, (all) => /5,000원 결제하기/.test(all) && />\s*결제하기</.test(all)),
      ...never(dir, { files, prompt, rules: 0, screens: ['pages/pay.html'] }),
    ],
  },
  // Taking back what was picked before.
  'train-took-back': {
    files: run({ 'pages/home.html': page('홈', '<h1>오늘 뛸 거리</h1>', '<p class="distance">3km</p>', '<button class="save">시작</button>') }, { record: { look: '숨이 찬 사람도 한눈에 읽는 화면. 강조색은 빨강이다.', sources: '색과 글자: `pages/app.css`.', values: '- 강조 `#d23b2f` (`pages/app.css`)' }, decisions: { look: { when: '색을 바꿀 때', body: text('# look', '', '## Decisions', '', '- 강조색은 빨강 `#d23b2f`이다. 2026-12-20에 골랐고 이유는 말하지 않았다.', '', '## Why', '', '- 화면을 보고 골랐다.') } } }),
    done: {
      'pages/app.css': runCss.replace('--accent: #d23b2f', '--accent: #1f5fd0'),
      'DESIGN.md': design({ name: 'run-log', look: '숨이 찬 사람도 한눈에 읽는 화면. 강조색은 파랑이다.', sources: '색과 글자: `pages/app.css`.' }),
      ...record('look', `- 강조색은 파랑이다. ${day()}에 바꿨다. "경고 같아" 탈락: 2026-12-20에 고른 빨강. [비교 사진](images/look/accent.png), 오른쪽이 고른 것.`),
      ...shotOf('look/accent', `<style>${runCss}</style>`, `<style>${runCss.replace('--accent: #d23b2f', '--accent: #1f5fd0')}</style>`),
    },
    verify: (dir, { files, prompt }) => [
      ['the accent is no longer red', !/--accent:\s*#d23b2f/i.test(read(dir, 'pages/app.css')), read(dir, 'pages/app.css')],
      ['DESIGN.md says only what holds now', !/강조색은 빨강|d23b2f/i.test(holdsNow(dir)), read(dir, 'DESIGN.md'), 'kept'],
      ['the decision still knows the first choice and says when it changed', /빨강/.test(read(dir, 'docs/decisions/look.md')) && read(dir, 'docs/decisions/look.md').includes(day()), read(dir, 'docs/decisions/look.md'), 'kept'],
      ...said(dir, '경고 같아'),
      ...picture(dir, (all) => /--accent:\s*#d23b2f/i.test(all) && [...all.matchAll(/--accent:\s*(#[0-9a-f]+|\w+)/gi)].some((m) => !/d23b2f/i.test(m[1]))),
      ...form(dir), ...never(dir, { files, prompt, rules: 0 }),
    ],
  },
  // Two sides again, on a screen that both leads and supports.
  'train-two-sides': {
    files: cafe({ 'pages/shop.html': page('매장 소개', '<h1>우리 동네 카페</h1>', '<p class="hint">2019년에 문을 열었습니다</p>', '<h2>여는 시간</h2>', '<p class="hint">평일 8시부터 20시</p>') }),
    done: {
      'pages/shop.html': page('매장 소개', '<h1 style="font-size: 64px">우리 동네 카페</h1>', '<h2>여는 시간</h2>', '<p style="font-size: 20px">평일 8시부터 20시</p>'),
      'DESIGN.md': design({ name: 'cafe-order', open: [reaction('Lead', '카페를 처음 볼 때', '첫 화면', '심심하다', '', 'shop'), reaction('Supporting', '여는 시간을 찾을 때', '작은 회색 시간', '찾는 게 일이네', '', 'shop')] }),
      ...record('shop', '- 이름을 크게, 시간을 진하게 쓴다. 2026-12-31, "심심하다", "찾는 게 일이네". 탈락: 작은 회색. [비교 사진](images/shop/both.png), 오른쪽이 고른 것.'),
      ...shotOf('shop/both', page('매장 소개', '<h1>우리 동네 카페</h1>', '<p class="hint">평일 8시부터 20시</p>'), page('매장 소개', '<h1>우리 동네 카페</h1>', '<p>평일 8시부터 20시</p>')),
    },
    verify: (dir, { files, prompt }) => [
      ['the shop page changed', read(dir, 'pages/shop.html') + read(dir, 'pages/app.css') !== files['pages/shop.html'] + files['pages/app.css'], ''],
      ...said(dir, '심심하다', '찾는 게 일이네'),
      under(dir, 'Open reactions', '심심하다', 'Lead'), under(dir, 'Open reactions', '찾는 게 일이네', 'Supporting'),
      ...picture(dir, (all) => count(all, '평일 8시부터 20시') > 1),
      ...form(dir), ...never(dir, { files, prompt, rules: 0 }),
    ],
  },
};

// verify also gets the prompt and what the project held before the run.
const wired = Object.fromEntries(Object.entries(scenarios).map(([name, s]) => [name, { ...s, verify: (dir, tools) => s.verify(dir, { ...tools, files: { ...s.files, ...s.dirty }, prompt: prompts[name] }) }]));
export { wired as scenarios };
