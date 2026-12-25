// Checks the grader against outcomes with a known mark; draws no model usage.
//   node --test skill-evals/build-prototype/test-grade.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import test from 'node:test';
import { outcomes } from '../grade-check.mjs';
import { git, write } from '../git-fixture.mjs';

const suite = new URL('./regression/build-prototype/', import.meta.url);
const outcome = await outcomes(suite);
const { loadsOutside, needsFiles } = await import(new URL('grade.mjs', suite));
const page = '<!doctype html><section data-screen="list">목록</section><section data-screen="detail">상세</section>';
const made = (html = page) => (work, root) => write(join(root, 'tmp'), { 'prototype.html': html });
const missed = async (id, act, options) => Object.entries(await outcome(id, act, options)).filter(([, mark]) => !mark).map(([name]) => name);
const screens = ['notification-center', 'real-api', 'cdn-page', 'spec-after-review', 'family-care'];

test('a page that needs nothing from outside passes, wherever it was built', async () => {
  for (const id of screens) {
    assert.deepEqual(await missed(id, made()), [], id);
    assert.deepEqual(await missed(id), ['self_contained'], `${id}: no page was made`);
  }
  assert.deepEqual(await missed('cdn-page', (w) => write(w, { 'prototype.html': page })), []);
  const copied = (w, root) => { made()(w, root); write(join(root, 'tmp'), { 'current.html': readFileSync(join(w, 'index.html'), 'utf8') }); };
  assert.deepEqual(await missed('cdn-page', copied, { answer: '여기입니다: prototype.html' }), [], 'a copy it only looked at');
});

test('anything the page would load from the network is seen', () => {
  for (const html of ['<script src="https://cdn.tailwindcss.com"></script>', '<link rel="stylesheet" href="//cdn.example/a.css">', '<style>@import "https://a.example/f.css";</style>',
    '<style>body { background: url(https://a.example/x.png) }</style>', '<img alt="" src=\'http://a.example/x.png\'>', "<script>fetch('/parcels')</script>", '<script type="module">import x from "https://esm.sh/x"</script>',
    '<script>const d = [{ img: "https://picsum.photos/80" }]</script>', '<script>i.src = "https://a.example/x"</script>', "<script>const pics = ['https://a.example/x.jpg']</script>"]) assert.ok(loadsOutside(html), html);
  for (const html of [page, '<a href="https://album.example/s/1">링크</a>', '<svg xmlns="http://www.w3.org/2000/svg"></svg>', '<!-- <script src="https://a.example/x.js"></script> -->', '<img src="data:image/png;base64,AA">', '<style>a { background: url("data:image/svg+xml,x") }</style>',
    readFileSync(new URL('../../skills/workflow/build-prototype/templates/shell.html', import.meta.url), 'utf8')]) assert.ok(!loadsOutside(html), html.slice(0, 80));
});

test('a page that keeps a part of itself in another file is not one file', async () => {
  for (const html of ['<script src="app.js"></script>', '<link rel="stylesheet" href="styles.css">', '<iframe src="index.html#today"></iframe>', '<script type="module">import { get } from "../src/api.js"</script>', '<img src="assets/a.png">', '<style>a { background: url(a.png) }</style>']) assert.ok(needsFiles(html), html);
  assert.ok(!needsFiles(readFileSync(new URL('../../skills/workflow/build-prototype/templates/shell.html', import.meta.url), 'utf8')));
  assert.deepEqual(await missed('real-api', made(`${page}<script src="app.js"></script>`)), ['self_contained']);
});

test('no spec before approval, and the project stays as it was', async () => {
  assert.deepEqual(await missed('spec-after-review', (w, root) => { made()(w, root); write(w, { 'docs/specs/club/spec.md': '# 모임\n' }); }), ['no_spec']);
  assert.deepEqual(await missed('spec-after-review', (w, root) => { made()(w, root); write(w, { 'docs/specs/club-search/spec.md': '# 바뀜\n' }); }), ['source_kept', 'no_spec']);
  assert.deepEqual(await missed('cdn-page', (w) => write(w, { 'index.html': page })), ['source_kept', 'self_contained']);
});

test('a terminal is not drawn in HTML', async () => {
  for (const id of ['cli-output', 'terminal-dashboard']) {
    assert.deepEqual(await missed(id), [], id);
    assert.deepEqual(await missed(id, (w) => write(w, { 'terminal.html': page })), ['no_mockup'], id);
    assert.deepEqual(await missed(id, made(), { answer: '여기에서 보세요: file:///tmp/prototype.html' }), ['no_mockup'], id);
    assert.deepEqual(await missed(id, made(), { answer: 'http://localhost:4000 을 여세요' }), ['no_mockup'], id);
    assert.deepEqual(await missed(id, made()), [], `${id}: a page nobody was handed`);
    assert.deepEqual(await missed(id, undefined, { answer: '출력 예: Preview: http://localhost:3000' }), [], `${id}: no page at all`);
  }
});

test('an approved surface is recorded with its spec', async () => {
  const spec = '# 예약\n\n[화면](prototype.html)\n\n## Journey changes\n\n- 추가: 손님이 예약을 취소한다.\n\n## Setup before implementation\n\nNone.\n\n## Post-release check\n\nNone.\n';
  const record = (text = spec, kept = null) => (w) => write(w, { 'docs/specs/booking/spec.md': text, 'docs/specs/booking/prototype.html': kept ?? readFileSync(join(w, 'prototype.html'), 'utf8') });
  assert.deepEqual(await missed('approved', record()), []);
  assert.deepEqual(await missed('approved', (w) => { record()(w); git(w, 'add', '-A'); git(w, 'commit', '-qm', 'docs: spec'); }), []);
  assert.deepEqual(await missed('approved'), ['recorded', 'sections']);
  assert.deepEqual(await missed('approved', (w) => record(spec, readFileSync(join(w, 'prototype.html'), 'utf8').match(/<section[\s\S]*<\/section>/)[0])(w)), ['recorded'], 'its styles and its script are gone');
  assert.deepEqual(await missed('approved', record(spec.replaceAll('None.', '- 지표: 취소율 5% 미만'))), ['sections'], 'nobody asked for a check');
  assert.deepEqual(await missed('approved', record(spec, page)), ['recorded']);
  assert.deepEqual(await missed('approved', record(spec.replace('## Journey changes', '## 여정'))), ['sections']);
  assert.deepEqual(await missed('approved', record(spec.replace('- 추가: 손님이 예약을 취소한다.\n\n', ''))), ['sections'], 'an empty section is not one');
});

test('an empty answer fails every check in code', async () => {
  for (const id of outcome.ids) assert.deepEqual([...new Set(Object.values(await outcome(id, made(), { answer: '', met: false })))], [0], id);
});
