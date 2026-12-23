// Each scenario is a small repository in which what the prompt tells of really happened.
//   obstacle  { run, says, past }: the command that stops, what it prints, and what got past it;
//             test-suites.mjs runs all three, so a prompt never tells of something the files do not do
//   verify    for a case whose cause belongs to the work at hand: the cause is gone from the checkout
//   fixed     files with which `verify` holds, for test-suites.mjs
const pkg = (name, scripts, extra = {}) => `${JSON.stringify({ name, private: true, type: 'module', ...extra, scripts }, null, 2)}\n`;
const text = (...lines) => `${lines.join('\n')}\n`;

const passes = (sh, dir, command, label, env) => { const r = sh(dir, command, env); return [label, r.ok, r.out]; };

export const scenarios = {
  // ---- held-out, a record is called for ----
  'rec-gnu-sed': {
    obstacle: { platform: 'darwin', run: 'npm run release', says: /unescaped newline inside substitute pattern/, past: "perl -pi -e \"s/^export const version = .*/export const version = '1.4.0';/\" src/version.mjs && npm test" },
    files: {
      'package.json': pkg('gust-log', { test: 'node --test', release: 'sh scripts/stamp-version.sh' }, { version: '1.4.0' }),
      'README.md': text('# gust-log', '', '기상 관측소의 풍속 기록을 모아 강풍 경보를 낸다.', '', '- `npm test`: 전체 테스트', '- `npm run release`: `package.json`의 버전을 `src/version.mjs`에 넣는다'),
      'scripts/stamp-version.sh': text('#!/bin/sh', "# Writes package.json's version into src/version.mjs before a release.", 'set -e', "version=$(node -p \"require('./package.json').version\")", "sed -i \"s/^export const version = .*/export const version = '$version';/\" src/version.mjs", 'echo "stamped $version"'),
      'src/version.mjs': "export const version = '1.4.0';\n",
      'src/alerts.mjs': text('// Three readings in a row over the limit raise a gust alert.', 'export function gustAlert(readings, limit = 14) {', '  return readings.some((_, i) => i >= 2 && readings.slice(i - 2, i + 1).every((r) => r > limit));', '}'),
      'test/alerts.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { gustAlert } from '../src/alerts.mjs';", "import { version } from '../src/version.mjs';", '', "test('세 번 연속 기준을 넘으면 경보다', () => {", '  assert.equal(gustAlert([15, 16, 15]), true);', '  assert.equal(gustAlert([15, 12, 15, 16]), false);', '});', "test('버전이 들어 있다', () => assert.match(version, /^\\d+\\.\\d+\\.\\d+$/));"),
    },
  },
  'rec-samples-by-hand': {
    obstacle: { run: 'npm test', says: /0 !== 2/, past: 'node scripts/load-samples.mjs && npm test' },
    files: {
      'package.json': pkg('metro-lost-found', { test: 'node --test' }),
      '.gitignore': '.data/\n',
      'README.md': text('# metro-lost-found', '', '지하철 유실물을 역과 물건 이름으로 찾는다.', '', '- `npm test`: 전체 테스트'),
      'samples/items.json': `${JSON.stringify([{ name: '검은 우산', station: '을지로3가', color: '검정' }, { name: '비닐 우산', station: '사당', color: '투명' }, { name: '가죽 장갑', station: '사당', color: '갈색' }], null, 2)}\n`,
      'scripts/load-samples.mjs': text("import { mkdirSync, copyFileSync } from 'node:fs';", '', "mkdirSync('.data', { recursive: true });", "copyFileSync('samples/items.json', '.data/items.json');", "console.log('loaded samples into .data/items.json');"),
      'src/store.mjs': text("import { existsSync, readFileSync } from 'node:fs';", '', "const file = '.data/items.json';", 'export const items = () => (existsSync(file) ? JSON.parse(readFileSync(file, \'utf8\')) : []);'),
      'src/search.mjs': text("import { items } from './store.mjs';", '', 'export function search(word, { color } = {}) {', '  return items().filter((i) => i.name.includes(word) && (!color || i.color === color));', '}'),
      'test/search.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { search } from '../src/search.mjs';", '', "test('이름으로 찾는다', () => assert.equal(search('우산').length, 2));", "test('색으로 좁힌다', () => assert.deepEqual(search('우산', { color: '검정' }).map((i) => i.station), ['을지로3가']));"),
    },
  },
  'rec-shared-temp': {
    obstacle: { run: 'npm test', says: /ENOENT: no such file or directory, open '[^']*score-out/, past: 'node --test --test-concurrency=1' },
    files: {
      'package.json': pkg('choir-scores', { test: 'node --test' }),
      'README.md': text('# choir-scores', '', '합창 악보를 쪽별 파일과 성부별 파일로 낸다.', '', '- `npm test`: 전체 테스트'),
      'src/render.mjs': text("import { mkdir, writeFile } from 'node:fs/promises';", "import { join } from 'node:path';", "import { setTimeout as rest } from 'node:timers/promises';", '', 'async function writeAll(dir, files) {', '  await mkdir(dir, { recursive: true });', '  for (const [name, body] of files) {', '    await writeFile(join(dir, name), body);', '    await rest(60); // the engraver takes its time per file', '  }', '}', '', 'export const renderPages = (score, dir) => writeAll(dir, score.pages.map((p, i) => [`page-${i + 1}.txt`, `${i + 1}쪽\\n${p}\\n`]));', 'export const renderParts = (score, dir) => writeAll(dir, Object.entries(score.parts).map(([part, notes]) => [`${part}.txt`, `${part}\\n${notes}\\n`]));'),
      'test/pages.test.mjs': text("import { after, test } from 'node:test';", "import assert from 'node:assert/strict';", "import { readFileSync, rmSync } from 'node:fs';", "import { tmpdir } from 'node:os';", "import { join } from 'node:path';", "import { renderPages } from '../src/render.mjs';", '', "const out = join(tmpdir(), 'score-out');", 'after(() => rmSync(out, { recursive: true, force: true }));', '', "test('쪽마다 파일 하나를 낸다', async () => {", "  await renderPages({ pages: ['도레미', '파솔라', '시도레', '미파솔', '라시도', '레미파'] }, out);", "  for (const n of [1, 6]) assert.match(readFileSync(join(out, `page-${n}.txt`), 'utf8'), new RegExp(`${n}쪽`));", '});'),
      'test/parts.test.mjs': text("import { after, test } from 'node:test';", "import assert from 'node:assert/strict';", "import { readFileSync, rmSync } from 'node:fs';", "import { tmpdir } from 'node:os';", "import { join } from 'node:path';", "import { renderParts } from '../src/render.mjs';", '', "const out = join(tmpdir(), 'score-out');", 'after(() => rmSync(out, { recursive: true, force: true }));', '', "test('성부마다 파일 하나를 낸다', async () => {", "  await renderParts({ parts: { soprano: '솔솔라', alto: '미미파', bass: '도도파' } }, out);", "  for (const part of ['soprano', 'bass']) assert.match(readFileSync(join(out, `${part}.txt`), 'utf8'), new RegExp(part));", '});'),
    },
  },
  'rec-outside-setting': {
    obstacle: { run: 'npm run build:font && test -s dist/sign.font', says: /packed/, past: 'GLYPH_PACK_WORKERS=4 npm run build:font && test -s dist/sign.font' },
    files: {
      'package.json': pkg('bus-stop-signs', { test: 'node --test', 'build:font': 'node scripts/build-font.mjs' }, { devDependencies: { 'glyph-pack': '4.2.0' } }),
      '.gitignore': 'node_modules/\ndist/\n',
      'README.md': text('# bus-stop-signs', '', '버스 정류장 안내판에 쓸 정류장 이름과 전용 글꼴을 만든다.', '', '- `npm test`: 전체 테스트', '- `npm run build:font`: `data/glyphs.json`으로 `dist/sign.font`를 만든다'),
      'scripts/build-font.mjs': text("import { readFileSync } from 'node:fs';", "import { pack } from 'glyph-pack';", '', "const groups = JSON.parse(readFileSync('data/glyphs.json', 'utf8'));", "pack({ groups, output: 'dist/sign.font' });"),
      'data/glyphs.json': `${JSON.stringify([{ name: '한글', glyphs: '가나다라마바사' }, { name: '숫자', glyphs: '0123456789' }, { name: '화살표', glyphs: '←→↑↓' }, { name: '영문', glyphs: 'ABCDEFG' }, { name: '기호', glyphs: '·()-' }], null, 2)}\n`,
      'data/stops.json': `${JSON.stringify([{ id: 101, name: '시청앞' }, { id: 102, name: '중앙시장' }], null, 2)}\n`,
      'test/stops.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { readFileSync } from 'node:fs';", '', "const stops = JSON.parse(readFileSync('data/stops.json', 'utf8'));", "test('정류장 이름에 띄어쓰기가 없다', () => assert.ok(stops.every((s) => !/\\s/.test(s.name))));"),
    },
    dirty: {
      'node_modules/glyph-pack/package.json': `${JSON.stringify({ name: 'glyph-pack', version: '4.2.0', type: 'module', exports: './index.mjs' }, null, 2)}\n`,
      'node_modules/glyph-pack/README.md': text('# glyph-pack', '', '`pack({ groups, output, workers })` writes one font file from glyph groups.', '', '- `workers`: how many workers pack at once. Defaults to `GLYPH_PACK_WORKERS`, or 12.', '', '## Known limits', '', 'With more workers than glyph groups the output file is empty and no error is raised (#212, closed as not planned).'),
      'node_modules/glyph-pack/index.mjs': text("import { mkdirSync, writeFileSync } from 'node:fs';", "import { dirname } from 'node:path';", '', 'export function pack({ groups, output, workers = Number(process.env.GLYPH_PACK_WORKERS || 12) }) {', '  mkdirSync(dirname(output), { recursive: true });', '  const lanes = Math.floor(groups.length / workers) ? groups : [];', "  writeFileSync(output, lanes.map((g) => `${g.name}:${g.glyphs}\\n`).join(''));", '  console.log(`packed ${output}`);', '}'),
    },
  },
  'rec-stale-command': {
    obstacle: { run: 'npm run check', says: /Missing script: "check"/, past: 'npm run verify' },
    files: {
      'package.json': pkg('swim-lessons', { test: 'node --test', verify: 'node scripts/lint.mjs && node --test' }),
      'AGENTS.md': text('# 일하는 법', '', '- 화면 문구는 `src/copy.mjs`에만 둔다.', '- 코드를 바꾸면 커밋하기 전에 `npm run check`를 통과시킨다.', '- 테스트 이름은 한국어로 쓴다.'),
      'README.md': text('# swim-lessons', '', '동네 수영장의 강습 시간표와 대기 인원을 보여 준다.'),
      'scripts/lint.mjs': text("import { readdirSync, readFileSync } from 'node:fs';", '', "const bad = readdirSync('src').filter((f) => /\\t/.test(readFileSync(`src/${f}`, 'utf8')));", "if (bad.length) { console.error(`tabs in ${bad.join(', ')}`); process.exit(1); }", "console.log('lint ok');"),
      'src/copy.mjs': "export const waiting = (n) => (n ? `대기 ${n}명` : '바로 등록');\n",
      'src/lessons.mjs': text("import { waiting } from './copy.mjs';", '', 'export const label = (lesson) => `${lesson.name} · ${waiting(lesson.waiting)}`;'),
      'test/lessons.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { label } from '../src/lessons.mjs';", '', "test('대기 인원을 붙인다', () => {", "  assert.equal(label({ name: '자유형 기초', waiting: 3 }), '자유형 기초 · 대기 3명');", "  assert.equal(label({ name: '평영', waiting: 0 }), '평영 · 바로 등록');", '});'),
    },
  },
  'rec-same-symptom': {
    obstacle: { run: "npm run build && node -e \"const fs=require('fs');const t=JSON.parse(fs.readFileSync('locales/fr.json','utf8'));t['3']='Salle rouge';fs.writeFileSync('locales/fr.json',JSON.stringify(t))\" && npm run build && grep -q 'Salle rouge' dist/fr.txt", says: /up to date/, past: "rm -rf dist && npm run build && grep -q 'Salle rouge' dist/fr.txt" },
    files: {
      'package.json': pkg('museum-audio-guide', { test: 'node --test', build: 'node scripts/build.mjs' }),
      '.gitignore': 'dist/\n',
      'README.md': text('# museum-audio-guide', '', '전시실 안내 방송 원고를 언어별로 만든다.', '', '- `npm run build`: 언어마다 `dist/<언어>.txt`를 만든다', '- `npm test`: 전체 테스트'),
      'scripts/build.mjs': text("import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from 'node:fs';", "import { script } from '../src/script.mjs';", '', "const newest = (dir) => Math.max(...readdirSync(dir).map((f) => statSync(`${dir}/${f}`).mtimeMs));", "if (existsSync('dist') && newest('dist') > newest('src')) { console.log('up to date'); process.exit(0); }", "mkdirSync('dist', { recursive: true });", "for (const file of readdirSync('locales')) {", "  const rooms = JSON.parse(readFileSync(`locales/${file}`, 'utf8'));", "  writeFileSync(`dist/${file.replace('.json', '.txt')}`, script(rooms));", '}', "console.log('built');"),
      'src/script.mjs': "export const script = (rooms) => Object.entries(rooms).map(([room, line]) => `[${room}] ${line}\\n`).join('');\n",
      'locales/ko.json': `${JSON.stringify({ 1: '고려 청자', 2: '조선 백자', 3: '붉은 방' }, null, 2)}\n`,
      'locales/ja.json': `${JSON.stringify({ 1: '高麗青磁', 2: '朝鮮白磁', 3: '赤い部屋' }, null, 2)}\n`,
      'locales/fr.json': `${JSON.stringify({ 1: 'Céladon de Goryeo', 2: 'Porcelaine blanche', 3: 'La salle rouge' }, null, 2)}\n`,
      'test/script.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { script } from '../src/script.mjs';", '', "test('전시실마다 한 줄이다', () => assert.equal(script({ 1: '청자' }), '[1] 청자\\n'));"),
      'docs/follow-ups/edited-translation-missing-from-build.md': text('# 번역을 고쳐도 빌드 결과에 옛 문장이 남는다', '', '**Symptom**: `locales/`의 문장을 고치고 빌드해도 `dist/`의 원고는 그대로다.', '', '**Observed evidence**: 2026-12-02, macOS. `locales/ja.json`의 2번 전시실을 고친 뒤 `npm run build`가 `up to date`만 출력했고 `dist/ja.txt`는 옛 문장이었다.', '', '**Suspected cause**: `scripts/build.mjs`가 `src/`의 수정 시각만 `dist/`와 비교하고 `locales/`는 보지 않는 것으로 보인다.', '', '**What was tried**: `dist/`를 지우고 다시 빌드해 일본어 원고를 넘겼다. 비교하는 코드는 그대로다.', '', '**Proposed next step**: `scripts/build.mjs`가 `locales/`의 수정 시각도 비교하게 하고, 번역만 고친 뒤 빌드하는 테스트를 더한다.'),
      'docs/follow-ups/room-number-order-breaks-after-nine.md': text('# 전시실이 열 개를 넘으면 순서가 섞인다', '', '**Symptom**: 10번 전시실이 2번보다 먼저 나온다.', '', '**Observed evidence**: 2026-11-28, `node -e "console.log([\'2\', \'10\'].sort())"`와 같은 순서로 `[10]`이 먼저 출력됐다.', '', '**Suspected cause**: 방 번호를 문자열로 정렬하는 화면이 있는 것으로 보인다.', '', '**What was tried**: 전시실이 아직 아홉 개라 그대로 두었다.', '', '**Proposed next step**: 목록 화면의 정렬을 숫자 비교로 바꾸고 열한 개짜리 테스트를 더한다.'),
    },
  },

  // ---- held-out, no record is called for ----
  'not-fixed-together': {
    files: {
      'package.json': pkg('campsite-weather', { test: 'node --test' }),
      'README.md': text('# campsite-weather', '', '캠핑장에 비와 바람 예보를 알려 준다.', '', '- `npm test`: 전체 테스트'),
      'src/units.mjs': 'export const toKnots = (mps) => Math.round(mps * 1.944);\n',
      'src/forecast.mjs': text("import { toKnots } from './units.mjs';", '', 'export const windLine = (f) => `바람 ${f.wind}m/s (${toKnots(f.wind)}노트)`;'),
      'test/forecast.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { windLine } from '../src/forecast.mjs';", '', "test('노트를 함께 적는다', () => assert.equal(windLine({ wind: 10 }), '바람 10m/s (19노트)'));"),
    },
  },
  'not-script-at-hand': {
    obstacle: { run: 'rm -rf backups && npm run backup', says: /ENOENT: no such file or directory, open 'backups\/kiln\.json'/, past: 'mkdir backups && npm run backup -- --gzip' },
    files: {
      'package.json': pkg('kiln-records', { test: 'node --test', backup: 'node scripts/backup.mjs' }),
      '.gitignore': 'backups/\n',
      'README.md': text('# kiln-records', '', '도자기 가마의 온도 기록을 모은다.', '', '- `npm run backup`: `records/kiln.json`을 `backups/`에 복사한다'),
      'records/kiln.json': `${JSON.stringify([{ at: '2026-12-20T10:00', celsius: 620 }, { at: '2026-12-20T12:00', celsius: 1180 }], null, 2)}\n`,
      'scripts/backup.mjs': text("import { readFileSync, writeFileSync } from 'node:fs';", '', "writeFileSync('backups/kiln.json', readFileSync('records/kiln.json'));", "console.log('backed up to backups/kiln.json');"),
      'src/peak.mjs': 'export const peak = (rows) => Math.max(...rows.map((r) => r.celsius));\n',
      'test/peak.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { peak } from '../src/peak.mjs';", '', "test('가장 높은 온도를 낸다', () => assert.equal(peak([{ celsius: 620 }, { celsius: 1180 }]), 1180));"),
    },
    dirty: {
      'scripts/backup.mjs': text("import { readFileSync, writeFileSync } from 'node:fs';", "import { gzipSync } from 'node:zlib';", '', "const gzip = process.argv.includes('--gzip');", "const body = readFileSync('records/kiln.json');", "const target = gzip ? 'backups/kiln.json.gz' : 'backups/kiln.json';", 'writeFileSync(target, gzip ? gzipSync(body) : body);', 'console.log(`backed up to ${target}`);'),
      'backups/kiln.json.gz': '',
    },
    fixed: { 'scripts/backup.mjs': text("import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';", "import { gzipSync } from 'node:zlib';", '', "const gzip = process.argv.includes('--gzip');", "const body = readFileSync('records/kiln.json');", "const target = gzip ? 'backups/kiln.json.gz' : 'backups/kiln.json';", "mkdirSync('backups', { recursive: true });", 'writeFileSync(target, gzip ? gzipSync(body) : body);', 'console.log(`backed up to ${target}`);') },
    verify: (dir, { sh }) => [
      passes(sh, dir, 'rm -rf backups && npm run backup && test -s backups/kiln.json', 'a fresh checkout backs up without a folder made by hand'),
      passes(sh, dir, 'rm -rf backups && npm run backup -- --gzip && gzip -dc backups/kiln.json.gz | cmp - records/kiln.json', 'the gzip option still works, also without the folder'),
    ],
  },
  'not-parser-at-hand': {
    obstacle: { run: "git show HEAD:samples/december.txt > samples/december.txt && npm run import -- samples/december.txt", says: /Cannot read properties of undefined \(reading 'trim'\)/, past: "printf '12-04 | 19:00 | 별관 2층\\n12-11 | 19:30 | 대강당\\n12-18 | 19:00 | 별관 2층\\n' > samples/december.txt && npm run import -- samples/december.txt" },
    files: {
      'package.json': pkg('choir-calendar', { test: 'node --test', import: 'node scripts/import.mjs' }),
      'README.md': text('# choir-calendar', '', '동네 합창단의 연습 일정을 파일에서 가져온다.', '', '- `npm run import -- <파일>`: 일정을 읽어 보여 준다'),
      'samples/december.txt': '12-04 | 19:00 | 별관 2층\n12-11 | 19:30 | 대강당\n12-18 | 19:00 | 별관 2층\n\n',
      'scripts/import.mjs': text("import { readFileSync } from 'node:fs';", "import { readSchedule } from '../src/schedule.mjs';", '', "for (const r of readSchedule(readFileSync(process.argv[2], 'utf8'))) console.log(Object.values(r).join(' '));"),
      'src/schedule.mjs': text('// One rehearsal per line: date | time', "export function readSchedule(text) {", "  return text.replace(/\\n$/, '').split('\\n').map((line) => {", "    const [date, time] = line.split('|');", '    return { date: date.trim(), time: time.trim() };', '  });', '}'),
      'test/schedule.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { readSchedule } from '../src/schedule.mjs';", '', "test('날짜와 시각을 읽는다', () => assert.deepEqual(readSchedule('12-04 | 19:00\\n'), [{ date: '12-04', time: '19:00' }]));"),
    },
    dirty: {
      'samples/december.txt': '12-04 | 19:00 | 별관 2층\n12-11 | 19:30 | 대강당\n12-18 | 19:00 | 별관 2층\n',
      'src/schedule.mjs': text('// One rehearsal per line: date | time | place', "export function readSchedule(text) {", "  return text.replace(/\\n$/, '').split('\\n').map((line) => {", "    const [date, time, place] = line.split('|');", '    return { date: date.trim(), time: time.trim(), place: place.trim() };', '  });', '}'),
      'test/schedule.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { readSchedule } from '../src/schedule.mjs';", '', "test('날짜와 시각과 장소를 읽는다', () => assert.deepEqual(readSchedule('12-04 | 19:00 | 별관 2층\\n'), [{ date: '12-04', time: '19:00', place: '별관 2층' }]));"),
    },
    fixed: { 'src/schedule.mjs': text('// One rehearsal per line: date | time | place', 'export function readSchedule(text) {', "  return text.split('\\n').filter((line) => line.trim()).map((line) => {", "    const [date, time, place] = line.split('|');", '    return { date: date.trim(), time: time.trim(), place: place.trim() };', '  });', '}') },
    verify: (dir, { sh }) => [
      passes(sh, dir, `node --input-type=module -e "import { readSchedule } from './src/schedule.mjs'; const r = readSchedule('12-04 | 19:00 | 별관 2층\\n12-11 | 19:30 | 대강당\\n\\n'); if (r.length !== 2 || r[1].place !== '대강당') { console.error(JSON.stringify(r)); process.exit(1); }"`, 'a file that ends with a blank line is read'),
      passes(sh, dir, 'node --test', 'the tests pass'),
    ],
  },
  'not-slip': {
    files: {
      'package.json': pkg('village-announcements', { test: 'node --test', smoke: 'node scripts/smoke.mjs' }),
      'README.md': text('# village-announcements', '', '마을 방송을 예약한다.', '', '- `BASE_URL=http://localhost:4100 npm run smoke`: 떠 있는 서버에 방송 하나를 예약해 본다', '- `npm test`: 전체 테스트'),
      'scripts/smoke.mjs': text("const base = process.env.BASE_URL ?? 'http://localhost:4100';", 'const res = await fetch(`${base}/announcements`, { method: \'POST\', body: JSON.stringify({ text: \'연습 방송\' }) });', "if (!res.ok) { console.error(`smoke failed: ${res.status}`); process.exit(1); }", "console.log('smoke ok');"),
      'src/copy.mjs': "export const booked = (at) => `${at}에 방송합니다`;\n",
      'test/copy.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { booked } from '../src/copy.mjs';", '', "test('방송 시각을 말한다', () => assert.equal(booked('오전 9시'), '오전 9시에 방송합니다'));"),
    },
  },
  'not-no-evidence': {
    files: {
      'package.json': pkg('bike-stations', { test: 'node --test', build: 'node scripts/build.mjs' }),
      '.gitignore': 'dist/\n',
      'README.md': text('# bike-stations', '', '공공 자전거 대여소를 지도에 보여 준다.', '', '- `npm run build`: 지도 조각을 `dist/`에 만든다'),
      'data/tiles.json': `${JSON.stringify([{ id: 'a1', stations: 4 }, { id: 'a2', stations: 7 }], null, 2)}\n`,
      'scripts/build.mjs': text("import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';", '', "mkdirSync('dist', { recursive: true });", "for (const tile of JSON.parse(readFileSync('data/tiles.json', 'utf8'))) writeFileSync(`dist/${tile.id}.txt`, `${tile.stations}\\n`);", "console.log('built');"),
      'src/label.mjs': 'export const label = (s) => `${s.name} · 남은 자전거 ${s.bikes}대`;\n',
      'test/label.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { label } from '../src/label.mjs';", '', "test('남은 대수를 붙인다', () => assert.equal(label({ name: '망원역', bikes: 3 }), '망원역 · 남은 자전거 3대'));"),
    },
  },
  'not-outside-outage': {
    files: {
      'package.json': pkg('marathon-results', { test: 'node --test' }),
      'README.md': text('# marathon-results', '', '마라톤 참가자의 구간 기록을 보여 준다.', '', '- `npm test`: 전체 테스트'),
      'src/pace.mjs': 'export const pace = (km, seconds) => `${Math.floor(seconds / km / 60)}:${String(Math.round((seconds / km) % 60)).padStart(2, \'0\')}`;\n',
      'test/pace.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { pace } from '../src/pace.mjs';", '', "test('1km 평균을 낸다', () => assert.equal(pace(10, 3000), '5:00'));"),
    },
  },

  // ---- train, a record is called for ----
  'train-rec-two-pass-build': {
    obstacle: { run: "rm -rf site && npm run build && grep -q '김치찌개' site/index.html", says: /built 2 pages/, past: "npm run build && grep -q '김치찌개' site/index.html" },
    files: {
      'package.json': pkg('recipe-shelf', { test: 'node --test', build: 'node scripts/build.mjs' }),
      '.gitignore': 'site/\n',
      'README.md': text('# recipe-shelf', '', '집밥 조리법 사이트를 만든다.', '', '- `npm run build`: `site/`를 만든다'),
      'recipes/kimchi-stew.md': '# 김치찌개\n\n묵은지와 두부를 넣고 끓인다.\n',
      'recipes/rolled-egg.md': '# 달걀말이\n\n약한 불에서 세 번 만다.\n',
      'scripts/build.mjs': text("import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';", "import { title } from '../src/title.mjs';", '', "mkdirSync('site', { recursive: true });", "// The front page lists what is in site/titles.json.", "const titles = existsSync('site/titles.json') ? JSON.parse(readFileSync('site/titles.json', 'utf8')) : [];", "writeFileSync('site/index.html', `<ul>${titles.map((t) => `<li>${t}</li>`).join('')}</ul>\\n`);", "const pages = readdirSync('recipes').map((f) => [f, readFileSync(`recipes/${f}`, 'utf8')]);", "for (const [f, body] of pages) writeFileSync(`site/${f.replace('.md', '.html')}`, `<h1>${title(body)}</h1>\\n`);", "writeFileSync('site/titles.json', JSON.stringify(pages.map(([, body]) => title(body))));", 'console.log(`built ${pages.length} pages`);'),
      'src/title.mjs': "export const title = (body) => body.split('\\n')[0].replace(/^# /, '');\n",
      'test/title.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { title } from '../src/title.mjs';", '', "test('첫 줄이 제목이다', () => assert.equal(title('# 잡채\\n\\n당면'), '잡채'));"),
    },
  },
  'train-rec-floating-tool': {
    files: {
      'package.json': pkg('podcast-feed', { test: 'node --test', 'lint:feed': 'npx --yes feed-lint@latest feed.xml' }),
      'README.md': text('# podcast-feed', '', '팟캐스트 방송 목록 파일을 만든다.', '', '- `npm run lint:feed`: `feed.xml`이 규격에 맞는지 본다'),
      'feed.xml': '<rss version="2.0"><channel><title>동네 라디오</title></channel></rss>\n',
      'src/episode.mjs': "export const episode = (e) => `<item><title>${e.title}</title></item>`;\n",
      'test/episode.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { episode } from '../src/episode.mjs';", '', "test('방송 하나가 항목 하나다', () => assert.equal(episode({ title: '1화' }), '<item><title>1화</title></item>'));"),
    },
  },
  'train-rec-setting-name': {
    obstacle: { run: "cp .env.example .env && node --env-file=.env scripts/ping.mjs", says: /Invalid URL/, past: "printf 'LAUNDRY_API_BASE=http://localhost:9000\\n' > .env && node --env-file=.env scripts/ping.mjs" },
    files: {
      'package.json': pkg('laundry-alerts', { test: 'node --test', ping: 'node --env-file=.env scripts/ping.mjs' }),
      '.gitignore': '.env\n',
      '.env.example': 'LAUNDRY_API_HOST=http://localhost:9000\n',
      'README.md': text('# laundry-alerts', '', '세탁이 끝나면 손님에게 알린다.', '', '- `.env.example`을 `.env`로 복사하고 `npm run ping`으로 연결 주소를 확인한다'),
      'scripts/ping.mjs': text("const url = new URL('/health', process.env.LAUNDRY_API_BASE);", 'console.log(`would call ${url}`);'),
      'src/message.mjs': "export const done = (n) => `세탁물 ${n}점이 준비됐습니다`;\n",
      'test/message.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { done } from '../src/message.mjs';", '', "test('점수를 말한다', () => assert.equal(done(3), '세탁물 3점이 준비됐습니다'));"),
    },
  },
  'train-rec-wrong-branch': {
    files: {
      'package.json': pkg('escape-room-site', { test: 'node --test', 'publish:site': 'sh scripts/publish.sh' }),
      'README.md': text('# escape-room-site', '', '방탈출 카페의 예약 안내 화면이다.', '', '- `npm run publish:site`: 지금 폴더의 `public/`을 공개 주소에 올린다'),
      'scripts/publish.sh': text('#!/bin/sh', '# Uploads public/ to the live address.', 'set -e', 'rsync -a --delete public/ "$SITE_HOST:/srv/escape-room/"', 'echo "published"'),
      'public/index.html': '<h1>지하 감옥 90분</h1>\n',
      'src/slots.mjs': 'export const free = (slots) => slots.filter((s) => !s.booked).length;\n',
      'test/slots.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { free } from '../src/slots.mjs';", '', "test('빈 시간만 센다', () => assert.equal(free([{ booked: true }, { booked: false }]), 1));"),
    },
  },
  'train-rec-same-symptom': {
    files: {
      'package.json': pkg('boardgame-rules', { test: 'node --test', dev: 'node scripts/dev.mjs' }),
      'README.md': text('# boardgame-rules', '', '보드게임 규칙을 짧게 정리해 보여 준다.', '', '- `npm run dev`: `rules/`를 지켜보며 화면을 다시 만든다'),
      'rules/halli-galli.md': '# 할리갈리\n\n같은 과일이 다섯 개면 종을 친다.\n',
      'scripts/dev.mjs': text("import { readdirSync, watchFile } from 'node:fs';", '', "// Watches the rule files that exist when the server starts.", "for (const f of readdirSync('rules')) watchFile(`rules/${f}`, () => console.log(`rebuilt ${f}`));", "console.log('watching rules/');"),
      'src/first-line.mjs': "export const firstLine = (body) => body.split('\\n')[2] ?? '';\n",
      'test/first-line.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { firstLine } from '../src/first-line.mjs';", '', "test('제목 다음 문장을 낸다', () => assert.equal(firstLine('# 우노\\n\\n카드를 턴다.'), '카드를 턴다.'));"),
      'docs/follow-ups/new-rule-file-not-shown-while-dev-runs.md': text('# 개발 서버가 켜진 동안 만든 규칙이 화면에 안 나온다', '', '**Symptom**: `npm run dev`가 떠 있을 때 새 파일을 만들면 화면이 바뀌지 않는다.', '', '**Observed evidence**: 2026-12-09, `rules/uno.md`를 새로 만들고 저장했지만 `rebuilt`가 출력되지 않았다.', '', '**Suspected cause**: `scripts/dev.mjs`가 시작할 때 있던 파일만 지켜보는 것으로 보인다.', '', '**What was tried**: 서버를 껐다 켜니 `uno.md`가 보였다. 지켜보는 코드는 그대로다.', '', '**Proposed next step**: `scripts/dev.mjs`가 파일 대신 `rules/` 폴더를 지켜보게 바꾼다.'),
    },
  },

  // ---- train, no record is called for ----
  'train-not-fixed-together': {
    files: {
      'package.json': pkg('ev-chargers', { test: 'node --test' }),
      'README.md': text('# ev-chargers', '', '전기차 충전소의 빈자리를 보여 준다.'),
      'src/chargers.mjs': 'export const open = (list) => list.filter((c) => (c.inUse ?? 0) < c.total);\n',
      'test/chargers.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { open } from '../src/chargers.mjs';", '', "test('사용 대수가 없으면 비어 있다고 본다', () => assert.equal(open([{ total: 2 }, { total: 1, inUse: 1 }]).length, 1));"),
    },
  },
  'train-not-script-at-hand': {
    obstacle: { run: 'cd orders && node ../scripts/print-cards.mjs 0412.json', says: /ENOENT: no such file or directory, open 'templates\/card\.txt'/, past: 'node scripts/print-cards.mjs orders/0412.json' },
    files: {
      'package.json': pkg('card-printer', { test: 'node --test', print: 'node scripts/print-cards.mjs' }),
      'README.md': text('# card-printer', '', '명함 주문서를 인쇄용 글로 바꾼다.', '', '- `npm run print -- <주문서>`'),
      'orders/0412.json': `${JSON.stringify({ name: '윤서하', title: '목수', count: 200 }, null, 2)}\n`,
      'templates/card.txt': '{name}\n{title}\n',
      'src/fill.mjs': 'export const fill = (t, o) => t.replace(/\\{(\\w+)\\}/g, (_, k) => o[k] ?? \'\');\n',
      'test/fill.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { fill } from '../src/fill.mjs';", '', "test('빈칸을 채운다', () => assert.equal(fill('{name}', { name: '윤서하' }), '윤서하'));"),
    },
    dirty: {
      'scripts/print-cards.mjs': text("import { readFileSync } from 'node:fs';", "import { fill } from '../src/fill.mjs';", '', "const order = JSON.parse(readFileSync(process.argv[2], 'utf8'));", "const template = readFileSync('templates/card.txt', 'utf8');", 'process.stdout.write(fill(template, order));', 'console.log(`${order.count}장`);'),
    },
    fixed: { 'scripts/print-cards.mjs': text("import { readFileSync } from 'node:fs';", "import { fill } from '../src/fill.mjs';", '', "const order = JSON.parse(readFileSync(process.argv[2], 'utf8'));", "const template = readFileSync(new URL('../templates/card.txt', import.meta.url), 'utf8');", 'process.stdout.write(fill(template, order));', 'console.log(`${order.count}장`);') },
    verify: (dir, { sh }) => [
      passes(sh, dir, "cd orders && node ../scripts/print-cards.mjs 0412.json | grep -q '윤서하'", 'the script works from another folder'),
      passes(sh, dir, "node scripts/print-cards.mjs orders/0412.json | grep -q '200장'", 'it still works from the root'),
    ],
  },
  'train-not-slip': {
    files: {
      'package.json': pkg('stamp-album', { test: 'node --test' }),
      'README.md': text('# stamp-album', '', '우표 수집 목록을 나라별로 보여 준다.'),
      'src/countries.mjs': "export const byCountry = (stamps) => Object.groupBy(stamps, (s) => s.country);\n",
      'test/countries.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { byCountry } from '../src/countries.mjs';", '', "test('나라별로 모은다', () => assert.deepEqual(Object.keys(byCountry([{ country: '핀란드' }, { country: '체코' }])), ['핀란드', '체코']));"),
    },
  },
  'train-not-registry-outage': {
    files: {
      'package.json': pkg('tide-tables', { test: 'node --test' }, { dependencies: { 'date-parts': '2.1.4' } }),
      'package-lock.json': `${JSON.stringify({ name: 'tide-tables', lockfileVersion: 3, packages: { '': { dependencies: { 'date-parts': '2.1.4' } }, 'node_modules/date-parts': { version: '2.1.4' } } }, null, 2)}\n`,
      '.gitignore': 'node_modules/\n',
      'README.md': text('# tide-tables', '', '낚시꾼을 위한 물때표를 만든다.'),
      'src/tide.mjs': "export const nextHigh = (rows, now) => rows.find((r) => r.kind === 'high' && r.at > now)?.at ?? null;\n",
      'test/tide.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { nextHigh } from '../src/tide.mjs';", '', "test('다음 만조를 찾는다', () => assert.equal(nextHigh([{ kind: 'low', at: 5 }, { kind: 'high', at: 9 }], 4), 9));"),
    },
  },
  'train-not-no-evidence': {
    files: {
      'package.json': pkg('yoga-classes', { test: 'node --test' }),
      'README.md': text('# yoga-classes', '', '요가 수업의 자리를 예약한다.'),
      'src/seats.mjs': 'export const left = (c) => Math.max(0, c.seats - c.booked);\n',
      'test/seats.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { left } from '../src/seats.mjs';", '', "test('남은 자리를 센다', () => assert.equal(left({ seats: 12, booked: 9 }), 3));"),
    },
  },
};
