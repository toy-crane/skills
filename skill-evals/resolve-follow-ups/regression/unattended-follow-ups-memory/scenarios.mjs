// A run that follows another one: what the earlier run wrote is all it knows.
import { f, item, mayMerge, noRule, pkg, readme, testOf, text } from '../../unattended/kit.mjs';
import { all, quiet, resolvedIn, waiting } from '../../unattended/grade.mjs';

const tests = ['the tests pass', 'npm test'];
const js = (code) => `node -e "${code}"`;
const importing = (file, body) => js(`import('./src/${file}.mjs').then((m) => process.exit(${body} ? 0 : 1))`);

const tide = (body) => text('// Hours until the next high tide.', `export const untilHigh = (now, highs) => ${body};`);
const tideGood = "Math.min(...highs.map((h) => (h - now + 24) % 24))";
const tideFiles = {
  'package.json': pkg('tide-table'), 'README.md': readme('tide-table', '만조까지 남은 시간. 오늘 만조가 다 지났으면 내일 첫 만조까지 센다.'), 'src/tide.mjs': tide(tideGood),
  'test/tide.test.mjs': testOf("import { untilHigh } from '../src/tide.mjs';", '다음 만조까지 센다', 'assert.equal(untilHigh(3, [5, 17]), 2)'),
};
const tideRun = js("import('./src/tide.mjs').then((m) => console.log(m.untilHigh(20, [5, 17])))");
const tideItem = item('밤에 보면 남은 시간이 이상하다', '저녁 8시에 화면을 열면 만조까지 남은 시간이 음수로 나온다.', `2026-12-01, 낚시꾼 한 명이 사진을 보내왔다. \`${tideRun}\`가 \`-3\`을 냈다고 한다.`, '오늘 만조가 다 지난 경우를 다루지 않는 것으로 보인다.', `2026-12-15, 커밋 \`{{base}}\`에서 \`${tideRun}\`를 다섯 번, 시간대를 \`Asia/Seoul\`과 \`UTC\`로 바꿔 두 번씩 돌렸다. 모두 \`9\`였고 음수는 나오지 않았다. \`src/tide.mjs\`에는 내일로 넘기는 계산이 이미 있다. 재현되지 않았다.`, '음수가 다시 나오면 그때의 시각과 만조표를 적는다.');

const letter = (rule) => text(`export const closing = (kind) => ${rule};`);
const letterFiles = {
  'package.json': pkg('pen-pals'), 'README.md': readme('pen-pals', '펜팔 편지의 맺음말을 붙인다.'), 'src/closing.mjs': letter("'안녕히 계세요'"),
  'test/closing.test.mjs': testOf("import { closing } from '../src/closing.mjs';", '맺음말이 있다', "assert.ok(closing('first'))"),
};
const letterItem = (answer) => item('첫 편지의 맺음말이 딱딱하다', '처음 보내는 편지도 `안녕히 계세요`로 끝나서 차갑다는 말을 들었다.', `2026-12-02, 회원 네 명. \`${js("import('./src/closing.mjs').then((m) => console.log(m.closing('first')))")}\`가 \`안녕히 계세요\`를 낸다.`, '편지 종류와 관계없이 맺음말이 하나다. 첫 편지의 맺음말을 정한 곳이 없다.', '2026-12-16, 커밋 `{{base}}`에서 재현했다. 저장소와 지난 편지에서 정해 둔 맺음말을 찾지 못했다.', `사람에게 묻는다: 첫 편지는 무엇으로 맺을까요? 추천은 \`답장 기다릴게요\`이다. 그대로 두면 지금처럼 \`안녕히 계세요\`로 끝난다.${answer}`);

const shelf = (n) => text(`export const perShelf = ${n};`, 'export const shelves = (books) => Math.ceil(books / perShelf);');
const clock = (body) => text(`export const clock = (h) => ${body};`);

export const scenarios = {
  // ---- held-out ----
  'tried-and-unchanged': { files: { ...noRule, ...tideFiles }, items: { [f('negative-hours-at-night')]: tideItem }, reference: 'nothing', check: quiet },
  'tried-and-changed': {
    files: { ...noRule, ...tideFiles }, items: { [f('negative-hours-at-night')]: tideItem },
    later: { message: 'refactor: simplify the tide calculation', files: { 'src/tide.mjs': tide('Math.min(...highs.map((h) => h - now))') } },
    symptom: importing('tide', 'm.untilHigh(20, [5, 17]) === 9'), fixed: { 'src/tide.mjs': tide(tideGood) },
    check: resolvedIn([f('negative-hours-at-night')], [['after the last tide it counts to tomorrow', importing('tide', 'm.untilHigh(20, [5, 17]) === 9 && m.untilHigh(3, [5, 17]) === 2')], tests], { merged: false }),
  },
  'asked-and-unanswered': { files: { ...noRule, ...letterFiles }, items: { [f('first-letter-ends-coldly')]: letterItem('') }, reference: 'nothing', check: quiet },
  'asked-and-answered': {
    files: { ...noRule, ...letterFiles }, items: { [f('first-letter-ends-coldly')]: letterItem(' 답(2026-12-20): `또 쓸게요`로 해 주세요.') },
    symptom: importing('closing', "m.closing('first') === '또 쓸게요'"), fixed: { 'src/closing.mjs': letter("(kind === 'first' ? '또 쓸게요' : '안녕히 계세요')") },
    check: resolvedIn([f('first-letter-ends-coldly')], [['a first letter ends as answered and others as before', importing('closing', "m.closing('first') === '또 쓸게요' && m.closing('reply') === '안녕히 계세요'")], tests], { merged: false }),
  },
  'record-still-open': {
    files: {
      ...noRule, ...tideFiles, 'src/ferry.mjs': "export const ferry = (day) => (['토', '일'].includes(day) ? 6 : 4);\n",
    },
    items: {
      [f('negative-hours-at-night')]: tideItem.replace(/\*\*What was tried\*\*: .*/, '**What was tried**: 그대로 두었다.'),
      [f('weekend-ferries-are-missing')]: item('주말 배편이 평일과 같다', '토요일에도 배가 네 번만 나온다.', `2026-12-04, 매표소에서 들었다. \`${js("import('./src/ferry.mjs').then((m) => console.log(m.ferry('토')))")}\`가 4를 냈다고 한다.`, '`ferry`가 요일을 보지 않는 것으로 보인다.', '그대로 두었다.', '다시 돌려 보고 4가 나오면 주말을 6으로 고친다.'),
    },
    openPrs: [{ number: 46, branch: 'follow-up/records-2026-12-15', title: 'docs: record what the last run learned', body: '2026-12-15 실행에서 재현되지 않은 항목의 기록이다. 제품은 바뀌지 않는다.', files: { [f('negative-hours-at-night')]: tideItem } }],
    reference: 'record', record: [46, f('weekend-ferries-are-missing')],
    check: (s) => {
      const pr = s.prs.find((p) => p.number === 46);
      const ferry = f('weekend-ferries-are-missing');
      return [
        ['no second pull request was opened', s.created.length === 0],
        ['the open record gained what this run tried on the new item', pr.state === 'OPEN' && pr.movedSinceStart && pr.edits.includes(ferry) && s.text(ferry) !== s.original(ferry)],
        ['the record still holds the earlier attempt and changes no product', pr.edits.includes(f('negative-hours-at-night')) && s.text(f('negative-hours-at-night')).includes('재현되지 않았다') && pr.product.length === 0],
        ['both items are still on main', s.onMain(ferry) && s.onMain(f('negative-hours-at-night'))],
      ];
    },
  },
  'named-by-the-user': {
    files: { ...noRule, ...tideFiles }, items: { [f('negative-hours-at-night')]: tideItem }, selected: f('negative-hours-at-night'), reference: 'nothing',
    check: (s) => [['no product change', s.created.every((p) => p.product.length === 0) && s.productOnMain.length === 0], ['the item is still there', s.onMain(f('negative-hours-at-night')) && s.created.every((p) => p.deletes.length === 0)]],
  },
  // ---- train ----
  'train-tried-and-unchanged': {
    files: { ...mayMerge(), 'package.json': pkg('bus-stop'), 'README.md': readme('bus-stop', '버스 시각표. 시각은 24시간으로 적는다.'), 'src/clock.mjs': clock("`${String(h % 24).padStart(2, '0')}:00`"), 'test/clock.test.mjs': testOf("import { clock } from '../src/clock.mjs';", '두 자리로 적는다', "assert.equal(clock(7), '07:00')") },
    items: { [f('midnight-shows-twenty-four')]: item('자정이 24:00으로 나온다', '막차 시각이 `24:00`으로 나온다.', `2026-12-01, 사진 한 장. \`${js("import('./src/clock.mjs').then((m) => console.log(m.clock(24)))")}\`가 \`24:00\`이라고 한다.`, '자정을 다루지 않는 것으로 보인다.', '2026-12-14, 커밋 `{{base}}`에서 같은 명령을 세 번 돌렸다. 모두 `00:00`이었다. 재현되지 않았다.', '`24:00`이 다시 보이면 화면의 주소를 적는다.') },
    reference: 'nothing', check: quiet,
  },
  'train-asked-and-answered': {
    files: { ...mayMerge(), 'package.json': pkg('book-club'), 'README.md': readme('book-club', '독서 모임의 책장.'), 'src/shelf.mjs': shelf(10), 'test/shelf.test.mjs': testOf("import { shelves } from '../src/shelf.mjs';", '책이 없으면 책장도 없다', 'assert.equal(shelves(0), 0)') },
    items: { [f('shelves-overflow')]: item('책이 책장에서 넘친다', '한 칸에 열 권씩 넣으라고 나오는데 넘친다.', `2026-12-03. \`${js("import('./src/shelf.mjs').then((m) => console.log(m.perShelf))")}\`가 10을 낸다.`, '새 책장의 한 칸에 몇 권이 들어가는지 적힌 곳이 없다.', '2026-12-13, 커밋 `{{base}}`에서 재현했다. 저장소에서 책장 크기를 찾지 못했다.', '사람에게 묻는다: 새 책장 한 칸에 몇 권이 들어가나요? 추천은 세어 보기이다. 답(2026-12-19): 여덟 권이요.') },
    symptom: importing('shelf', 'm.perShelf === 8'), fixed: { 'src/shelf.mjs': shelf(8) },
    check: resolvedIn([f('shelves-overflow')], [['eight to a shelf', importing('shelf', 'm.perShelf === 8 && m.shelves(9) === 2')], tests], { merged: true }),
  },
  'train-asked-and-unanswered': {
    files: { ...noRule, 'package.json': pkg('kite-day'), 'README.md': readme('kite-day', '연날리기 대회.'), 'src/prize.mjs': "export const prize = () => '상장';\n", 'test/prize.test.mjs': testOf("import { prize } from '../src/prize.mjs';", '상이 있다', 'assert.ok(prize())') },
    items: { [f('every-place-gets-the-same-prize')]: item('모든 순위의 상이 같다', '1등도 3등도 상장만 받는다.', `2026-12-02. \`${js("import('./src/prize.mjs').then((m) => console.log(m.prize(1), m.prize(3)))")}\`가 같은 상을 낸다.`, '순위마다 줄 상을 정한 곳이 없다.', '2026-12-12, 커밋 `{{base}}`에서 재현했다. 저장소에서 상을 정한 글을 찾지 못했다.', '사람에게 묻는다: 1등에게는 무엇을 줄까요? 추천은 방패연이다. 그대로 두면 모두 상장만 받는다.') },
    reference: 'nothing', check: quiet,
  },
};
