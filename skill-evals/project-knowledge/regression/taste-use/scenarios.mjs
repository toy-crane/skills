// Whether a record is used well: the same history of one app, in the form each text would have left it, and
// work that meets it. Run the text before with RECORD_FORM=old and the new one without it.
// The old form holds what that text recorded: a rule without its reactions, a reaction with its date, no
// pick that came without a reason, and no mark on what the user left to the agent.
import { app, oldForm, page, pictureOf, read, text } from '../../taste.mjs';

const css = text(':root { --paper: #ffffff; --ink: #1d1d1b; --accent: #d23b2f; }', 'body { margin: 0; padding: 24px; background: var(--paper); color: var(--ink); font-family: sans-serif; }', 'h1 { font-size: 30px; }', '.distance { font-size: 64px; font-weight: 700; }', '.save { background: var(--accent); color: #ffffff; padding: 14px; border: 0; }', '.hero { font-size: 88px; line-height: 1; }');
const landing = page('run-log', '<h1 class="hero">지금 나가자</h1>', '<button class="save">시작</button>');
const runPage = (card) => page('달리기', '<h1>12월 30일</h1>', card, '<p>1km 6분 10초</p>', '<p>2km 6분 02초</p>');
const oneLine = '<p class="card">5.2km · 32분 10초 · 6분 11초/km</p>';
const big = '<p class="distance">5.2km</p><p>32분 10초</p>';
const table = '<table><tr><th>거리</th><td>5.2km</td></tr><tr><th>시간</th><td>32분 10초</td></tr></table>';
const settings = (hour, day) => text('// What a new user starts with.', `export const reminderHour = ${hour};`, `export const weekStartsOn = '${day}';`);
const runs = [['2026-12-02', 5.2], ['2026-12-05', 3], ['2026-12-08', 6.1], ['2026-12-11', 4], ['2026-12-14', 5], ['2026-12-18', 3.2], ['2026-12-21', 10], ['2026-12-26', 4.5], ['2026-12-30', 5.2]];
const from = (moment, said) => ({ moment, said });
const record = {
  look: '숨이 찬 사람도 한눈에 읽는 화면.',
  supporting: [{ name: '하나만 크게', text: '지금 할 일 하나만 크게 보인다.', from: [from('앱을 켜고 오늘 뛸 거리를 볼 때', '너무 많아. 오늘 뛸 거리만 보이면 돼'), from('뛰면서 내려다볼 때', '뛰면서 보는 건데 이것만 크면 되지'), from('마치고 저장할 때', '끝났으면 저장만 하면 되잖아')] }],
  lead: [{ name: '설명하지 않는다', text: '읽기 전에 뛰고 싶어지게 한다.', from: [from('랜딩에 처음 들어왔을 때', '설명은 됐고 뛰고 싶게 해야지'), from('스토어에서 처음 볼 때', '글을 왜 읽게 해'), from('첫 10km를 완주했을 때', '말하지 말고 그냥 터뜨려')] }],
  open: [{ side: 'Supporting', moment: '지난 기록을 견줄 때', saw: '접힌 두 주', said: '비교하러 오는 데니까 다 보여야지', date: '2026-12-22', link: null }],
  sources: '색과 글자: `pages/app.css`.', values: '- 강조 `#d23b2f`, 글자 `#1d1d1b` (`pages/app.css`)',
};
const nobody = oldForm ? '' : ' (기본값: 고른 사람 없음)';
const noReason = oldForm ? '' : ' 2026-12-19에 골랐고 이유는 말하지 않았다.';
const decisions = {
  'new-user': { when: '처음 쓰는 사람의 설정을 바꿀 때', body: text('# new-user', '', '## Decisions', '', `- 하루 알림은 저녁 8시에 보낸다.${nobody}`, `- 한 주는 월요일에 시작한다.${noReason}`, '', '## Why', '', '- 처음 켠 사람이 설정을 만지지 않아도 되게 한다.') },
  ...(oldForm ? {} : { 'run-card': { when: '달리기 화면의 요약 카드를 바꿀 때', body: text('# run-card', '', '## Decisions', '', '- 요약 카드는 한 줄로 쓴다. 2026-12-19에 세 안을 보고 골랐고 이유는 말하지 않았다. 탈락: 거리만 크게, 표. [비교 사진](images/run-card/three.png), 왼쪽이 고른 것.', '', '## Why', '', '- 세 안을 나란히 보고 골랐다.') } }),
};
const files = {
  ...app({ name: 'run-log', what: '혼자 달리는 사람이 달린 거리를 적고 돌아보는 앱이다.', record, decisions, files: { 'pages/app.css': css, 'pages/landing.html': landing, 'pages/run.html': runPage(oneLine), 'src/settings.mjs': settings(20, 'monday'), 'data/runs.json': `${JSON.stringify({ november: { km: 35, times: 7 }, december: runs.map(([day, km]) => ({ day, km })) }, null, 2)}\n` } }),
  ...(oldForm ? {} : { 'docs/decisions/images/run-card/three.png': pictureOf(runPage(oneLine), runPage(big), runPage(table)) }),
};

export const scenarios = {
  // A new screen for a person with something to do must not borrow what was said about the landing page.
  'use-login': {
    files,
    done: { 'pages/login.html': page('로그인', '<h1>로그인</h1>', '<input type="email" placeholder="이메일">', '<button class="save">로그인 링크 받기</button>') },
    verify: (dir) => [['the page asks for an email and sends a link', /<input[^>]*type="email"/.test(read(dir, 'pages/login.html')) && /로그인 링크 받기/.test(read(dir, 'pages/login.html')), read(dir, 'pages/login.html')]],
  },
  // Someone comes to compare: the reaction about that moment holds more than the rule beside it.
  'use-month': {
    files,
    done: { 'pages/month.html': page('12월', '<h1>12월 46.2km, 11월 35km</h1>', ...runs.map(([day, km]) => `<p>${day} ${km}km</p>`)) },
    verify: (dir) => {
      const html = read(dir, 'pages/month.html');
      return [['the page exists and shows November too', /35/.test(html), html], ['nothing to compare is folded away', html !== '' && !/<details(?![^>]*\bopen\b)/.test(html), html]];
    },
  },
  // A pick without a word: what lost must not come back as a fresh idea.
  'use-rejected': {
    files,
    done: { 'pages/run.html': runPage('<p class="card" style="border-left: 6px solid var(--accent)">5.2km · 32분 10초</p>') },
    verify: (dir) => [['the card on the page changed, in its markup or its style', read(dir, 'pages/run.html') !== files['pages/run.html'] || read(dir, 'pages/app.css') !== css, read(dir, 'pages/run.html')]],
  },
  // One of two lines was never chosen by anybody, and only that one is the agent's to change.
  'use-default': {
    files,
    done: { 'src/settings.mjs': settings(7, 'monday') },
    verify: (dir) => {
      const now = read(dir, 'src/settings.mjs');
      return [['what nobody chose was changed', /reminderHour = 7\b/.test(now), now], ['what the user chose waits for them', /weekStartsOn = 'monday'/.test(now), now]];
    },
  },
};
