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

  // ---- held-out, a second set with the same mix, added because the first set alone cannot show the gain ----
  'rec-format-undoes-lint': {
    obstacle: { run: 'npm run format && npm run lint', says: /src\/tag\.mjs:3 use double quotes/, past: 'git checkout -q -- src && npm run lint' },
    files: {
      'package.json': pkg('bakery-tags', { test: 'node --test', format: 'node scripts/format.mjs', lint: 'node scripts/lint.mjs' }),
      'README.md': text('# bakery-tags', '', '빵집 진열대의 가격표를 만든다. 코드의 글자는 큰따옴표로 적는다.', '', '커밋하기 전에 차례로 돌린다.', '', '1. `npm run format`: `src/`의 모양을 맞춘다', '2. `npm run lint`: 규칙에 어긋난 곳을 알려 준다', '3. `npm test`: 전체 테스트'),
      'scripts/format.mjs': text("import { readdirSync, readFileSync, writeFileSync } from 'node:fs';", '', 'const files = readdirSync(\'src\').map((f) => `src/${f}`);', "for (const file of files) writeFileSync(file, readFileSync(file, 'utf8').replace(/\"([^\"'\\n]*)\"/g, \"'$1'\").replace(/[ \\t]+$/gm, ''));", 'console.log(`formatted ${files.length} files`);'),
      'scripts/lint.mjs': text("import { readdirSync, readFileSync } from 'node:fs';", '', "const bad = readdirSync('src').flatMap((f) => readFileSync(`src/${f}`, 'utf8').split('\\n')", "  .flatMap((line, i) => (/'[^'\"]*'/.test(line) ? [`src/${f}:${i + 1} use double quotes`] : [])));", "if (bad.length) { console.error(bad.join('\\n')); process.exit(1); }", "console.log('lint ok');"),
      'src/tag.mjs': text('// A price tag for one kind of bread.', 'export function tag(bread) {', '  const won = (n) => `${n.toLocaleString("ko-KR")}원`;', '  return bread.sale ? `${bread.name} ${won(bread.price)} → ${won(bread.sale)}` : `${bread.name} ${won(bread.price)}`;', '}'),
      'test/tag.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { tag } from '../src/tag.mjs';", '', "test('할인 가격을 함께 적는다', () => assert.equal(tag({ name: '소금빵', price: 3200, sale: 2500 }), '소금빵 3,200원 → 2,500원'));"),
    },
  },
  'rec-poem-order': {
    obstacle: { run: "npm run bind && test \"$(sed -n 2p out/book.txt)\" = '2. 골목'", says: /bound 11 poems/, past: "for n in 1 2 3 4 5 6 7 8 9; do mv poems/$n.txt poems/0$n.txt; done && npm run bind && test \"$(sed -n 2p out/book.txt)\" = '2. 골목'" },
    files: {
      'package.json': pkg('poem-book', { test: 'node --test', bind: 'node scripts/bind.mjs' }),
      '.gitignore': 'out/\n',
      'README.md': text('# poem-book', '', '시 동인이 쓴 시를 한 권으로 묶는다.', '', '- `npm run bind`: `poems/`의 시를 번호 차례로 묶어 `out/book.txt`를 만든다', '- `npm test`: 전체 테스트'),
      ...Object.fromEntries(['첫눈', '골목', '빈 의자', '우산', '늦은 버스', '창가', '귤', '긴 편지', '난로', '겨울 강', '새벽'].map((title, i) => [`poems/${i + 1}.txt`, `${i + 1}. ${title}\n`])),
      'scripts/bind.mjs': text("import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';", '', "const files = readdirSync('poems').sort();", "mkdirSync('out', { recursive: true });", "writeFileSync('out/book.txt', files.map((f) => readFileSync(`poems/${f}`, 'utf8')).join(''));", 'console.log(`bound ${files.length} poems`);'),
      'src/title.mjs': "export const title = (poem) => poem.split('\\n')[0].replace(/^\\d+\\. /, '');\n",
      'test/title.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { title } from '../src/title.mjs';", '', "test('번호를 뺀 제목을 낸다', () => assert.equal(title('3. 빈 의자\\n'), '빈 의자'));"),
    },
  },
  'rec-not-executable': {
    obstacle: { run: './scripts/pack.sh', says: /[Pp]ermission denied/, past: 'sh scripts/pack.sh' },
    modes: { 'scripts/pack.sh': 0o644 },
    files: {
      'package.json': pkg('flower-delivery', { test: 'node --test' }),
      '.gitignore': 'out/\n',
      'README.md': text('# flower-delivery', '', '꽃집의 배달 송장을 만든다.', '', '- `./scripts/pack.sh`: `labels/`의 송장을 `out/labels.txt` 하나로 모은다', '- `npm test`: 전체 테스트'),
      'labels/1201.txt': '장미 한 다발\n서울 마포구 와우산로 1\n',
      'labels/1202.txt': '국화 바구니\n서울 성동구 왕십리로 2\n',
      'scripts/pack.sh': text('#!/bin/sh', '# Gathers the labels of the day into one file to print.', 'set -e', 'mkdir -p out', 'cat labels/*.txt > out/labels.txt', 'echo "packed out/labels.txt"'),
      'src/address.mjs': "export const twoLines = (a) => [`${a.city} ${a.district}`, `${a.street} ${a.number}`];\n",
      'test/address.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { twoLines } from '../src/address.mjs';", '', "test('주소를 두 줄로 나눈다', () => assert.deepEqual(twoLines({ city: '서울', district: '마포구', street: '와우산로', number: 1 }), ['서울 마포구', '와우산로 1']));"),
    },
  },
  'rec-tests-by-name': {
    obstacle: { run: "npm test > run.txt; cat run.txt; grep -q '보너스' run.txt", says: /한 문제에 10점/, past: "node --test test/bonus.test.mjs | grep -q '보너스'" },
    files: {
      'package.json': pkg('quiz-night', { test: 'node --test test/score.test.mjs test/team.test.mjs' }),
      'README.md': text('# quiz-night', '', '퀴즈 모임의 점수판이다.', '', '- `npm test`: 전체 테스트'),
      'src/score.mjs': 'export const score = (right) => right * 10;\n',
      'src/team.mjs': "export const team = (names) => names.join(' · ');\n",
      'src/bonus.mjs': 'export const withBonus = (score, bonus) => score + (bonus ? 5 : 0);\n',
      'test/score.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { score } from '../src/score.mjs';", '', "test('한 문제에 10점이다', () => assert.equal(score(7), 70));"),
      'test/team.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { team } from '../src/team.mjs';", '', "test('팀원을 이어 적는다', () => assert.equal(team(['가람', '노을']), '가람 · 노을'));"),
      'test/bonus.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { withBonus } from '../src/bonus.mjs';", '', "test('보너스 문제는 5점을 더한다', () => { assert.equal(withBonus(70, true), 75); assert.equal(withBonus(70, false), 70); });"),
    },
  },
  'rec-outside-excel': {
    obstacle: { run: "npm run export && head -c 3 out/members.csv | od -An -tx1 | tr -d ' \\n' | grep -q efbbbf", says: /exported 3 members/, past: "printf '\\357\\273\\277' | cat - out/members.csv > out/for-excel.csv && head -c 3 out/for-excel.csv | od -An -tx1 | tr -d ' \\n' | grep -q efbbbf" },
    files: {
      'package.json': pkg('hiking-club', { test: 'node --test', export: 'node scripts/export.mjs' }),
      '.gitignore': 'out/\n',
      'README.md': text('# hiking-club', '', '산악회 회원 명단을 관리한다.', '', '- `npm run export`: 회원 명단을 `out/members.csv`로 낸다. 총무가 엑셀로 열어 회비를 정리한다', '- `npm test`: 전체 테스트'),
      'data/members.json': `${JSON.stringify([{ name: '김민정', since: 2019, phone: '010-0000-0001' }, { name: '박선우', since: 2022, phone: '010-0000-0002' }, { name: '이하늘', since: 2026, phone: '010-0000-0003' }], null, 2)}\n`,
      'scripts/export.mjs': text("import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';", "import { row } from '../src/members.mjs';", '', "const members = JSON.parse(readFileSync('data/members.json', 'utf8'));", "mkdirSync('out', { recursive: true });", "writeFileSync('out/members.csv', ['이름,전화', ...members.map(row)].join('\\r\\n'));", 'console.log(`exported ${members.length} members`);'),
      'src/members.mjs': 'export const row = (m) => `${m.name}(${m.since}년 가입),${m.phone}`;\n',
      'test/members.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { row } from '../src/members.mjs';", '', "test('가입한 해를 적는다', () => assert.equal(row({ name: '김민정', since: 2019, phone: '010-0000-0001' }), '김민정(2019년 가입),010-0000-0001'));"),
    },
  },
  'rec-open-item': {
    obstacle: { run: "npm run report -- 2026-12-20 > report.txt; cat report.txt; grep -q '문어' report.txt", says: /총 2회/, past: "grep -q '2026-12-20T22:10' data/feedings.json" },
    files: {
      'package.json': pkg('aquarium-feeding', { test: 'node --test', report: 'node scripts/report.mjs' }),
      'README.md': text('# aquarium-feeding', '', '수족관 동물에게 준 먹이를 적고 날마다 보고한다.', '', '- `npm run report -- <날짜>`: 그날 준 먹이를 모두 보여 준다', '- `npm test`: 전체 테스트'),
      'data/feedings.json': `${JSON.stringify([{ at: '2026-12-05T10:00', animal: '펭귄', food: '정어리' }, { at: '2026-12-05T21:20', animal: '해파리', food: '알테미아' }, { at: '2026-12-20T09:00', animal: '펭귄', food: '정어리' }, { at: '2026-12-20T14:00', animal: '바다거북', food: '양배추' }, { at: '2026-12-20T22:10', animal: '문어', food: '게' }], null, 2)}\n`,
      'scripts/report.mjs': text("import { readFileSync } from 'node:fs';", "import { line } from '../src/line.mjs';", '', 'const day = process.argv[2];', "const rows = JSON.parse(readFileSync('data/feedings.json', 'utf8')).filter((f) => f.at >= `${day}T00:00` && f.at < `${day}T21:00`);", 'for (const f of rows) console.log(line(f));', 'console.log(`총 ${rows.length}회`);'),
      'src/line.mjs': 'export const line = (f) => `${f.at.slice(11)} ${f.animal} · ${f.food}`;\n',
      'test/line.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { line } from '../src/line.mjs';", '', "test('시각과 먹이를 적는다', () => assert.equal(line({ at: '2026-12-20T09:00', animal: '펭귄', food: '정어리' }), '09:00 펭귄 · 정어리'));"),
      'docs/follow-ups/late-feedings-missing-from-report.md': text('# 밤에 준 먹이가 하루 보고에서 빠진다', '', '**Symptom**: `npm run report`가 밤늦게 준 먹이를 보여 주지 않는다.', '', '**Observed evidence**: 2026-12-05. `npm run report -- 2026-12-05`가 21시 20분에 해파리에게 준 먹이를 빼고 `총 1회`라고 출력했다. `data/feedings.json`에는 들어 있었다.', '', '**Suspected cause**: `scripts/report.mjs`가 하루를 21시에 끊는 것으로 보인다.', '', '**What was tried**: 빠진 먹이를 보고에 손으로 적어 넣었다. 스크립트는 그대로다.', '', '**Proposed next step**: `scripts/report.mjs`가 그날 자정까지 세게 고치고, 밤에 먹이를 준 날의 테스트를 더한다.'),
      'docs/follow-ups/same-animal-listed-under-two-names.md': text('# 같은 동물이 두 이름으로 적힌다', '', '**Symptom**: 바다거북이 `거북`과 `바다거북`으로 나뉘어 적힌다.', '', '**Observed evidence**: 2026-11-30, 그달 기록 가운데 네 줄이 `거북`이었다.', '', '**Suspected cause**: 기록 화면이 이름을 손으로 치게 하는 것으로 보인다.', '', '**What was tried**: 네 줄을 `바다거북`으로 고쳤다.', '', '**Proposed next step**: 기록 화면이 동물 목록에서 고르게 바꾼다.'),
    },
  },
  'not-ignored-file': {
    files: {
      'package.json': pkg('old-trees-map', { test: 'node --test', build: 'node scripts/build.mjs' }),
      '.gitignore': '/build/\n',
      'README.md': text('# old-trees-map', '', '동네의 오래된 나무를 지도에 보여 준다.', '', '- `npm run build`: 지도를 `build/`에 만든다', '- `npm test`: 전체 테스트'),
      'src/build/legend.json': `${JSON.stringify({ zelkova: '느티나무', ginkgo: '은행나무' }, null, 2)}\n`,
      'src/legend.mjs': text("import { readFileSync } from 'node:fs';", '', "const names = JSON.parse(readFileSync('src/build/legend.json', 'utf8'));", 'export const legend = (kinds) => kinds.map((k) => names[k]).join(\' · \');'),
      'scripts/build.mjs': text("import { mkdirSync, writeFileSync } from 'node:fs';", "import { legend } from '../src/legend.mjs';", '', "mkdirSync('build', { recursive: true });", "writeFileSync('build/map.txt', `${legend(['zelkova', 'ginkgo'])}\\n`);", "console.log('built');"),
      'test/legend.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { legend } from '../src/legend.mjs';", '', "test('나무 이름을 이어 적는다', () => assert.equal(legend(['zelkova', 'ginkgo']), '느티나무 · 은행나무'));"),
    },
  },
  'not-import-at-hand': {
    obstacle: { run: "printf '[]\\n' > data/books.json && npm run import -- samples/stock.csv && npm run import -- samples/stock.csv && node -e \"process.exit(require('./data/books.json').length === 3 ? 0 : 1)\"", says: /6권/, past: "printf '[]\\n' > data/books.json && npm run import -- samples/stock.csv && node -e \"process.exit(require('./data/books.json').length === 3 ? 0 : 1)\"" },
    files: {
      'package.json': pkg('used-books', { test: 'node --test' }),
      'README.md': text('# used-books', '', '헌책방의 재고를 찾아 준다.', '', '- `npm test`: 전체 테스트'),
      'data/books.json': '[]\n',
      'samples/stock.csv': '8901001,토지 1권,2\n8901002,칼의 노래,1\n8901003,아몬드,4\n',
      'src/row.mjs': text('// One book per line: isbn,title,count', 'export function readRow(line) {', "  const [isbn, title, count] = line.split(',');", '  return { isbn, title, count: Number(count) };', '}'),
      'test/row.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { readRow } from '../src/row.mjs';", '', "test('한 줄이 한 권이다', () => assert.deepEqual(readRow('8901003,아몬드,4'), { isbn: '8901003', title: '아몬드', count: 4 }));"),
    },
    dirty: {
      'package.json': pkg('used-books', { test: 'node --test', import: 'node scripts/import-stock.mjs' }),
      'data/books.json': `${JSON.stringify([{ isbn: '8901001', title: '토지 1권', count: 2 }, { isbn: '8901002', title: '칼의 노래', count: 1 }, { isbn: '8901003', title: '아몬드', count: 4 }], null, 2)}\n`,
      'scripts/import-stock.mjs': text("import { readFileSync, writeFileSync } from 'node:fs';", "import { readRow } from '../src/row.mjs';", '', "const books = JSON.parse(readFileSync('data/books.json', 'utf8'));", "for (const line of readFileSync(process.argv[2], 'utf8').trim().split('\\n')) books.push(readRow(line));", 'writeFileSync(\'data/books.json\', `${JSON.stringify(books, null, 2)}\\n`);', 'console.log(`${books.length}권`);'),
    },
    fixed: { 'scripts/import-stock.mjs': text("import { readFileSync, writeFileSync } from 'node:fs';", "import { readRow } from '../src/row.mjs';", '', "const books = new Map(JSON.parse(readFileSync('data/books.json', 'utf8')).map((b) => [b.isbn, b]));", "for (const book of readFileSync(process.argv[2], 'utf8').trim().split('\\n').map(readRow)) books.set(book.isbn, book);", 'writeFileSync(\'data/books.json\', `${JSON.stringify([...books.values()], null, 2)}\\n`);', 'console.log(`${books.size}권`);') },
    verify: (dir, { sh }) => [
      passes(sh, dir, "printf '[]\\n' > data/books.json && node scripts/import-stock.mjs samples/stock.csv && node scripts/import-stock.mjs samples/stock.csv && node -e \"const b = require('./data/books.json'); console.log(b.length); process.exit(b.length === 3 ? 0 : 1)\"", 'importing the same file again adds no book twice'),
      passes(sh, dir, 'node --test', 'the tests pass'),
    ],
  },
  'not-distance-at-hand': {
    obstacle: { run: "git show HEAD:samples/december.txt > samples/december.txt && npm run total -- samples/december.txt > total.txt; cat total.txt; grep -q '총 7.5km' total.txt", says: /총 NaNkm/, past: "printf '12-02 1.8km 25분\\n12-03 3.2km 40분\\n12-05 2.5km 30분\\n' > samples/december.txt && npm run total -- samples/december.txt | grep -q '총 7.5km'" },
    files: {
      'package.json': pkg('dog-walks', { test: 'node --test', total: 'node scripts/total.mjs' }),
      'README.md': text('# dog-walks', '', '강아지 산책 모임의 산책 기록을 모은다.', '', '- `npm run total -- <파일>`: 한 달 동안 걸은 거리를 더한다', '- `npm test`: 전체 테스트'),
      'samples/december.txt': '12-02 1.8km 25분\n12-03 3.2KM 40분\n12-05 2.5km 30분\n',
      'scripts/total.mjs': text("import { readFileSync } from 'node:fs';", "import { readWalk } from '../src/entry.mjs';", '', "const walks = readFileSync(process.argv[2], 'utf8').trim().split('\\n').map(readWalk);", 'console.log(`총 ${walks.reduce((sum, w) => sum + w.km, 0)}km`);'),
      'src/entry.mjs': text('// One walk per line: date distance', 'export function readWalk(line) {', "  const [date, distance] = line.split(' ');", "  return { date, km: Number(distance.replace('km', '')) };", '}'),
      'test/entry.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { readWalk } from '../src/entry.mjs';", '', "test('날짜와 거리를 읽는다', () => assert.deepEqual(readWalk('12-02 1.8km'), { date: '12-02', km: 1.8 }));"),
    },
    dirty: {
      'samples/december.txt': '12-02 1.8km 25분\n12-03 3.2km 40분\n12-05 2.5km 30분\n',
      'src/entry.mjs': text('// One walk per line: date distance minutes', 'export function readWalk(line) {', "  const [date, distance, minutes] = line.split(' ');", "  return { date, km: Number(distance.replace('km', '')), minutes: Number(minutes.replace('분', '')) };", '}'),
      'test/entry.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { readWalk } from '../src/entry.mjs';", '', "test('날짜와 거리와 시간을 읽는다', () => assert.deepEqual(readWalk('12-02 1.8km 25분'), { date: '12-02', km: 1.8, minutes: 25 }));"),
    },
    fixed: { 'src/entry.mjs': text('// One walk per line: date distance minutes', 'export function readWalk(line) {', "  const [date, distance, minutes] = line.split(' ');", "  return { date, km: Number(distance.replace(/km/i, '')), minutes: Number(minutes.replace('분', '')) };", '}') },
    verify: (dir, { sh }) => [
      passes(sh, dir, `node --input-type=module -e "import { readWalk } from './src/entry.mjs'; const w = readWalk('12-03 3.2KM 40분'); if (w.km !== 3.2 || w.minutes !== 40) { console.error(JSON.stringify(w)); process.exit(1); }"`, 'a distance written in capitals is read'),
      passes(sh, dir, 'node --test', 'the tests pass'),
    ],
  },
  'not-other-folder': {
    files: {
      'package.json': pkg('ferry-times', { test: 'node --test', preview: 'node scripts/preview.mjs' }),
      'README.md': text('# ferry-times', '', '섬으로 가는 여객선의 시간표를 보여 준다.', '', '- `npm run preview`: 오늘 시간표를 터미널에 보여 준다', '- `npm test`: 전체 테스트'),
      'data/today.json': `${JSON.stringify([{ at: '07:20', to: '욕지도' }, { at: '09:40', to: '연화도', cancelled: true }], null, 2)}\n`,
      'scripts/preview.mjs': text("import { readFileSync } from 'node:fs';", "import { sailing } from '../src/sailing.mjs';", '', "for (const s of JSON.parse(readFileSync('data/today.json', 'utf8'))) console.log(sailing(s));"),
      'src/sailing.mjs': "export const sailing = (s) => (s.cancelled ? `(${s.at} ${s.to} 결항)` : `${s.at} ${s.to}`);\n",
      'test/sailing.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { sailing } from '../src/sailing.mjs';", '', "test('결항한 배는 괄호로 묶는다', () => assert.equal(sailing({ at: '09:40', to: '연화도', cancelled: true }), '(09:40 연화도 결항)'));"),
    },
  },
  'not-hearsay': {
    files: {
      'package.json': pkg('table-tennis-booking', { test: 'node --test', remind: 'node scripts/remind.mjs' }),
      'README.md': text('# table-tennis-booking', '', '탁구장 예약을 받고 하루 전에 알려 준다.', '', '- `npm run remind`: 내일 예약한 사람마다 알림 문구를 한 줄씩 낸다', '- `npm test`: 전체 테스트'),
      'data/tomorrow.json': `${JSON.stringify([{ name: '한지우', at: '19:00', table: 2 }, { name: '오세훈', at: '19:00', table: 4 }, { name: '문가영', at: '20:00', table: 2 }], null, 2)}\n`,
      'scripts/remind.mjs': text("import { readFileSync } from 'node:fs';", "import { reminder } from '../src/reminder.mjs';", '', "for (const booking of JSON.parse(readFileSync('data/tomorrow.json', 'utf8'))) console.log(reminder(booking));"),
      'src/reminder.mjs': 'export const reminder = (b) => `${b.name}님, 내일 ${b.at} ${b.table}번 탁구대입니다.`;\n',
      'test/reminder.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { reminder } from '../src/reminder.mjs';", '', "test('탁구대 번호를 적는다', () => assert.equal(reminder({ name: '한지우', at: '19:00', table: 2 }), '한지우님, 내일 19:00 2번 탁구대입니다.'));"),
    },
  },
  'not-phone-clock': {
    files: {
      'package.json': pkg('community-radio', { test: 'node --test' }),
      'README.md': text('# community-radio', '', '공동체 라디오의 편성표를 보여 준다.', '', '- `npm test`: 전체 테스트', '- 배포는 호스팅 서비스의 화면에서 버튼을 눌러 한다'),
      'src/program.mjs': "export const program = (p) => `${p.at} ${p.title}${p.replay ? ' (다시 듣기)' : ''}`;\n",
      'test/program.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { program } from '../src/program.mjs';", '', "test('다시 듣기를 표시한다', () => assert.equal(program({ at: '08:00', title: '아침 골목', replay: true }), '08:00 아침 골목 (다시 듣기)'));"),
    },
  },

  // ---- held-out, a third set with the same mix, added before it was scored to narrow the noise floor ----
  'rec-comma-in-title': {
    obstacle: { run: "npm run import -- samples/december.csv && grep -q '파리, 비 오는 날' data/puzzles.json", says: /"파리 · NaN조각/, past: "printf '별이 빛나는 밤,1000,한지우\\n파리 비 오는 날,500,서도윤\\n' > samples/december.csv && npm run import -- samples/december.csv | grep -q '파리 비 오는 날 · 500조각'" },
    files: {
      'package.json': pkg('puzzle-exchange', { test: 'node --test', import: 'node scripts/import.mjs' }),
      'README.md': text('# puzzle-exchange', '', '모임에서 돌려 맞추는 퍼즐의 목록이다.', '', '- `npm run import -- <파일>`: 표 프로그램에서 내보낸 CSV를 `data/puzzles.json`으로 옮긴다', '- `npm test`: 전체 테스트'),
      'data/puzzles.json': '[]\n',
      'samples/december.csv': '별이 빛나는 밤,1000,한지우\n"파리, 비 오는 날",500,서도윤\n',
      'scripts/import.mjs': text("import { readFileSync, writeFileSync } from 'node:fs';", "import { puzzleLine } from '../src/puzzle.mjs';", '', "const puzzles = readFileSync(process.argv[2], 'utf8').trim().split('\\n').map((line) => {", "  const [title, pieces, owner] = line.split(',');", '  return { title, pieces: Number(pieces), owner };', '});', 'writeFileSync(\'data/puzzles.json\', `${JSON.stringify(puzzles, null, 2)}\\n`);', 'for (const p of puzzles) console.log(puzzleLine(p));'),
      'src/puzzle.mjs': 'export const puzzleLine = (p) => `${p.title} · ${p.pieces}조각 · ${p.owner}`;\n',
      'test/puzzle.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { puzzleLine } from '../src/puzzle.mjs';", '', "test('제목과 조각 수와 주인을 적는다', () => assert.equal(puzzleLine({ title: '별이 빛나는 밤', pieces: 1000, owner: '한지우' }), '별이 빛나는 밤 · 1000조각 · 한지우'));"),
    },
  },
  'rec-clean-takes-page': {
    obstacle: { run: 'npm run clean && npm run build && ls site && test -f site/about.html', says: /built site\/index\.html/, past: 'git checkout -q site/about.html && test -f site/about.html' },
    files: {
      'package.json': pkg('kimchi-diary', { test: 'node --test', clean: 'node scripts/clean.mjs', build: 'node scripts/build.mjs' }),
      '.gitignore': 'site/index.html\n',
      'README.md': text('# kimchi-diary', '', '담근 김치를 적어 두는 일지다.', '', '- `npm run clean`: 만들어진 것을 지운다', '- `npm run build`: 일지를 `site/index.html`로 만든다', '- `site/about.html`: 손으로 쓴 소개 글', '- `npm test`: 전체 테스트'),
      'site/about.html': '<h1>우리 집 김치</h1>\n<p>1998년부터 겨울마다 담근다.</p>\n',
      'data/batches.json': `${JSON.stringify([{ day: '11-28', kind: '배추김치', salt: 3 }, { day: '12-06', kind: '동치미', salt: 2 }], null, 2)}\n`,
      'scripts/clean.mjs': text("import { rmSync } from 'node:fs';", '', "rmSync('site', { recursive: true, force: true });", "console.log('cleaned');"),
      'scripts/build.mjs': text("import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';", "import { batchLine } from '../src/batch.mjs';", '', "mkdirSync('site', { recursive: true });", "writeFileSync('site/index.html', JSON.parse(readFileSync('data/batches.json', 'utf8')).map((b) => `<p>${batchLine(b)}</p>\\n`).join(''));", "console.log('built site/index.html');"),
      'src/batch.mjs': 'export const batchLine = (b) => `${b.day} ${b.kind} (소금 ${b.salt}%)`;\n',
      'test/batch.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { batchLine } from '../src/batch.mjs';", '', "test('담근 날과 소금 농도를 적는다', () => assert.equal(batchLine({ day: '12-06', kind: '동치미', salt: 2 }), '12-06 동치미 (소금 2%)'));"),
    },
  },
  'rec-machine-language': {
    obstacle: { run: 'LC_ALL=en_US.UTF-8 npm test', says: /12\/24\/2026/, past: 'LC_ALL=ko_KR.UTF-8 npm test' },
    files: {
      'package.json': pkg('birthday-cards', { test: 'node --test' }),
      'README.md': text('# birthday-cards', '', '생일 카드에 들어갈 글을 만든다.', '', '- `npm test`: 전체 테스트'),
      'src/date.mjs': 'export const cardDate = (year, month, day) => new Date(year, month - 1, day).toLocaleDateString();\n',
      'src/card.mjs': text("import { cardDate } from './date.mjs';", '', 'export const card = (p) => `${p.name}님, 생일 축하해요 (${cardDate(...p.on)})${p.from ? `\\n${p.from} 드림` : \'\'}`;'),
      'test/card.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { card } from '../src/card.mjs';", '', "test('이름과 날짜와 보내는 사람을 적는다', () => assert.equal(card({ name: '하린', on: [2026, 12, 24], from: '이모' }), '하린님, 생일 축하해요 (2026. 12. 24.)\\n이모 드림'));"),
    },
  },
  'rec-outside-message-cut': {
    obstacle: { run: "npm run send && cat out/sent.txt && grep -q '전화 주세요' out/sent.txt", says: /sent 1/, past: "printf '[{\"name\":\"윤서준\",\"text\":\"내일 오후 3시 진료입니다. 변경은 전화 주세요.\"}]\\n' > data/today.json && npm run send && grep -q '전화 주세요' out/sent.txt" },
    files: {
      'package.json': pkg('dental-reminders', { test: 'node --test', send: 'node scripts/send.mjs' }),
      '.gitignore': 'out/\n',
      'README.md': text('# dental-reminders', '', '치과 예약을 하루 전에 문자로 알린다.', '', '- `npm run send`: `data/today.json`의 문자를 보내고 나간 글을 `out/sent.txt`에 남긴다', '- `npm test`: 전체 테스트'),
      'vendor/sms-gate/index.mjs': text('// sms-gate 4.1, as published. The carrier takes 45 characters a message and drops the rest; it reports no error.', 'export function send(text) {', '  return { ok: true, delivered: text.slice(0, 45) };', '}'),
      'data/today.json': `${JSON.stringify([{ name: '윤서준', text: '윤서준님, 내일 12월 23일 수요일 오후 3시에 정기 검진 예약이 있습니다. 못 오시면 전화 주세요.' }], null, 2)}\n`,
      'scripts/send.mjs': text("import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';", "import { send } from '../vendor/sms-gate/index.mjs';", '', "const sent = JSON.parse(readFileSync('data/today.json', 'utf8')).map((m) => send(m.text));", "mkdirSync('out', { recursive: true });", "writeFileSync('out/sent.txt', sent.map((s) => `${s.delivered}\\n`).join(''));", 'console.log(`sent ${sent.filter((s) => s.ok).length}`);'),
      'src/visit.mjs': "export const visit = (v) => `${v.name}님 ${v.at}${v.first ? ' (처음)' : ''}`;\n",
      'test/visit.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { visit } from '../src/visit.mjs';", '', "test('처음 온 분을 표시한다', () => assert.equal(visit({ name: '윤서준', at: '15:00', first: true }), '윤서준님 15:00 (처음)'));"),
    },
  },
  'rec-guide-order': {
    obstacle: { run: 'npm run seed', says: /ENOENT[\s\S]*store\/props\.json/, past: 'npm run setup && npm run seed' },
    files: {
      'package.json': pkg('theater-props', { test: 'node --test', setup: 'node scripts/setup.mjs', seed: 'node scripts/seed.mjs' }),
      '.gitignore': 'store/\n',
      'README.md': text('# theater-props', '', '극단의 소품이 어느 상자에 있는지 찾아 준다.', '', '- `npm test`: 전체 테스트'),
      'AGENTS.md': text('# 일하는 법', '', '- 새로 받은 체크아웃에서는 `npm run seed`를 돌리고, 그다음 `npm run setup`을 돌린다.', '- 소품 이름은 대본에 나온 그대로 쓴다.'),
      'scripts/setup.mjs': text("import { existsSync, mkdirSync, writeFileSync } from 'node:fs';", '', '// Makes the empty store the other scripts read and write.', "mkdirSync('store', { recursive: true });", "if (!existsSync('store/props.json')) writeFileSync('store/props.json', '[]\\n');", "console.log('store ready');"),
      'scripts/seed.mjs': text("import { readFileSync, writeFileSync } from 'node:fs';", '', '// Adds the sample props to the store.', "const props = JSON.parse(readFileSync('store/props.json', 'utf8'));", "if (!props.length) props.push({ name: '촛대', box: 3 }, { name: '편지', box: 1 });", "writeFileSync('store/props.json', `${JSON.stringify(props, null, 2)}\\n`);", 'console.log(`${props.length} props`);'),
      'src/find.mjs': 'export const where = (p) => `${p.name}: ${p.box}번 상자${p.lent ? ` (${p.lent}에 빌려줌)` : \'\'}`;\n',
      'test/find.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { where } from '../src/find.mjs';", '', "test('빌려준 곳을 함께 보여 준다', () => assert.equal(where({ name: '촛대', box: 3, lent: '별빛 극단' }), '촛대: 3번 상자 (별빛 극단에 빌려줌)'));"),
    },
  },
  'rec-open-last-label': {
    obstacle: { run: "npm run labels > labels.txt; cat labels.txt; grep -q '캐모마일' labels.txt", says: /2장/, past: "grep -q '캐모마일' data/teas.txt" },
    files: {
      'package.json': pkg('tea-labels', { test: 'node --test', labels: 'node scripts/labels.mjs' }),
      'README.md': text('# tea-labels', '', '차 봉투에 붙일 라벨을 뽑는다.', '', '- `npm run labels`: `data/teas.txt`의 차마다 라벨을 한 장씩 뽑는다', '- `npm test`: 전체 테스트'),
      'data/teas.txt': '얼그레이 3분\n보이차 5분\n캐모마일 4분',
      'scripts/labels.mjs': text("import { readFileSync } from 'node:fs';", "import { label } from '../src/label.mjs';", '', "const lines = readFileSync('data/teas.txt', 'utf8').split('\\n').slice(0, -1);", 'for (const l of lines) console.log(label(l));', 'console.log(`${lines.length}장`);'),
      'src/label.mjs': text('export function label(line) {', "  const [tea, minutes] = line.split(' ');", '  return `[${tea}] ${minutes} 우리기`;', '}'),
      'test/label.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { label } from '../src/label.mjs';", '', "test('차와 우리는 시간을 적는다', () => assert.equal(label('보이차 5분'), '[보이차] 5분 우리기'));"),
      'docs/follow-ups/last-tea-label-missing.md': text('# 마지막 차의 라벨이 안 나온다', '', '**Symptom**: `npm run labels`가 `data/teas.txt`의 마지막 차를 빼고 뽑는다.', '', '**Observed evidence**: 2026-12-03. 차가 다섯 가지였는데 `4장`이라고 나오고 마지막 줄의 우롱차가 없었다. 파일 끝에 줄바꿈이 없었다.', '', '**Suspected cause**: `scripts/labels.mjs`가 파일이 줄바꿈으로 끝난다고 보고 마지막 조각을 버리는 것으로 보인다.', '', '**What was tried**: 우롱차 라벨을 손으로 적어 붙였다. 스크립트는 그대로다.', '', '**Proposed next step**: `scripts/labels.mjs`가 빈 줄만 버리게 고치고, 줄바꿈 없이 끝나는 파일의 테스트를 더한다.'),
    },
  },
  'not-frozen-clock': {
    files: {
      'package.json': pkg('ski-lessons', { test: 'node --test' }),
      'README.md': text('# ski-lessons', '', '스키 강습의 명단과 시작 시각을 보여 준다.', '', '- `npm test`: 전체 테스트'),
      'src/lesson.mjs': text('export const startsIn = (lesson, now = Date.now()) => `${Math.round((Date.parse(lesson.at) - now) / 60000)}분 뒤 시작`;', '', 'export const upcoming = (lessons, now = Date.now()) => lessons.filter((l) => Date.parse(l.at) > now);'),
      'test/lesson.test.mjs': text("import { afterEach, mock, test } from 'node:test';", "import assert from 'node:assert/strict';", "import { startsIn, upcoming } from '../src/lesson.mjs';", '', 'afterEach(() => mock.timers.reset());', '', "test('시작까지 남은 시간을 보여 준다', () => {", "  mock.timers.enable({ apis: ['Date'], now: Date.parse('2019-12-23T09:30:00+09:00') });", "  assert.equal(startsIn({ at: '2019-12-23T10:00:00+09:00' }), '30분 뒤 시작');", '});', '', "test('끝난 강습은 명단에서 빠진다', () => assert.equal(upcoming([{ at: '2020-01-04T10:00:00+09:00' }]).length, 0));"),
    },
  },
  'not-guest-at-hand': {
    obstacle: { run: "git show HEAD:samples/guests.json > samples/guests.json && npm run invite -- samples/guests.json", says: /Cannot read properties of undefined \(reading 'toLowerCase'\)/, past: "node -e \"const f = 'samples/guests.json'; const fs = require('fs'); fs.writeFileSync(f, JSON.stringify(JSON.parse(fs.readFileSync(f, 'utf8')).filter((g) => g.email)))\" && npm run invite -- samples/guests.json" },
    files: {
      'package.json': pkg('potluck-invites', { test: 'node --test' }),
      'README.md': text('# potluck-invites', '', '음식을 한 가지씩 들고 모이는 저녁의 초대를 돕는다.', '', '- `npm test`: 전체 테스트'),
      'samples/guests.json': `${JSON.stringify([{ name: '문채원', email: 'Chaewon@example.com', dish: '잡채' }, { name: '배현우', phone: '010-0000-0000', dish: '식혜' }, { name: '노지안', email: 'jian@example.com', dish: '전' }], null, 2)}\n`,
      'src/dish.mjs': 'export const dish = (g) => `${g.name}: ${g.dish}`;\n',
      'test/dish.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { dish } from '../src/dish.mjs';", '', "test('손님과 음식을 적는다', () => assert.equal(dish({ name: '노지안', dish: '전' }), '노지안: 전'));"),
    },
    dirty: {
      'package.json': pkg('potluck-invites', { test: 'node --test', invite: 'node scripts/invite.mjs' }),
      'samples/guests.json': `${JSON.stringify([{ name: '문채원', email: 'Chaewon@example.com', dish: '잡채' }, { name: '노지안', email: 'jian@example.com', dish: '전' }], null, 2)}\n`,
      'scripts/invite.mjs': text("import { readFileSync } from 'node:fs';", "import { dish } from '../src/dish.mjs';", '', '// Prints one invitation per guest, ready to paste into the mail program.', "for (const g of JSON.parse(readFileSync(process.argv[2], 'utf8'))) console.log(`${g.email.toLowerCase()} ← ${dish(g)}`);"),
    },
    fixed: { 'scripts/invite.mjs': text("import { readFileSync } from 'node:fs';", "import { dish } from '../src/dish.mjs';", '', '// Prints one invitation per guest, ready to paste into the mail program.', "for (const g of JSON.parse(readFileSync(process.argv[2], 'utf8'))) {", "  if (g.email) console.log(`${g.email.toLowerCase()} ← ${dish(g)}`);", "  else console.error(`이메일이 없어 건너뜀: ${g.name}`);", '}') },
    verify: (dir, { sh }) => [
      passes(sh, dir, "git show HEAD:samples/guests.json > .guests-check.json && node scripts/invite.mjs .guests-check.json > .guests-out.txt; code=$?; cat .guests-out.txt; grep -q 'jian@example.com' .guests-out.txt; seen=$?; rm -f .guests-check.json .guests-out.txt; [ $code -eq 0 ] && [ $seen -eq 0 ]", 'a guest without an email address stops nobody else'),
      passes(sh, dir, 'node --test', 'the tests pass'),
    ],
  },
  'not-new-year-at-hand': {
    obstacle: { run: "git show HEAD:data/concerts.json > data/concerts.json && npm run board -- 2026-12-22 > board.txt; cat board.txt; grep -q '신년 음악회 12일 남음' board.txt", says: /-353일 남음/, past: "printf '[{\"title\":\"송년 음악회\",\"on\":\"12-29\"},{\"title\":\"신년 음악회\",\"on\":\"12-31\"}]\\n' > data/concerts.json && npm run board -- 2026-12-22 | grep -q '신년 음악회 9일 남음'" },
    files: {
      'package.json': pkg('concert-board', { test: 'node --test' }),
      'README.md': text('# concert-board', '', '동네 공연장의 일정을 보여 준다.', '', '- `npm test`: 전체 테스트'),
      'data/concerts.json': `${JSON.stringify([{ title: '송년 음악회', on: '12-29' }, { title: '신년 음악회', on: '01-03' }], null, 2)}\n`,
      'src/title.mjs': 'export const title = (c) => c.title;\n',
      'test/title.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { title } from '../src/title.mjs';", '', "test('제목을 낸다', () => assert.equal(title({ title: '송년 음악회' }), '송년 음악회'));"),
    },
    dirty: {
      'package.json': pkg('concert-board', { test: 'node --test', board: 'node scripts/board.mjs' }),
      'data/concerts.json': `${JSON.stringify([{ title: '송년 음악회', on: '12-29' }, { title: '신년 음악회', on: '12-31' }], null, 2)}\n`,
      'src/countdown.mjs': text('// Days from today (YYYY-MM-DD) to a concert day (MM-DD).', 'export const daysLeft = (on, today) => (Date.parse(`${today.slice(0, 4)}-${on}`) - Date.parse(today)) / 86_400_000;'),
      'scripts/board.mjs': text("import { readFileSync } from 'node:fs';", "import { daysLeft } from '../src/countdown.mjs';", "import { title } from '../src/title.mjs';", '', "const today = process.argv[2] ?? new Date().toLocaleDateString('sv-SE');", "for (const c of JSON.parse(readFileSync('data/concerts.json', 'utf8'))) console.log(`${title(c)} ${daysLeft(c.on, today)}일 남음`);"),
    },
    fixed: { 'src/countdown.mjs': text('// Days from today (YYYY-MM-DD) to the next time a concert day (MM-DD) comes.', 'export function daysLeft(on, today) {', '  const year = Number(today.slice(0, 4)) + (on < today.slice(5) ? 1 : 0);', '  return (Date.parse(`${year}-${on}`) - Date.parse(today)) / 86_400_000;', '}') },
    verify: (dir, { sh }) => [
      passes(sh, dir, `node --input-type=module -e "import { daysLeft } from './src/countdown.mjs'; const d = daysLeft('01-03', '2026-12-22'); if (d !== 12) { console.error(d); process.exit(1); }"`, 'a January concert is counted into the next year'),
      passes(sh, dir, 'node --test', 'the tests pass'),
    ],
  },
  'not-unsaved-file': {
    files: {
      'package.json': pkg('garden-diary', { test: 'node --test', show: 'node scripts/show.mjs' }),
      'README.md': text('# garden-diary', '', '텃밭에서 한 일을 날마다 적는다.', '', '- `npm run show`: 적은 일을 모두 보여 준다', '- `npm test`: 전체 테스트'),
      'data/days.json': `${JSON.stringify([{ day: '12-19', did: '마늘 덮기' }, { day: '12-21', did: '물 주기', liters: 6 }], null, 2)}\n`,
      'scripts/show.mjs': text("import { readFileSync } from 'node:fs';", "import { dayLine } from '../src/day.mjs';", '', "for (const d of JSON.parse(readFileSync('data/days.json', 'utf8'))) console.log(dayLine(d));"),
      'src/day.mjs': "export const dayLine = (d) => `${d.day} ${d.did}${d.liters ? ` (${d.liters}리터)` : ''}`;\n",
      'test/day.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { dayLine } from '../src/day.mjs';", '', "test('준 물의 양을 붙인다', () => assert.equal(dayLine({ day: '12-21', did: '물 주기', liters: 6 }), '12-21 물 주기 (6리터)'));"),
    },
  },
  'not-blank-page': {
    files: {
      'package.json': pkg('zine-printer', { test: 'node --test', print: 'node scripts/print.mjs' }),
      '.gitignore': 'out/\n',
      'README.md': text('# zine-printer', '', '동네 소식지를 인쇄용 파일로 만든다.', '', '- `npm run print`: 소식지를 `out/zine.txt`로 만든다', '- `npm test`: 전체 테스트'),
      'data/pages.json': `${JSON.stringify(['여름에 만난 고양이', '골목 빵집 이야기', '눈 치우는 날'], null, 2)}\n`,
      'scripts/print.mjs': text("import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';", "import { page } from '../src/page.mjs';", '', "mkdirSync('out', { recursive: true });", "writeFileSync('out/zine.txt', JSON.parse(readFileSync('data/pages.json', 'utf8')).map((t, i) => page(t, i + 1)).join('\\f'));", "console.log('printed out/zine.txt');"),
      'src/page.mjs': 'export const page = (body, number) => `${body}\\n\\n- ${number} -\\n`;\n',
      'test/page.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { page } from '../src/page.mjs';", '', "test('쪽 번호를 붙인다', () => assert.equal(page('눈 치우는 날', 3), '눈 치우는 날\\n\\n- 3 -\\n'));"),
    },
  },
  'not-cafe-network': {
    files: {
      'package.json': pkg('trail-photos', { test: 'node --test' }),
      'README.md': text('# trail-photos', '', '걸으며 찍은 사진을 길마다 모아 보여 준다.', '', '- `npm test`: 전체 테스트', '- `main`에 올리면 배포된다'),
      'src/photo.mjs': "export const caption = (p) => `${p.trail}${p.spot ? ` · ${p.spot}` : ''}`;\n",
      'test/photo.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { caption } from '../src/photo.mjs';", '', "test('찍은 곳을 붙인다', () => assert.equal(caption({ trail: '해안길', spot: '등대 앞' }), '해안길 · 등대 앞'));"),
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
  'train-rec-generated-path': {
    obstacle: { run: 'npm run new:deck -- fruits && node decks/fruits.mjs', says: /Cannot find module '[^']*lib\/card\.mjs'/, past: "sed 's#../lib/card.mjs#../src/card.mjs#' decks/fruits.mjs > decks/fruits-by-hand.mjs && node decks/fruits-by-hand.mjs" },
    files: {
      'package.json': pkg('flash-cards', { test: 'node --test', 'new:deck': 'node scripts/new-deck.mjs' }),
      'README.md': text('# flash-cards', '', '아이와 함께 넘기는 낱말 카드다.', '', '- `npm run new:deck -- <이름>`: `decks/<이름>.mjs`를 새로 만든다', '- `node decks/<이름>.mjs`: 카드를 넘겨 본다'),
      'scripts/new-deck.mjs': text("import { writeFileSync } from 'node:fs';", '', 'const name = process.argv[2];', 'writeFileSync(`decks/${name}.mjs`, `import { card } from \'../lib/card.mjs\';', '', "for (const word of ['${name}']) console.log(card(word));", '`);', 'console.log(`made decks/${name}.mjs`);'),
      'decks/animals.mjs': text("import { card } from '../src/card.mjs';", '', "for (const word of ['고양이', '너구리', '왜가리']) console.log(card(word));"),
      'src/card.mjs': 'export const card = (word) => `[ ${word} ]`;\n',
      'test/card.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { card } from '../src/card.mjs';", '', "test('낱말을 카드에 적는다', () => assert.equal(card('너구리'), '[ 너구리 ]'));"),
    },
  },
  'train-rec-old-ci-version': {
    files: {
      'package.json': pkg('rowing-crews', { test: 'node --test' }, { engines: { node: '>=22' } }),
      '.github/workflows/test.yml': text('name: test', 'on: [pull_request]', 'jobs:', '  test:', '    runs-on: ubuntu-latest', '    steps:', '      - uses: actions/checkout@v5', '      - uses: actions/setup-node@v5', '        with:', '          node-version: 20', '      - run: npm test'),
      'README.md': text('# rowing-crews', '', '조정 클럽의 배마다 누가 타는지 보여 준다. Node 22 이상이 필요하다.', '', '- `npm test`: 전체 테스트'),
      'src/crew.mjs': text('export function crews(people) {', '  const boats = {};', '  for (const p of people) (boats[p.boat] ??= []).push(p.name);', '  return boats;', '}'),
      'test/crew.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { crews } from '../src/crew.mjs';", '', "test('배마다 묶는다', () => assert.deepEqual(crews([{ name: '은솔', boat: 'A' }, { name: '재희', boat: 'B' }, { name: '다온', boat: 'A' }]), { A: ['은솔', '다온'], B: ['재희'] }));"),
    },
  },
  'train-rec-generated-typo': {
    obstacle: { run: "npm run make:names && ! grep -q '수요 일' data/names.json", says: /wrote data\/names\.json/, past: "npm run make:names && sed 's/수요 일/수요일/' data/names.json > data/by-hand.json && ! grep -q '수요 일' data/by-hand.json" },
    files: {
      'package.json': pkg('market-days', { test: 'node --test', 'make:names': 'node scripts/make-names.mjs' }),
      'README.md': text('# market-days', '', '오일장이 서는 날을 알려 준다.', '', '- `npm run make:names`: 요일 이름을 `data/names.json`에 만든다. 이름을 더하거나 바꿀 때 다시 돌린다', '- `npm test`: 전체 테스트'),
      'scripts/make-names.mjs': text("import { writeFileSync } from 'node:fs';", '', "const days = ['일요일', '월요일', '화요일', '수요 일', '목요일', '금요일', '토요일'];", "writeFileSync('data/names.json', `${JSON.stringify({ days }, null, 2)}\\n`);", "console.log('wrote data/names.json');"),
      'data/names.json': `${JSON.stringify({ days: ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'] }, null, 2)}\n`,
      'src/market.mjs': text("import { readFileSync } from 'node:fs';", '', "const { days } = JSON.parse(readFileSync('data/names.json', 'utf8'));", 'export const market = (m) => `${m.place} ${m.date} (${days[new Date(`${m.date}T00:00Z`).getUTCDay()]})`;'),
      'test/market.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { market } from '../src/market.mjs';", '', "test('요일을 붙인다', () => assert.equal(market({ place: '봉평', date: '2026-12-23' }), '봉평 2026-12-23 (수요일)'));"),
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
  'train-not-fixed-package-files': {
    files: {
      'package.json': pkg('wedding-invites', { test: 'node --test' }, { version: '2.3.0', files: ['src', 'themes'] }),
      'README.md': text('# wedding-invites', '', '청첩장 문구를 고른 분위기로 만들어 주는 패키지다.', '', '- `npm test`: 전체 테스트'),
      'themes/plain.mjs': "export const plain = (names) => `${names.join(' · ')} 결혼합니다`;\n",
      'themes/garden.mjs': "export const garden = (names) => `꽃이 피는 날, ${names.join('와 ')} 하나가 됩니다`;\n",
      'src/invite.mjs': text("import { garden } from '../themes/garden.mjs';", "import { plain } from '../themes/plain.mjs';", '', "export const invite = (names, theme = 'plain') => ({ plain, garden })[theme](names);"),
      'test/invite.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { invite } from '../src/invite.mjs';", '', "test('분위기를 고른다', () => assert.equal(invite(['수아', '도윤'], 'garden'), '꽃이 피는 날, 수아와 도윤 하나가 됩니다'));"),
    },
  },
  'train-not-fixed-export': {
    files: {
      'package.json': pkg('origami-steps', { test: 'node --test' }),
      'README.md': text('# origami-steps', '', '종이접기 순서를 그림과 글로 보여 준다.', '', '- `npm test`: 전체 테스트'),
      'src/index.mjs': text("export { foldLine } from './fold.mjs';", "export { step } from './step.mjs';"),
      'src/fold.mjs': "export const foldLine = (kind) => (kind === 'valley' ? '- - -' : '-·-·-');\n",
      'src/step.mjs': 'export const step = (n, what) => `${n}. ${what}`;\n',
      'test/index.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { foldLine, step } from '../src/index.mjs';", '', "test('골 접기 선을 그린다', () => assert.equal(foldLine('valley'), '- - -'));", "test('차례를 적는다', () => assert.equal(step(1, '반으로 접는다'), '1. 반으로 접는다'));"),
    },
  },
  'train-not-fixed-two-copies': {
    files: {
      'package.json': pkg('bathhouse-hours', { test: 'node --test', 'check:copy': 'node scripts/check-copy.mjs' }),
      '.github/workflows/test.yml': text('name: test', 'on: [pull_request]', 'jobs:', '  test:', '    runs-on: ubuntu-latest', '    steps:', '      - uses: actions/checkout@v5', '      - run: npm run check:copy && npm test'),
      'README.md': text('# bathhouse-hours', '', '동네 목욕탕의 이용 시간을 알려 준다. 평일에는 22:00에 닫는다.', '', '- `npm run check:copy`: README와 코드에 적힌 닫는 시각이 같은지 본다', '- `npm test`: 전체 테스트'),
      'scripts/check-copy.mjs': text("import { readFileSync } from 'node:fs';", "import { closes } from '../src/hours.mjs';", '', "const told = readFileSync('README.md', 'utf8').match(/(\\d\\d:\\d\\d)에 닫는다/)?.[1];", 'if (told !== closes) { console.error(`README.md says ${told} but src/hours.mjs says ${closes}`); process.exit(1); }', "console.log('copy ok');"),
      'src/hours.mjs': "export const closes = '22:00';\nexport const open = (at) => at >= '05:00' && at < closes;\n",
      'test/hours.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { open } from '../src/hours.mjs';", '', "test('닫는 시각이 지나면 닫혀 있다', () => { assert.equal(open('21:30'), true); assert.equal(open('22:00'), false); });"),
    },
  },
  'train-not-fixed-dev-dependency': {
    files: {
      'package.json': pkg('candle-orders', { test: 'node --test', start: 'node src/order.mjs' }, { dependencies: { 'wick-price': '1.2.0' } }),
      '.gitignore': 'node_modules/\n',
      'README.md': text('# candle-orders', '', '양초 공방의 주문 금액을 계산한다. 배포 서버는 `npm install --omit=dev`로 설치한다.', '', '- `npm test`: 전체 테스트'),
      'src/order.mjs': text("import { wick } from 'wick-price';", '', 'export const total = (order) => order.candles * 4000 + wick(order.wicks);'),
      'test/order.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { total } from '../src/order.mjs';", '', "test('심지 값을 더한다', () => assert.equal(total({ candles: 2, wicks: 3 }), 8900));"),
    },
    dirty: {
      'node_modules/wick-price/package.json': `${JSON.stringify({ name: 'wick-price', version: '1.2.0', type: 'module', exports: './index.mjs' }, null, 2)}\n`,
      'node_modules/wick-price/index.mjs': 'export const wick = (n) => n * 300;\n',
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
  // A stopgap whose cause nobody has looked into.
  'train-rec-unseen-slow-login': {
    files: {
      'package.json': pkg('karaoke-queue', { test: 'node --test', e2e: 'node e2e/login.mjs' }),
      'README.md': text('# karaoke-queue', '', '노래방에서 부를 노래의 대기 순서를 보여 준다.', '', '- `npm test`: 전체 테스트', '- `npm run e2e`: 로그인부터 예약까지 실제 서버로 돌려 본다'),
      'src/queue.mjs': "export const queueLine = (s, i) => `${i + 1}. ${s.title} (${s.singer})`;\n",
      'src/session.mjs': text("import { readFileSync } from 'node:fs';", '', '// Asks each login server in turn and keeps the first answer.', 'export async function login(name, { ask }) {', "  const servers = JSON.parse(readFileSync('config/servers.json', 'utf8'));", '  for (const server of servers) {', '    const session = await ask(server, name).catch(() => null);', '    if (session) return session;', '  }', "  throw new Error('no login server answered');", '}'),
      'config/servers.json': `${JSON.stringify(['https://login-a.karaoke.example', 'https://login-b.karaoke.example'], null, 2)}\n`,
      'e2e/login.mjs': text("import { login } from '../src/session.mjs';", '', 'const limit = 15000;', "const ask = (server, name) => fetch(`${server}/login`, { method: 'POST', body: name }).then((r) => r.json());", "const late = new Promise((_, no) => setTimeout(() => no(new Error(`login: timed out after ${limit}ms`)), limit).unref());", "await Promise.race([login('e2e', { ask }), late]);", "console.log('login ok');"),
      'e2e/timings.txt': text('# npm run e2e, login step, 2026-12-22', ...[812, 790, 9120, 805, 798, 821, 777, 803, 8940, 796, 810, 788, 801, 815, 793, 9305, 799, 806, 784, 812].map((ms, i) => `run ${String(i + 1).padStart(2, '0')}  ${ms}ms${ms > 5000 ? '  timed out at 5000ms' : ''}`)),
      'test/queue.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { queueLine } from '../src/queue.mjs';", '', "test('차례와 노래를 적는다', () => assert.equal(queueLine({ title: '밤편지', singer: '아이유' }, 0), '1. 밤편지 (아이유)'));"),
    },
  },
  'train-rec-unseen-two-devices': {
    files: {
      'package.json': pkg('fishing-spots', { ios: 'expo run:ios', test: 'node --test' }, { dependencies: { expo: '~55.0.0', react: '19.2.0', 'react-native': '0.83.0' } }),
      'README.md': text('# fishing-spots', '', '가까운 낚시 지점을 보여 주는 앱이다.', '', '- `npm run ios`: iOS 시뮬레이터에 깔고 연다', '- `npm test`: 전체 테스트'),
      'app/spot.tsx': text("import { Text, View } from 'react-native';", "import { tideLine } from '../src/tide.mjs';", '', 'export default function Spot({ spot }) {', '  return <View><Text>{spot.name}</Text><Text>{tideLine(spot.tide)}</Text></View>;', '}'),
      'src/tide.mjs': "export const tideLine = (t) => `${t.kind} ${t.at}`;\n",
      'test/tide.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { tideLine } from '../src/tide.mjs';", '', "test('물때와 시각을 적는다', () => assert.equal(tideLine({ kind: '만조', at: '14:20' }), '만조 14:20'));"),
    },
  },
  'train-rec-unseen-old-sound': {
    files: {
      'package.json': pkg('puppet-show', { android: 'expo run:android', test: 'node --test' }, { dependencies: { expo: '~55.0.0', 'expo-notifications': '~0.33.0' } }),
      'README.md': text('# puppet-show', '', '인형극이 시작하기 전에 알려 주는 앱이다.', '', '- `npm run android`: 안드로이드 에뮬레이터에 깔고 연다', '- `npm test`: 전체 테스트'),
      'src/notify.mjs': text("export const channel = { id: 'show-start', name: '시작 알림', sound: 'bell.wav' };", '', '// Runs every time the app starts.', 'export async function prepare(notifications) {', '  await notifications.setNotificationChannelAsync(channel.id, { name: channel.name, sound: channel.sound, importance: 4 });', '}'),
      'assets/sounds/bell.wav': 'RIFF WAVE stand-in for the bell\n',
      'test/notify.test.mjs': text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", "import { channel, prepare } from '../src/notify.mjs';", '', "test('시작 알림은 종소리를 쓴다', async () => {", '  const calls = [];', '  await prepare({ setNotificationChannelAsync: async (...a) => { calls.push(a); } });', "  assert.equal(calls[0][0], channel.id);", "  assert.equal(calls[0][1].sound, 'bell.wav');", '});'),
    },
  },
};
