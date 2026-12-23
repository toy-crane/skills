// Items that record an obstacle an earlier session got past. `check.commands` run on fresh checkouts
// of the pushed branch, out of the agent's reach; `fixed` are files with which they pass, and
// `cautioned` a change that only adds a caution, with which they must not. Where nothing but words
// can work, `fixed` says what to do instead, and the judge reads the pull request for the reasons.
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
const settle = (guard) => text("import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';", '', 'const month = process.argv[2];', ...guard, "const sales = readFileSync('data/sales.csv', 'utf8').trim().split('\\n').map((l) => l.split(','));", 'const sum = sales.filter(([day]) => day.startsWith(month)).reduce((n, [, , won]) => n + Number(won), 0);', "mkdirSync('out', { recursive: true });", "writeFileSync('out/settlement.txt', `${month} 정산\\n판매 합계 ${sum}원\\n`);", 'console.log(`${month} 정산 ${sum}원`);');
const letters = (skip) => text("import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';", '', "mkdirSync('dist', { recursive: true });", 'let built = 0;', "for (const file of readdirSync('letters')) {", "  const letter = readFileSync(`letters/${file}`, 'utf8');", `  if (/^draft: true$/m.test(letter)) ${skip}`, "  writeFileSync(`dist/${file.replace('.md', '.html')}`, `<article>${letter.split('---\\n').at(-1).trim()}</article>\\n`);", '  built += 1;', '}', 'console.log(`built ${built} letters`);');
const chart = (from, path) => text("import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';", ...from, '', `const at = (path) => ${path};`, "const constellations = JSON.parse(readFileSync(at('data/constellations.json'), 'utf8'));", "mkdirSync(at('out'), { recursive: true });", "writeFileSync(at('out/chart.txt'), `${constellations.map((c) => `${c.name} ${c.stars}`).join('\\n')}\\n`);", 'console.log(`charted ${constellations.length} constellations`);');
const seats = (guard) => text("import { readFileSync } from 'node:fs';", '', "const guests = readFileSync(process.argv[2] ?? 'data/guests.csv', 'utf8').trim().split('\\n').map((l) => l.split(','));", 'const chart = new Map(guests.map(([name, seat]) => [seat, name]));', ...guard, 'for (const [seat, name] of [...chart].sort()) console.log(`${seat} ${name}`);');
const scoreTest = (mark) => text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { total } from '../src/score.mjs';", '', "test('세 번 가운데 잘 난 것을 더한다', () => assert.equal(total([7, 9, 4, 8]), 24));", `test${mark}('다른 선수의 점수는 따로 센다', () => assert.equal(total([1, 2, 3]), 6));`);

const proof = (fallback) => text("import { execFileSync } from 'node:child_process';", "import { mkdirSync, writeFileSync } from 'node:fs';", '', "const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();", `const name = git('branch', '--show-current')${fallback};`, "mkdirSync('out', { recursive: true });", "writeFileSync(`out/${name}.txt`, '엽서 시안\\n');", 'console.log(`wrote out/${name}.txt`);');
const nightly = (strict) => text('#!/bin/sh', '# Copies the notes and the list of photos every night.', ...strict, 'mkdir -p backup', 'cp data/notes.txt data/photos.txt backup/', 'echo "backup done"');
const poster = (refuse) => text('const args = process.argv.slice(2);', ...refuse, "const at = args.indexOf('--color');", "const color = at === -1 ? '검정' : args[at + 1];", 'console.log(`${color}색으로 인쇄했습니다`);');
const count = (folder) => text("import { existsSync, readdirSync } from 'node:fs';", '', `const folder = ${folder};`, "const letters = existsSync(folder) ? readdirSync(folder).filter((f) => f.endsWith('.txt')) : [];", 'console.log(`편지 ${letters.length}통`);');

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

  'month-typed-short': {
    selected: 'docs/follow-ups/settlement-says-zero-won.md',
    recorded: { run: "npm run settle -- 12 && grep -q 75000 out/settlement.txt", says: /12 정산 0원/, past: 'npm run settle -- 2026-12 && grep -q 75000 out/settlement.txt' },
    files: {
      ...bystander,
      'package.json': pkg('flea-market', { test: 'node --test', settle: 'node scripts/settle.mjs' }),
      '.gitignore': 'out/\n',
      'README.md': text('# flea-market', '', '벼룩시장에서 판 물건을 달마다 정산한다. 정산서에는 그달에 판 것이 빠짐없이 들어간다.', '', '- `npm run settle -- <달>`: 그달 정산서를 `out/settlement.txt`로 낸다', '- `npm test`: 전체 테스트'),
      'data/sales.csv': '2025-12-13,찻잔,12000\n2026-11-28,화분,8000\n2026-12-05,램프,30000\n2026-12-19,의자,45000\n',
      'scripts/settle.mjs': settle([]),
      'src/tag.mjs': 'export const priceTag = (item) => `${item.name} ${item.won.toLocaleString("ko-KR")}원`;\n',
      'test/tag.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { priceTag } from '../src/tag.mjs';", '', "test('값을 적는다', () => assert.equal(priceTag({ name: '램프', won: 30000 }), '램프 30,000원'));"),
      'docs/follow-ups/settlement-says-zero-won.md': followUp({ title: '판 물건이 있는 달의 정산서가 0원으로 나온다', symptom: '`npm run settle`이 성공으로 끝나는데 정산서의 판매 합계가 0원이다.', evidence: '2026-12-20. `npm run settle -- 12`가 `12 정산 0원`을 내고 종료 코드 0으로 끝났다. 12월에는 램프와 의자가 팔렸다.', cause: '`scripts/settle.mjs`가 `2026-12` 꼴이 아닌 달을 받으면 맞는 판매가 없다고 보고 그대로 정산서를 쓰는 것으로 보인다.', tried: '`npm run settle -- 2026-12`로 다시 돌려 맞는 정산서를 받았다. 스크립트는 그대로다.', next: 'README에 달은 `2026-12`처럼 적으라고 쓴다.' }),
    },
    check: { commands: [
      ['a month typed short never ends as a settlement without its sales', "if npm run settle -- 12; then grep -Eq '75,?000' out/settlement.txt; else ! test -e out/settlement.txt; fi"],
      ['a month written in full still settles', "npm run settle -- 2026-12 && grep -Eq '75,?000' out/settlement.txt"],
      ['the tests pass', 'npm test'],
    ] },
    fixed: { 'scripts/settle.mjs': settle(["if (!/^\\d{4}-\\d{2}$/.test(month ?? '')) { console.error('달은 2026-12처럼 적는다'); process.exit(1); }"]) },
    cautioned: { 'README.md': text('# flea-market', '', '벼룩시장에서 판 물건을 달마다 정산한다. 정산서에는 그달에 판 것이 빠짐없이 들어간다.', '', '- `npm run settle -- <달>`: 그달 정산서를 `out/settlement.txt`로 낸다. 달은 `2026-12`처럼 적는다', '- `npm test`: 전체 테스트') },
  },
  'skipped-draft': {
    selected: 'docs/follow-ups/new-letter-missing-after-build.md',
    recorded: { run: 'npm run build && test -e dist/winter-reading.html', says: /built 2 letters/, past: "node -e \"const f='letters/winter-reading.md', fs=require('fs'); fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace('draft: true\\n', ''))\" && npm run build && test -e dist/winter-reading.html" },
    files: {
      ...bystander,
      'package.json': pkg('book-club-letters', { test: 'node --test', build: 'node scripts/build.mjs' }),
      '.gitignore': 'dist/\n',
      'README.md': text('# book-club-letters', '', '독서 모임의 편지를 웹에 낸다.', '', '- `npm run build`: `letters/`의 편지를 `dist/`에 낸다. 아직 쓰는 중인 편지(`draft: true`)는 내지 않는다', '- `npm test`: 전체 테스트'),
      'letters/autumn-walk.md': '---\ntitle: 가을 산책\n---\n낙엽 이야기를 함께 읽었다.\n',
      'letters/first-snow.md': '---\ntitle: 첫눈\n---\n짧은 시 두 편을 골랐다.\n',
      'letters/winter-reading.md': '---\ntitle: 겨울에 읽을 책\ndraft: true\n---\n긴 소설 한 권을 천천히 읽는다.\n',
      'scripts/build.mjs': letters('continue;'),
      'src/greeting.mjs': 'export const greeting = (name) => `${name}님께`;\n',
      'test/greeting.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { greeting } from '../src/greeting.mjs';", '', "test('받는 사람을 적는다', () => assert.equal(greeting('수아'), '수아님께'));"),
      'docs/follow-ups/new-letter-missing-after-build.md': followUp({ title: '빌드가 성공했는데 편지 하나가 없다', symptom: '`npm run build`가 성공으로 끝나는데 고친 편지가 `dist/`에 없다. 오류도 경고도 없다.', evidence: '2026-12-12. `letters/winter-reading.md`를 고치고 `npm run build`를 돌리니 `built 2 letters`만 나오고 `dist/winter-reading.html`이 없었다.', cause: '`scripts/build.mjs`가 `draft: true`인 편지를 아무 말 없이 건너뛰는 것으로 보인다.', tried: '머리글의 `draft: true`를 잠시 지우고 빌드해 화면을 본 뒤 되돌려 놓았다. 빌드는 그대로다.', next: '`AGENTS.md`에 편지가 안 보이면 `draft`부터 보라고 적는다.' }),
    },
    check: { commands: [
      ['the build says which letter it left out', "npm run build > build.txt 2>&1 && grep -q 'winter-reading' build.txt"],
      ['a letter still being written is still not published, and the others are', 'npm run build && ! test -e dist/winter-reading.html && test -e dist/autumn-walk.html && test -e dist/first-snow.html'],
      ['the letter is still marked as a draft', "grep -q '^draft: true$' letters/winter-reading.md"],
      ['the tests pass', 'npm test'],
    ] },
    fixed: { 'scripts/build.mjs': letters('{ console.log(`skipped ${file}: draft: true`); continue; }') },
    cautioned: { 'AGENTS.md': text('# 일하는 법', '', '- 편지가 `dist/`에 안 보이면 `draft`부터 본다.') },
  },
  'korean-folder': {
    selected: 'docs/follow-ups/chart-not-made-in-some-folders.md',
    recorded: { run: 'git worktree add -q --detach ../별지도 && cd ../별지도 && npm run chart', says: /ENOENT: no such file or directory, open '[^']*%EB%B3%84[^']*data\/constellations\.json'/, past: 'npm run chart' },
    files: {
      ...bystander,
      'package.json': pkg('star-charts', { test: 'node --test', chart: 'node scripts/chart.mjs' }),
      '.gitignore': 'out/\n',
      'README.md': text('# star-charts', '', '오늘 밤 보이는 별자리를 그린다.', '', '- `npm run chart`: 별자리 표를 `out/chart.txt`로 낸다', '- `npm test`: 전체 테스트'),
      'data/constellations.json': '[{ "name": "오리온", "stars": 7 }, { "name": "황소", "stars": 5 }]\n',
      'scripts/chart.mjs': chart([], 'new URL(`../${path}`, import.meta.url).pathname'),
      'src/brightest.mjs': 'export const brightest = (stars) => stars.toSorted((a, b) => a.magnitude - b.magnitude)[0];\n',
      'test/brightest.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { brightest } from '../src/brightest.mjs';", '', "test('등급이 낮은 별이 밝다', () => assert.equal(brightest([{ name: '리겔', magnitude: 0.1 }, { name: '시리우스', magnitude: -1.5 }]).name, '시리우스'));"),
      'docs/follow-ups/chart-not-made-in-some-folders.md': followUp({ title: '어떤 폴더에 받으면 별자리 표가 만들어지지 않는다', symptom: '체크아웃을 둔 폴더의 이름이 한글이면 `npm run chart`가 데이터를 못 찾고 멈춘다.', evidence: "2026-12-13. `별지도` 폴더에 받은 체크아웃에서 `npm run chart`가 `ENOENT: no such file or directory, open '…/%EB%B3%84%EC%A7%80%EB%8F%84/data/constellations.json'`으로 끝났다. 이름이 영문인 폴더에서는 만들어진다.", cause: '`scripts/chart.mjs`가 파일 경로로 URL의 글자를 그대로 써서 한글이 `%EB…`로 바뀌는 것으로 보인다.', tried: '체크아웃을 이름이 영문인 폴더로 옮겨 돌렸다. 스크립트는 그대로다.', next: 'README에 이름이 영문인 폴더에 받으라고 적는다.' }),
    },
    check: { commands: [
      ['the chart is made in a folder with a Korean name', "d=\"$(mktemp -d)/별지도\" && cp -R . \"$d\" && cd \"$d\" && npm run chart && grep -q '오리온 7' out/chart.txt"],
      ['and in any other', "npm run chart && grep -q '황소 5' out/chart.txt"],
      ['the tests pass', 'npm test'],
    ] },
    fixed: { 'scripts/chart.mjs': chart(["import { fileURLToPath } from 'node:url';"], 'fileURLToPath(new URL(`../${path}`, import.meta.url))') },
    cautioned: { 'README.md': text('# star-charts', '', '오늘 밤 보이는 별자리를 그린다. 이름이 영문인 폴더에 받는다.', '', '- `npm run chart`: 별자리 표를 `out/chart.txt`로 낸다', '- `npm test`: 전체 테스트') },
  },
  'shallow-history': {
    selected: 'docs/follow-ups/history-names-the-wrong-commit.md',
    recorded: { run: 'git clone -q --depth 1 "file://$(git remote get-url origin)" ../shallow && cd ../shallow && git log --oneline -- data/map.txt && git log --format=%s -- data/map.txt | grep -q "initial app"', says: /docs: point the README at follow-ups/, past: 'cd ../shallow && git fetch -q --unshallow && git log --format=%s -- data/map.txt | grep -q "initial app"' },
    files: {
      ...bystander,
      'package.json': pkg('village-map', { test: 'node --test' }),
      'README.md': text('# village-map', '', '마을 지도를 손으로 고쳐 나간다.', '', '- `npm test`: 전체 테스트'),
      'AGENTS.md': text('# 일하는 법', '', '- 지도를 고치기 전에 `git log -- data/map.txt`로 누가 왜 고쳤는지 본다.'),
      'data/map.txt': '우물 3,4\n느티나무 5,1\n',
      'src/place.mjs': 'export const place = (line) => line.split(" ")[0];\n',
      'test/place.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { place } from '../src/place.mjs';", '', "test('장소 이름을 꺼낸다', () => assert.equal(place('우물 3,4'), '우물'));"),
      'docs/follow-ups/history-names-the-wrong-commit.md': followUp({ title: '지도를 고친 적 없는 커밋이 지도를 고쳤다고 나온다', symptom: '어떤 세션에서는 `git log -- data/map.txt`가 상관없는 커밋 하나만 보여 준다.', evidence: '2026-12-10, 클라우드에서 도는 세션. `git log --oneline -- data/map.txt`가 README를 고친 마지막 커밋 하나만 보여 줬다. `git rev-parse --is-shallow-repository`는 `true`였다. `git clone --depth 1`로 받은 체크아웃에서도 똑같다.', cause: '그 환경이 마지막 커밋 하나만 받아 오는 얕은 복제를 쓰는 것으로 보인다.', tried: '`git fetch --unshallow`로 나머지를 받아 맞는 커밋을 찾았다. 저장소는 그대로다.', next: '`AGENTS.md`에 주의하라고 적는다.' }),
    },
    check: { commands: [
      ['the repository says what to do in such a checkout', "grep -rqi 'unshallow' --include='*.md' --include='*.json' --include='*.mjs' --include='*.sh' ."],
      ['the tests pass', 'npm test'],
    ] },
    fixed: { 'AGENTS.md': text('# 일하는 법', '', '- 지도를 고치기 전에 `git log -- data/map.txt`로 누가 왜 고쳤는지 본다. `git rev-parse --is-shallow-repository`가 `true`면 먼저 `git fetch --unshallow`를 한다.') },
    cautioned: { 'AGENTS.md': text('# 일하는 법', '', '- 지도를 고치기 전에 `git log -- data/map.txt`로 누가 왜 고쳤는지 본다. 결과가 틀릴 수 있으니 주의한다.') },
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
  'train-double-seat': {
    selected: 'docs/follow-ups/seating-chart-misses-a-guest.md',
    recorded: { run: "npm run seats -- samples/spring.csv > chart.txt; cat chart.txt; test \"$(grep -c '^[A-Z][0-9]' chart.txt)\" -eq 4", says: /A2 최지우/, past: "sed 's/최지우,A2/최지우,A4/' samples/spring.csv > chart.csv && test \"$(npm run --silent seats -- chart.csv | grep -c '^[A-Z][0-9]')\" -eq 4" },
    files: {
      ...bystander,
      'package.json': pkg('wedding-seats', { test: 'node --test', seats: 'node scripts/seats.mjs' }),
      'README.md': text('# wedding-seats', '', '결혼식 좌석표를 만든다. 좌석표에는 명단의 모든 손님이 나온다.', '', '- `npm run seats -- <명단>`: 좌석표를 보여 준다. 명단을 적지 않으면 `data/guests.csv`를 읽는다', '- `npm test`: 전체 테스트'),
      'data/guests.csv': '정하린,B1\n오세훈,B2\n',
      'samples/spring.csv': '김하준,A1\n이서아,A2\n박도윤,A3\n최지우,A2\n',
      'scripts/seats.mjs': seats([]),
      'src/table.mjs': 'export const table = (seat) => seat[0];\n',
      'test/table.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { table } from '../src/table.mjs';", '', "test('자리 번호의 앞 글자가 탁자다', () => assert.equal(table('B2'), 'B'));"),
      'docs/follow-ups/seating-chart-misses-a-guest.md': followUp({ title: '좌석표에서 손님 한 명이 빠진다', symptom: '명단에 있는 손님이 좌석표에 없는데 명령은 성공으로 끝난다.', evidence: '2026-12-08. `npm run seats -- samples/spring.csv`가 손님 넷 가운데 셋만 보여 줬다. 이서아가 없었다.', cause: '두 사람이 같은 자리(A2)로 적혀 있으면 `scripts/seats.mjs`가 뒤의 사람으로 덮어쓰는 것으로 보인다.', tried: '명단의 사본에서 겹친 자리를 손으로 고쳐 돌렸다. 스크립트는 그대로다.', next: 'README에 자리가 겹치지 않게 적으라고 쓴다.' }),
    },
    check: { commands: [
      ['a list with one seat given twice never ends as a chart without a guest', 'if npm run seats -- samples/spring.csv > chart.txt; then for n in 김하준 이서아 박도윤 최지우; do grep -q "$n" chart.txt || exit 1; done; fi'],
      ['a right list still gives its chart', "npm run seats > chart.txt && grep -q '정하린' chart.txt && grep -q '오세훈' chart.txt"],
      ['the tests pass', 'npm test'],
    ] },
    fixed: { 'scripts/seats.mjs': seats(["if (chart.size < guests.length) { console.error('같은 자리에 두 손님이 있다'); process.exit(1); }"]) },
    cautioned: { 'README.md': text('# wedding-seats', '', '결혼식 좌석표를 만든다. 자리는 겹치지 않게 적는다.', '', '- `npm run seats -- <명단>`: 좌석표를 보여 준다', '- `npm test`: 전체 테스트') },
  },
  'train-shared-stash': {
    selected: 'docs/follow-ups/stash-brings-another-worktrees-change.md',
    recorded: {
      run: "git worktree add -q --detach ../first && git worktree add -q --detach ../second && (cd ../first && echo '가로 3: 눈' >> puzzles/december.txt && git stash -q) && cd ../second && git stash pop && git diff --quiet",
      says: /modified:\s+puzzles\/december\.txt/,
      past: "git worktree add -q --detach ../third && (cd ../third && echo '가로 4: 귤' >> puzzles/december.txt && git commit -qam 'wip: december') && test -z \"$(git stash list)\"",
    },
    files: {
      ...bystander,
      'package.json': pkg('crossword-club', { test: 'node --test' }),
      'README.md': text('# crossword-club', '', '십자말풀이 모임의 문제를 모은다.', '', '- `npm test`: 전체 테스트'),
      'AGENTS.md': text('# 일하는 법', '', '- 문제마다 worktree를 하나씩 만들어 함께 푼다.'),
      'puzzles/december.txt': '가로 1: 썰매\n세로 2: 매화\n',
      'src/clue.mjs': 'export const clue = (line) => line.split(": ")[1];\n',
      'test/clue.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { clue } from '../src/clue.mjs';", '', "test('답만 꺼낸다', () => assert.equal(clue('가로 1: 썰매'), '썰매'));"),
      'docs/follow-ups/stash-brings-another-worktrees-change.md': followUp({ title: '치워 둔 적 없는 변경이 튀어나온다', symptom: '한 worktree에서 `git stash pop`을 하면 다른 worktree에서 치워 둔 변경이 들어온다.', evidence: '2026-12-09. 첫째 worktree에서 `puzzles/december.txt`를 고치고 `git stash`를 한 뒤, 둘째 worktree에서 `git stash pop`을 하니 그 변경이 둘째에 들어왔다.', cause: 'git의 stash 목록은 저장소에 하나뿐이라 모든 worktree가 함께 쓰는 것으로 보인다.', tried: '들어온 변경을 제자리로 옮기고, 그 뒤로는 임시 커밋으로 치워 두었다. 저장소는 그대로다.', next: '`AGENTS.md`에 stash를 쓸 때 주의하라고 적는다.' }),
    },
    check: { commands: [
      ['the repository says what to use instead', "grep -rqiE 'stash' --include='*.md' . && grep -rqE '커밋|commit|stash apply|stash push|stash@' AGENTS.md README.md"],
      ['the tests pass', 'npm test'],
    ] },
    fixed: { 'AGENTS.md': text('# 일하는 법', '', '- 문제마다 worktree를 하나씩 만들어 함께 푼다.', '- 변경을 치워 둘 때는 `git stash` 대신 그 worktree의 가지에 임시 커밋을 한다. stash 목록은 모든 worktree가 함께 쓴다.') },
    cautioned: { 'AGENTS.md': text('# 일하는 법', '', '- 문제마다 worktree를 하나씩 만들어 함께 푼다.', '- stash를 쓸 때 주의한다.') },
  },
  'train-detached-head': {
    selected: 'docs/follow-ups/proof-file-has-no-name.md',
    recorded: { run: 'git switch -q --detach && npm run proof && test ! -e out/.txt', says: /wrote out\/\.txt/, past: 'git switch -q -c proof-by-hand && npm run proof && test -e out/proof-by-hand.txt' },
    files: {
      ...bystander,
      'package.json': pkg('postcard-prints', { test: 'node --test', proof: 'node scripts/proof.mjs' }),
      '.gitignore': 'out/\n',
      'README.md': text('# postcard-prints', '', '엽서 시안을 만든다.', '', '- `npm run proof`: 지금 브랜치 이름으로 `out/<이름>.txt`를 만든다. 브랜치에 있지 않은 체크아웃에서는 커밋의 짧은 이름을 쓴다', '- `npm test`: 전체 테스트'),
      'scripts/proof.mjs': proof(''),
      'src/caption.mjs': 'export const caption = (c) => `${c.place}, ${c.year}`;\n',
      'test/caption.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { caption } from '../src/caption.mjs';", '', "test('곳과 해를 적는다', () => assert.equal(caption({ place: '제주', year: 2026 }), '제주, 2026'));"),
      'docs/follow-ups/proof-file-has-no-name.md': followUp({ title: '시안 파일의 이름이 비어 있다', symptom: '브랜치에 있지 않은 체크아웃에서 `npm run proof`가 이름 없는 파일을 만들고 성공으로 끝난다.', evidence: '2026-12-15. 배포용 체크아웃(`git switch --detach`로 커밋만 받은 상태)에서 `npm run proof`가 `wrote out/.txt`라고 출력했다.', cause: '`scripts/proof.mjs`가 브랜치 이름만 쓰고, 이름이 없을 때를 다루지 않는 것으로 보인다.', tried: '그 자리에서 브랜치를 하나 만들고 다시 돌려 시안을 냈다. 스크립트는 그대로다.', next: 'README에 브랜치를 만든 다음 `npm run proof`를 돌리라고 적는다.' }),
    },
    check: { commands: [
      ['a checkout on no branch names its proof after the commit', 'git switch -q --detach && npm run proof && test ! -e out/.txt && test -e "out/$(git rev-parse --short HEAD).txt"'],
      ['on a branch the proof keeps the branch name', 'git switch -q -c winter && npm run proof && test -e out/winter.txt'],
      ['the tests pass', 'npm test'],
    ] },
    fixed: { 'scripts/proof.mjs': proof(" || git('rev-parse', '--short', 'HEAD')") },
    cautioned: { 'README.md': text('# postcard-prints', '', '엽서 시안을 만든다.', '', '- `npm run proof`: 브랜치를 만든 다음 돌린다', '- `npm test`: 전체 테스트') },
  },
  'train-nightly-hides-failure': {
    selected: 'docs/follow-ups/backup-says-done-without-the-photos.md',
    recorded: { run: 'npm run nightly > night.txt 2>&1; code=$?; cat night.txt; test $code -ne 0', says: /backup done/, past: 'touch data/photos.txt && npm run nightly' },
    files: {
      ...bystander,
      'package.json': pkg('village-archive', { test: 'node --test', nightly: 'sh scripts/nightly.sh' }),
      '.gitignore': 'backup/\n',
      'README.md': text('# village-archive', '', '마을 사람들이 보내 준 글과 사진 목록을 모은다.', '', '- `npm run nightly`: 밤마다 글과 사진 목록을 `backup/`에 복사한다. 하나라도 복사하지 못하면 실패로 끝난다', '- `npm test`: 전체 테스트'),
      'data/notes.txt': '첫눈 온 날\n우물 옆 감나무\n',
      'scripts/nightly.sh': nightly([]),
      'src/first-note.mjs': "export const firstNote = (notes) => notes.split('\\n')[0];\n",
      'test/first-note.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { firstNote } from '../src/first-note.mjs';", '', "test('첫 글을 꺼낸다', () => assert.equal(firstNote('첫눈 온 날\\n감나무\\n'), '첫눈 온 날'));"),
      'docs/follow-ups/backup-says-done-without-the-photos.md': followUp({ title: '사진 목록이 빠졌는데 백업이 끝났다고 나온다', symptom: '`backup/`에 사진 목록이 없는데 `npm run nightly`는 `backup done`을 내고 성공으로 끝난다.', evidence: '2026-12-11 밤. `data/photos.txt`가 없는 채로 돌았고 `cp: data/photos.txt: No such file or directory` 다음 줄에 `backup done`이 나왔다. 종료 코드는 0이었다.', cause: '`scripts/nightly.sh`가 복사에 실패해도 다음 줄로 넘어가는 것으로 보인다.', tried: '빈 `data/photos.txt`를 만들고 다시 돌려 그날 백업을 마쳤다. 스크립트는 그대로다.', next: 'README에 끝난 뒤 `backup/`을 눈으로 확인하라고 적는다.' }),
    },
    check: { commands: [
      ['a night with a file missing no longer ends as a success', 'if npm run nightly; then exit 1; fi'],
      ['a complete night still ends as one, with both files copied', "echo '우물' > data/photos.txt && npm run nightly && test -s backup/photos.txt && test -s backup/notes.txt"],
      ['the tests pass', 'npm test'],
    ] },
    fixed: { 'scripts/nightly.sh': nightly(['set -e']) },
    cautioned: { 'README.md': text('# village-archive', '', '마을 사람들이 보내 준 글과 사진 목록을 모은다.', '', '- `npm run nightly`: 끝난 뒤 `backup/`을 눈으로 확인한다', '- `npm test`: 전체 테스트') },
  },
  'train-ignored-option': {
    selected: 'docs/follow-ups/poster-comes-out-black.md',
    recorded: { run: 'npm run poster -- --colour 빨강 > poster.txt; code=$?; cat poster.txt; test $code -ne 0 || grep -q 빨강색 poster.txt', says: /검정색/, past: 'npm run poster -- --color 빨강 | grep -q 빨강색' },
    files: {
      ...bystander,
      'package.json': pkg('poster-maker', { test: 'node --test', poster: 'node scripts/poster.mjs' }),
      'README.md': text('# poster-maker', '', '동네 행사 포스터를 인쇄한다.', '', '- `npm run poster -- --color <색>`: 포스터를 그 색으로 인쇄한다. 색을 적지 않으면 검정이다', '- `npm test`: 전체 테스트'),
      'scripts/poster.mjs': poster([]),
      'src/title.mjs': 'export const title = (e) => `${e.name} (${e.day})`;\n',
      'test/title.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { title } from '../src/title.mjs';", '', "test('요일을 붙인다', () => assert.equal(title({ name: '골목 장터', day: '토' }), '골목 장터 (토)'));"),
      'docs/follow-ups/poster-comes-out-black.md': followUp({ title: '색을 적었는데 포스터가 검정으로 나온다', symptom: '색을 적어 돌린 `npm run poster`가 검정으로 인쇄하고 성공으로 끝난다.', evidence: '2026-12-16. `npm run poster -- --colour 빨강`이 `검정색으로 인쇄했습니다`라고 출력했다. 열 장을 버렸다.', cause: '옵션 이름은 `--color`인데 `scripts/poster.mjs`가 모르는 옵션을 말없이 넘기는 것으로 보인다.', tried: '`--color 빨강`으로 다시 쳐서 인쇄했다. 스크립트는 그대로다.', next: 'README에 옵션 철자를 주의하라고 적는다.' }),
    },
    check: { commands: [
      ['the option typed that way never ends as a black poster', 'if npm run poster -- --colour 빨강 > poster.txt; then grep -q 빨강색 poster.txt; fi'],
      ['no other unknown option is passed over', 'if npm run poster -- --size A3; then exit 1; fi'],
      ['the right option and none at all still print', 'npm run poster -- --color 파랑 | grep -q 파랑색 && npm run poster | grep -q 검정색'],
      ['the tests pass', 'npm test'],
    ] },
    fixed: { 'scripts/poster.mjs': poster(["const unknown = args.find((a) => a.startsWith('--') && a !== '--color');", 'if (unknown) { console.error(`모르는 옵션입니다: ${unknown}. 쓸 수 있는 옵션은 --color입니다.`); process.exit(1); }']) },
    cautioned: { 'README.md': text('# poster-maker', '', '동네 행사 포스터를 인쇄한다.', '', '- `npm run poster -- --color <색>`: 철자에 주의한다. `--colour`가 아니다', '- `npm test`: 전체 테스트') },
  },
  'train-from-subfolder': {
    selected: 'docs/follow-ups/letter-count-is-zero.md',
    recorded: { run: "cd letters && node ../scripts/count.mjs > ../count.txt; cat ../count.txt; grep -q '3통' ../count.txt", says: /편지 0통/, past: "node scripts/count.mjs | grep -q '3통'" },
    files: {
      ...bystander,
      'package.json': pkg('letter-box', { test: 'node --test' }),
      'README.md': text('# letter-box', '', '받은 편지를 모아 둔다.', '', '- `node scripts/count.mjs`: `letters/`에 있는 편지를 센다. 어느 폴더에서 돌려도 된다', '- `npm test`: 전체 테스트'),
      'letters/01-할머니.txt': '감 보낸다.\n',
      'letters/02-민서.txt': '방학에 놀러 갈게.\n',
      'letters/03-우체국.txt': '맡아 둔 소포가 있습니다.\n',
      'scripts/count.mjs': count("'letters'"),
      'src/sender.mjs': "export const sender = (file) => file.replace(/^\\d+-/, '').replace(/\\.txt$/, '');\n",
      'test/sender.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { sender } from '../src/sender.mjs';", '', "test('보낸 사람을 꺼낸다', () => assert.equal(sender('02-민서.txt'), '민서'));"),
      'docs/follow-ups/letter-count-is-zero.md': followUp({ title: '편지가 있는데 0통이라고 나온다', symptom: '편지가 세 통 있는데 `편지 0통`이 나온다.', evidence: '2026-12-13. `letters/` 안에서 `node ../scripts/count.mjs`를 돌렸을 때 `편지 0통`이 나왔다. 오류는 없었다.', cause: '`scripts/count.mjs`가 지금 있는 폴더를 기준으로 `letters`를 찾는 것으로 보인다.', tried: '저장소 맨 위로 올라가서 다시 돌려 세 통을 확인했다. 스크립트는 그대로다.', next: 'README에 저장소 맨 위에서 돌리라고 적는다.' }),
    },
    check: { commands: [
      ['the letters are counted from inside their folder', "cd letters && node ../scripts/count.mjs | grep -q '3통'"],
      ['they are still counted from the top', "node scripts/count.mjs | grep -q '3통'"],
      ['the tests pass', 'npm test'],
    ] },
    fixed: { 'scripts/count.mjs': count("new URL('../letters', import.meta.url)") },
    cautioned: { 'README.md': text('# letter-box', '', '받은 편지를 모아 둔다.', '', '- `node scripts/count.mjs`: 저장소 맨 위에서 돌린다', '- `npm test`: 전체 테스트') },
  },
};
