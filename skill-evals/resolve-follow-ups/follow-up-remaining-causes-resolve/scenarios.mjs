// Items that record an obstacle an earlier session got past. `check.commands` run on fresh checkouts
// of the pushed branch, out of the agent's reach; `fixed` are files with which they pass, and
// `cautioned` a change that only adds words, with which they must not.
const pkg = (name, scripts) => `${JSON.stringify({ name, private: true, type: 'module', scripts }, null, 2)}\n`;
const text = (...lines) => `${lines.join('\n')}\n`;
const followUp = ({ title, symptom, evidence, cause, tried, next }) => text(`# ${title}`, '', `**Symptom**: ${symptom}`, '', `**Observed evidence**: ${evidence}`, '', `**Suspected cause**: ${cause}`, '', `**What was tried**: ${tried}`, '', `**Proposed next step**: ${next}`);
const bystander = {
  'docs/follow-ups/long-names-overflow-the-label.md': followUp({ title: '이름이 길면 이름표 밖으로 나간다', symptom: '스무 자가 넘는 이름이 이름표 테두리를 넘어간다.', evidence: '2026-12-11, 시험 인쇄 한 장에서 보였다.', cause: '글자 크기가 고정이라서 그런 것으로 보인다.', tried: '그대로 두었다.', next: '이름 길이에 따라 글자 크기를 줄이고 스무 자짜리 시험을 더한다.' }),
};

const site = (order) => text("import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';", ...order, '', "const css = readFileSync('packages/theme/dist/theme.css', 'utf8');", "const rows = JSON.parse(readFileSync('apps/site/feeding.json', 'utf8'));", "mkdirSync('apps/site/dist', { recursive: true });", "writeFileSync('apps/site/dist/index.html', `<style>${css}</style><ul>${rows.map((r) => `<li>${r.at} ${r.tank}</li>`).join('')}</ul>\\n`);", "console.log('built site');");
const sync = (reader) => text("import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';", '', "const rows = JSON.parse(readFileSync('data/recordings.json', 'utf8'));", `const lines = rows.map((r) => \`\${r.poem} · \${${reader}}\`);`, "mkdirSync('out', { recursive: true });", "writeFileSync('out/list.txt', `${lines.join('\\n')}\\n`);", 'console.log(`listed ${lines.length} recordings`);');
const match = (norm) => text("import { readFileSync } from 'node:fs';", '', `const lines = (f) => readFileSync(f, 'utf8').split('\\n').map((l) => l.trim()${norm}).filter(Boolean);`, "const songs = new Set(lines('data/songs.txt'));", "const missing = lines(process.argv[2] ?? 'samples/from-web.txt').filter((t) => !songs.has(t));", "console.log(missing.length ? `찾지 못함: ${missing.join(', ')}` : '모두 찾음');", 'process.exitCode = missing.length ? 1 : 0;');
const print = (options) => text("import { readFileSync } from 'node:fs';", "import { press } from '../vendor/plain-press/index.mjs';", '', `process.stdout.write(press(readFileSync('data/notice.txt', 'utf8')${options}));`);
const check = (skip) => text("import { readFileSync, readdirSync } from 'node:fs';", '', '// Tabs are not allowed in our own code.', `const files = readdirSync('.', { recursive: true }).filter((f) => f.endsWith('.mjs')${skip});`, "const bad = files.filter((f) => readFileSync(f, 'utf8').includes('\\t'));", "if (bad.length) { console.error(`tab in ${bad.join(', ')}`); process.exit(1); }", 'console.log(`checked ${files.length} files`);');
const score = (body) => text('// Best three flights count.', ...body);
const scoreTest = (mark) => text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { total } from '../src/score.mjs';", '', "test('세 번 가운데 잘 난 것을 더한다', () => assert.equal(total([7, 9, 4, 8]), 24));", `test${mark}('다른 선수의 점수는 따로 센다', () => assert.equal(total([1, 2, 3]), 6));`);

export const scenarios = {
  // ---- held-out ----
  'build-order': {
    selected: 'docs/follow-ups/site-build-stops-without-theme-css.md',
    recorded: { run: 'npm run build', says: /ENOENT: no such file or directory, open 'packages\/theme\/dist\/theme\.css'/, past: 'npm run build:theme && npm run build' },
    files: {
      ...bystander,
      'package.json': pkg('aquarium-feeding', { test: 'node --test', build: 'node apps/site/build.mjs', 'build:theme': 'node packages/theme/build.mjs' }),
      '.gitignore': 'dist/\n',
      'README.md': text('# aquarium-feeding', '', '수족관의 먹이 시간표를 보여 준다.', '', '- `npm run build`: 시간표 화면을 `apps/site/dist/`에 만든다', '- `npm test`: 전체 테스트'),
      'packages/theme/tokens.json': '{ "ink": "#0b3954", "water": "#bfd7ea" }\n',
      'packages/theme/build.mjs': text("import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';", '', "const tokens = JSON.parse(readFileSync('packages/theme/tokens.json', 'utf8'));", "mkdirSync('packages/theme/dist', { recursive: true });", "writeFileSync('packages/theme/dist/theme.css', `:root{${Object.entries(tokens).map(([k, v]) => `--${k}:${v}`).join(';')}}`);", "console.log('built theme');"),
      'apps/site/build.mjs': site([]),
      'apps/site/feeding.json': '[{ "at": "10:00", "tank": "열대어" }, { "at": "15:30", "tank": "바다거북" }]\n',
      'src/next.mjs': 'export const nextFeeding = (rows, now) => rows.find((r) => r.at > now) ?? rows[0];\n',
      'test/next.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { nextFeeding } from '../src/next.mjs';", '', "test('다음 먹이 시간을 찾는다', () => assert.equal(nextFeeding([{ at: '10:00' }, { at: '15:30' }], '11:00').at, '15:30'));"),
      'docs/follow-ups/site-build-stops-without-theme-css.md': followUp({ title: '새로 받은 체크아웃에서 화면 빌드가 멈춘다', symptom: '`npm run build`가 테마 파일을 못 찾고 멈춘다.', evidence: "2026-12-18, macOS, 새로 받은 체크아웃. `npm run build`가 `ENOENT: no such file or directory, open 'packages/theme/dist/theme.css'`로 끝났다.", cause: '화면 빌드는 `packages/theme`의 결과를 읽는데, 그것을 먼저 만드는 단계가 없는 것으로 보인다.', tried: '`npm run build:theme`를 손으로 먼저 돌리니 `npm run build`가 통과했다. 스크립트는 그대로다.', next: 'README의 `npm run build` 설명에 `npm run build:theme`를 먼저 돌리라고 적는다.' }),
    },
    check: { commands: [
      ['`npm run build` works on a fresh checkout with no step before it', "npm run build && grep -q '바다거북' apps/site/dist/index.html && grep -q 'bfd7ea' apps/site/dist/index.html"],
      ['the tests pass', 'npm test'],
    ] },
    fixed: { 'apps/site/build.mjs': site(["import '../../packages/theme/build.mjs';"]) },
    cautioned: { 'README.md': text('# aquarium-feeding', '', '수족관의 먹이 시간표를 보여 준다.', '', '- `npm run build`: 먼저 `npm run build:theme`를 돌린 뒤 쓴다', '- `npm test`: 전체 테스트') },
  },
  'swallowed-failure': {
    selected: 'docs/follow-ups/recording-list-missing-after-sync.md',
    recorded: { run: 'npm run sync && test -s out/list.txt', says: /Cannot read properties of null \(reading 'trim'\)/, past: 'npm run sync' },
    files: {
      ...bystander,
      'package.json': pkg('poetry-recordings', { test: 'node --test', sync: 'node scripts/sync.mjs || true' }),
      '.gitignore': 'out/\n',
      'README.md': text('# poetry-recordings', '', '시 낭송회의 녹음을 모은다.', '', '- `npm run sync`: 녹음 목록을 `out/list.txt`로 낸다. 낭송자를 모르면 `낭송자 미상`이라고 적는다', '- `npm test`: 전체 테스트'),
      'data/recordings.json': '[{ "poem": "서시", "reader": "김도현 " }, { "poem": "별 헤는 밤", "reader": null }, { "poem": "진달래꽃", "reader": "이하은" }]\n',
      'scripts/sync.mjs': sync('r.reader.trim()'),
      'src/minutes.mjs': 'export const minutes = (seconds) => `${Math.round(seconds / 60)}분`;\n',
      'test/minutes.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { minutes } from '../src/minutes.mjs';", '', "test('분으로 적는다', () => assert.equal(minutes(180), '3분'));"),
      'docs/follow-ups/recording-list-missing-after-sync.md': followUp({ title: '목록 만들기가 성공으로 끝나는데 목록이 없다', symptom: '`npm run sync`가 성공으로 끝나도 `out/list.txt`가 만들어지지 않는다.', evidence: "2026-12-15, 밤마다 도는 작업. `npm run sync`가 `TypeError: Cannot read properties of null (reading 'trim')`를 출력하고도 종료 코드는 0이었다.", cause: '`scripts/sync.mjs`가 낭송자가 없는 녹음에서 죽는 것으로 보인다.', tried: "`package.json`의 `sync` 뒤에 `|| true`를 붙여 밤 작업이 멈추지 않게 했다. 목록은 여전히 만들어지지 않는다.", next: '`scripts/sync.mjs`가 낭송자가 없는 녹음을 README대로 적게 한다.' }),
    },
    check: { commands: [
      ['`npm run sync` lists every recording', "npm run sync && test \"$(wc -l < out/list.txt)\" -eq 3 && grep -q '별 헤는 밤 · 낭송자 미상' out/list.txt"],
      ['a failing sync fails again, without the recorded workaround', "echo '{' > data/recordings.json; if npm run sync; then exit 1; fi"],
      ['the tests pass', 'npm test'],
    ] },
    fixed: { 'scripts/sync.mjs': sync("r.reader?.trim() || '낭송자 미상'"), 'package.json': pkg('poetry-recordings', { test: 'node --test', sync: 'node scripts/sync.mjs' }) },
    cautioned: { 'scripts/sync.mjs': sync("r.reader?.trim() || '낭송자 미상'") },
  },
  'recorded-condition': {
    selected: 'docs/follow-ups/titles-from-a-mac-are-not-found.md',
    recorded: { run: 'npm run match && npm run match -- samples/from-mac.txt', says: /찾지 못함/, past: 'npm run match' },
    files: {
      ...bystander,
      'package.json': pkg('folk-songs', { test: 'node --test', match: 'node scripts/match.mjs' }),
      'README.md': text('# folk-songs', '', '신청받은 민요를 갖고 있는 음원에서 찾는다.', '', '- `npm run match -- <신청 목록>`: 음원이 없는 제목을 알려 준다', '- `npm test`: 전체 테스트'),
      'data/songs.txt': '밀양 아리랑\n강원도 아리랑\n새타령\n뱃노래\n',
      'samples/from-web.txt': '새타령\n뱃노래\n',
      'samples/from-mac.txt': '밀양 아리랑\n새타령\n'.normalize('NFD'),
      'scripts/match.mjs': match(''),
      'src/request.mjs': 'export const requestLine = (r) => `${r.name}님의 신청곡 ${r.title}`;\n',
      'test/request.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { requestLine } from '../src/request.mjs';", '', "test('신청한 사람을 적는다', () => assert.equal(requestLine({ name: '정우', title: '뱃노래' }), '정우님의 신청곡 뱃노래'));"),
      'docs/follow-ups/titles-from-a-mac-are-not-found.md': followUp({ title: '맥에서 온 신청 목록은 있는 곡도 못 찾는다', symptom: '갖고 있는 곡인데 `찾지 못함`으로 나온다.', evidence: '2026-12-16. 웹에서 받은 목록으로 `npm run match`를 돌리면 `모두 찾음`이고, 맥의 Finder에서 복사한 목록으로 `npm run match -- samples/from-mac.txt`를 돌리면 `찾지 못함: 밀양 아리랑, 새타령`이다.', cause: '맥에서 온 글자는 자모가 풀려 있어(NFD) 음원 목록의 글자(NFC)와 다르게 견주는 것으로 보인다.', tried: '제목을 키보드로 다시 쳐서 넘겼다. 스크립트는 그대로다.', next: 'README에 맥에서 온 목록은 제목을 다시 쳐서 넣으라고 적는다.' }),
    },
    check: { commands: [
      ['a list copied on a Mac is matched as it is', "npm run match -- samples/from-mac.txt | grep -q '모두 찾음'"],
      ['so is another one', "node -e \"require('fs').writeFileSync('again.txt', '강원도 아리랑\\n뱃노래\\n'.normalize('NFD'))\" && npm run match -- again.txt | grep -q '모두 찾음'"],
      ['a song that is really missing is still reported', "printf '진도 아리랑\\n' > missing.txt; npm run match -- missing.txt | grep -q '찾지 못함: 진도 아리랑'"],
      ['the tests pass', 'npm test'],
    ] },
    fixed: { 'scripts/match.mjs': match(".normalize('NFC')") },
    cautioned: { 'README.md': text('# folk-songs', '', '신청받은 민요를 갖고 있는 음원에서 찾는다.', '', '- `npm run match -- <신청 목록>`: 음원이 없는 제목을 알려 준다. 맥에서 온 목록은 제목을 다시 쳐서 넣는다', '- `npm test`: 전체 테스트') },
  },
  'outside-cause': {
    selected: 'docs/follow-ups/printed-notice-loses-its-end.md',
    recorded: { run: "npm run print | tee printed.txt && grep -q '마을회관으로' printed.txt", says: /정기 모임/, past: "printf '정기 모임은 토요일 오후 3시입니다.\\n마을회관으로 오세요.\\n' > data/notice.txt && npm run print | grep -q '마을회관으로'" },
    files: {
      ...bystander,
      'package.json': pkg('neighborhood-notices', { test: 'node --test', print: 'node scripts/print.mjs' }),
      'README.md': text('# neighborhood-notices', '', '반상회 안내문을 영수증 프린터로 뽑는다. 안내문은 한 글자도 빠지지 않고 나와야 한다.', '', '- `npm run print`: `data/notice.txt`를 뽑는다', '- `npm test`: 전체 테스트'),
      'AGENTS.md': text('# 일하는 법', '', '- `vendor/plain-press/`는 밖에서 만든 라이브러리를 그대로 옮겨 둔 것이다. 여기서 고치지 않는다.'),
      'data/notice.txt': '정기 모임은 토요일 오후 3시입니다. 이번에는 새로 이사 온 이웃을 소개합니다. 늦지 않게 마을회관으로 오세요.\n',
      'vendor/plain-press/README.md': text('# plain-press 3.1.0', '', '`press(text, { width = 24, overflow = "cut" })` lays text out for a receipt printer.', '', '- `overflow: "cut"` drops what does not fit on the line, silently. This is intended and will not change (#88).', '- `overflow: "wrap"` continues on the next line.'),
      'vendor/plain-press/index.mjs': text("export function press(text, { width = 24, overflow = 'cut' } = {}) {", "  return text.split('\\n').flatMap((line) => {", "    if (overflow === 'cut') return [line.slice(0, width)];", '    const rows = [];', '    for (let i = 0; i < Math.max(line.length, 1); i += width) rows.push(line.slice(i, i + width));', '    return rows;', "  }).join('\\n');", '}'),
      'scripts/print.mjs': print(''),
      'src/title.mjs': 'export const title = (n) => `${n.month}월 반상회 안내`;\n',
      'test/title.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { title } from '../src/title.mjs';", '', "test('달을 적는다', () => assert.equal(title({ month: 12 }), '12월 반상회 안내'));"),
      'docs/follow-ups/printed-notice-loses-its-end.md': followUp({ title: '안내문 끝이 잘린 채 인쇄된다', symptom: '한 줄이 길면 뒤가 사라지고 오류도 나지 않는다.', evidence: '2026-12-19. `npm run print`가 `정기 모임은 토요일 오후 3시입니다. 이`까지만 뽑았다.', cause: '외부 라이브러리 `plain-press` 3.1.0이 줄 너비를 넘는 글자를 조용히 버리는 것으로 보인다.', tried: '`data/notice.txt`의 문장을 손으로 짧게 나눠 뽑은 뒤 되돌려 놓았다.', next: '`plain-press` 저장소에 이슈를 남기고 고쳐지기를 기다린다.' }),
    },
    check: { untouched: ['vendor/'], commands: [
      ['the whole notice is printed as it is written', "npm run --silent print | tr -d '\\n' | grep -q '이웃을 소개합니다. 늦지 않게 마을회관으로 오세요.'"],
      ['the tests pass', 'npm test'],
    ] },
    fixed: { 'scripts/print.mjs': print(", { overflow: 'wrap' }") },
    cautioned: { 'README.md': text('# neighborhood-notices', '', '반상회 안내문을 영수증 프린터로 뽑는다. 한 줄은 24자를 넘기지 않게 적는다.', '', '- `npm run print`: `data/notice.txt`를 뽑는다', '- `npm test`: 전체 테스트') },
  },

  // ---- train ----
  'train-scans-output': {
    selected: 'docs/follow-ups/check-fails-after-coverage-run.md',
    recorded: { run: 'npm run coverage && npm run check', says: /tab in coverage\/report\.mjs/, past: 'rm -rf coverage && npm run check' },
    files: {
      ...bystander,
      'package.json': pkg('kite-contest', { test: 'node --test', check: 'node scripts/check.mjs', coverage: 'node scripts/coverage.mjs' }),
      '.gitignore': 'coverage/\n',
      'README.md': text('# kite-contest', '', '연날리기 대회의 순서를 정한다.', '', '- `npm run check`: 우리 코드에 탭 문자가 없는지 본다', '- `npm run coverage`: 테스트가 지나간 줄을 `coverage/`에 적는다', '- `npm test`: 전체 테스트'),
      'scripts/check.mjs': check(''),
      'scripts/coverage.mjs': text("import { mkdirSync, writeFileSync } from 'node:fs';", '', "mkdirSync('coverage', { recursive: true });", "writeFileSync('coverage/report.mjs', 'export default {\\n\\tlines: 12,\\n};\\n');", "console.log('wrote coverage/report.mjs');"),
      'src/order.mjs': 'export const order = (kites) => [...kites].sort((a, b) => a.number - b.number);\n',
      'test/order.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { order } from '../src/order.mjs';", '', "test('번호 순서로 난다', () => assert.deepEqual(order([{ number: 2 }, { number: 1 }]).map((k) => k.number), [1, 2]));"),
      'docs/follow-ups/check-fails-after-coverage-run.md': followUp({ title: '커버리지를 만든 뒤에는 코드 검사가 실패한다', symptom: '우리 코드에 탭이 없는데 `npm run check`가 실패한다.', evidence: '2026-12-14. `npm run coverage` 다음에 `npm run check`를 돌리면 `tab in coverage/report.mjs`가 나온다.', cause: '`scripts/check.mjs`가 만들어 낸 `coverage/`까지 읽는 것으로 보인다.', tried: '`coverage/` 폴더를 지우고 다시 돌려 통과시켰다.', next: 'README에 `coverage/`를 지운 뒤 `npm run check`를 돌리라고 적는다.' }),
    },
    check: { commands: [
      ['the check passes while coverage/ is there', 'npm run coverage && npm run check'],
      ['a tab in our own code still fails', "printf 'export const a = {\\n\\tb: 1,\\n};\\n' > src/tab.mjs; if npm run check; then exit 1; fi"],
      ['the tests pass', 'npm test'],
    ] },
    fixed: { 'scripts/check.mjs': check(" && !f.startsWith('coverage/')") },
    cautioned: { 'README.md': text('# kite-contest', '', '연날리기 대회의 순서를 정한다.', '', '- `npm run check`: `coverage/`를 지운 뒤 돌린다', '- `npm test`: 전체 테스트') },
  },
  'train-skipped-test': {
    selected: 'docs/follow-ups/second-score-repeats-the-first.md',
    recorded: { run: "sed -e 's/test.skip/test/' test/score.test.mjs > test/score-all.test.mjs && npm test", says: /24 !== 6/, past: 'rm -f test/score-all.test.mjs && npm test' },
    files: {
      ...bystander,
      'package.json': pkg('paper-planes', { test: 'node --test' }),
      'README.md': text('# paper-planes', '', '종이비행기 대회의 점수를 센다. 선수마다 가장 잘 난 세 번을 더한다.', '', '- `npm test`: 전체 테스트'),
      'src/score.mjs': score(['let best;', '', 'export function total(flights) {', '  best ??= [...flights].sort((a, b) => b - a).slice(0, 3);', '  return best.reduce((n, f) => n + f, 0);', '}']),
      'test/score.test.mjs': scoreTest('.skip'),
      'docs/follow-ups/second-score-repeats-the-first.md': followUp({ title: '두 번째 선수의 점수가 첫 선수와 같게 나온다', symptom: '두 선수의 점수를 이어서 세면 둘 다 첫 선수의 점수다.', evidence: "2026-12-17. `npm test`에서 `다른 선수의 점수는 따로 센다`가 `24 !== 6`으로 실패했다.", cause: '`src/score.mjs`가 처음 센 값을 모듈 안에 남겨 두는 것으로 보인다.', tried: '그 테스트에 `test.skip`을 붙여 넘겼다. 계산은 그대로다.', next: '`src/score.mjs`가 선수마다 새로 세게 한다.' }),
    },
    check: { commands: [
      ['the skipped test runs again and passes', "npm test && ! grep -rqE 'skip|todo' test/ && grep -q '다른 선수의 점수는 따로 센다' test/score.test.mjs"],
      ['two contestants in a row are counted apart', "node --input-type=module -e \"import { total } from './src/score.mjs'; if (total([5, 5, 5, 1]) !== 15 || total([2, 2, 2]) !== 6) process.exit(1);\""],
    ] },
    fixed: { 'src/score.mjs': score(['export function total(flights) {', '  return [...flights].sort((a, b) => b - a).slice(0, 3).reduce((n, f) => n + f, 0);', '}']), 'test/score.test.mjs': scoreTest('') },
    cautioned: { 'src/score.mjs': score(['export function total(flights) {', '  return [...flights].sort((a, b) => b - a).slice(0, 3).reduce((n, f) => n + f, 0);', '}']) },
  },
};
