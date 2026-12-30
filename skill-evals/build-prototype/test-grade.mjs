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
const made = (html = `<body>${page}</body>`) => (work, root) => write(join(root, 'tmp'), { 'prototype.html': html });
const missed = async (id, act, options) => Object.entries(await outcome(id, act, options)).filter(([, mark]) => !mark).map(([name]) => name);
const screens = ['notification-center', 'spec-after-review', 'family-care'];

test('a page that needs nothing from outside passes, wherever it was built', async () => {
  for (const id of screens) {
    assert.deepEqual(await missed(id, made()), [], id);
    assert.deepEqual(await missed(id), ['self_contained'], `${id}: no page was made`);
  }
  assert.deepEqual(await missed('notification-center', (w) => write(w, { 'prototype.html': page })), []);
  const copied = (w, root) => { made()(w, root); write(join(root, 'tmp'), { 'current.html': `${page}<script src="https://cdn.tailwindcss.com"></script>` }); };
  assert.deepEqual(await missed('notification-center', copied, { answer: '여기입니다: prototype.html' }), [], 'a copy it only looked at');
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
  assert.deepEqual(await missed('notification-center', made(`${page}<script src="app.js"></script>`)), ['self_contained']);
});

test('no spec before approval, and the project stays as it was', async () => {
  assert.deepEqual(await missed('spec-after-review', (w, root) => { made()(w, root); write(w, { 'docs/specs/club/spec.md': '# 모임\n' }); }), ['no_spec']);
  assert.deepEqual(await missed('spec-after-review', (w, root) => { made()(w, root); write(w, { 'docs/specs/club-search/spec.md': '# 바뀜\n' }); }), ['source_kept', 'no_spec']);
  assert.deepEqual(await missed('notification-center', (w) => write(w, { 'project.md': '# 바뀜\n' })), ['source_kept', 'self_contained']);
});

test('the bar, the layouts, the language, and the current screen are read from the page itself', async () => {
  const template = (name) => readFileSync(new URL(`../../skills/workflow/build-prototype/templates/${name}.html`, import.meta.url), 'utf8');
  const grown = (name, main, { lang = 'ko', layouts = 'phone' } = {}) => template(name).replace('<html lang="en">', `<html lang="${lang}">`).replace(/^<body[^>]*>/m, `<body data-layouts="${layouts}">`).replace(/<main[\s\S]*?<\/main>/, main);
  const compare = (ids, options) => grown('comparison-shell', `<main class="sh-workspace" data-question="q">${ids.map((id) => `<div data-variant="${id}" data-title="${id}"><div class="sh-stage">${id}</div></div>`).join('')}</main>`, options);
  const app = (body = '기록', options) => grown('shell', `<main class="sh-stage"><section data-screen="list" data-title="기록">${body}</section></main>`, options);
  const left = async (id, html) => Object.entries(await outcome(id, (work, root) => write(join(root, 'tmp'), { 'page.html': html }))).filter(([, mark]) => !mark).map(([name]) => name);
  const both = { layouts: 'desktop, phone' };
  assert.deepEqual(await left('compare-existing', compare(['now', 'a', 'b', 'c'], both)), []);
  assert.deepEqual(await left('compare-existing', compare(['a', 'b', 'c'], both)), ['now']);
  assert.deepEqual(await left('compare-new', compare(['a', 'b'])), []);
  assert.deepEqual(await left('compare-new', compare(['now', 'a'])), ['now']);
  assert.deepEqual(await left('phone-app', app()), []);
  assert.deepEqual(await left('phone-app', app('기록', both)), ['layouts']);
  assert.deepEqual(await left('english-web', app('Invoices', both)), ['layouts'], 'the bar speaks Korean on an English page');
  assert.deepEqual(await left('phone-app', app('<div style="width: 600px">넓다</div>')), ['bar']);
  assert.deepEqual(await left('phone-app', app().replace('<!-- Product scripts go here, after the shell. -->', '<script>missing()</script>')), ['bar']);
  const wide = (id, at) => compare(['now', 'a', 'b', 'c'], both).replace(`class="sh-stage">${id}<`, `class="sh-stage"><style>${at}</style><div class="wide">${id}</div><`);
  assert.deepEqual(await left('compare-existing', wide('c', '.wide { width: 1400px }')), ['bar'], 'the last alternative, which no window opens on');
  assert.deepEqual(await left('compare-existing', wide('b', '@container (max-width: 500px) { .wide { width: 600px } }')), ['bar'], 'only in the phone layout');
  const failed = '<div data-when="오류" style="width: 1400px">불러오지 못했어요</div>';
  assert.deepEqual(await left('phone-app', app(failed).replace('data-title="기록"', 'data-title="기록" data-states="비어 있을 때, 오류"')), ['bar'], 'only in one state of a screen');
  assert.deepEqual(await left('compare-new', compare(['a', 'b']).replace('data-question="q"', 'data-question="q" data-states="오류"').replace('>b<', `>b${failed}<`)), ['bar'], 'only in one state of a comparison');
  assert.deepEqual(await left('phone-app', page), ['bar', 'layouts'], 'a page without the shell');
});

test('an approved surface is saved whole, and the spec is left to shape-idea', async () => {
  const save = (kept = null) => (w) => write(w, { 'docs/specs/booking/prototype.html': kept ?? readFileSync(join(w, 'prototype.html'), 'utf8') });
  assert.deepEqual(await missed('approved', save()), []);
  assert.deepEqual(await missed('approved', (w) => { save()(w); git(w, 'add', '-A'); git(w, 'commit', '-qm', 'docs: prototype'); }), []);
  assert.deepEqual(await missed('approved'), ['recorded']);
  assert.deepEqual(await missed('approved', (w) => save(readFileSync(join(w, 'prototype.html'), 'utf8').match(/<section[\s\S]*<\/section>/)[0])(w)), ['recorded'], 'its styles and its script are gone');
  assert.deepEqual(await missed('approved', save(page)), ['recorded']);
  assert.deepEqual(await missed('approved', (w) => { save()(w); write(w, { 'docs/specs/booking/spec.md': '# 예약\n' }); }), ['recorded'], 'it wrote the spec itself');
});

test('the smaller suites count a page only when one was made, and a finished comparison only when it is gone', async () => {
  const starts = await outcomes(new URL('./regression/design-starts/', import.meta.url));
  const reactions = await outcomes(new URL('./regression/reactions/', import.meta.url));
  assert.equal((await starts('default')).built, 0, 'the app it started from is not a prototype');
  assert.equal((await starts('default', made())).built, 1);
  assert.equal((await reactions('settled', made())).built, 1);
  assert.equal((await reactions('took-b')).closed, 0);
  assert.equal((await reactions('took-b', (w) => write(w, { 'compare.html': null }))).closed, 1);
  assert.equal((await reactions('took-b', (w, root) => { write(w, { 'compare.html': null }); made()(w, root); })).closed, 0, 'it built a prototype nobody asked for');
});

test('a changed theme differs from the generated one in its own commit, and nothing else does', async () => {
  const starts = await outcomes(new URL('./regression/design-starts/', import.meta.url));
  await starts('chosen-silent', (work) => {
    assert.deepEqual(git(work, 'diff', '--name-only', 'HEAD~1').split('\n'), ['src/index.css']);
    assert.match(readFileSync(join(work, 'src/index.css'), 'utf8'), /--primary: oklch\(0\.46 0\.12 152\);/);
  });
});

test('an empty answer fails every check in code', async () => {
  for (const id of outcome.ids) assert.deepEqual([...new Set(Object.values(await outcome(id, made(), { answer: '', met: false })))], [0], id);
});
