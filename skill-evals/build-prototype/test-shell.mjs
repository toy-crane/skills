// Checks the two templates a prototype and a comparison start from, in a real browser; draws no model usage.
//   node --test skill-evals/build-prototype/test-shell.mjs
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test, { after, before } from 'node:test';
import { chrome } from './chrome.mjs';

const template = (name) => readFileSync(new URL(`../../skills/workflow/build-prototype/templates/${name}.html`, import.meta.url), 'utf8');
const shell = template('shell'), comparison = template('comparison-shell');
const DARK = '.sh-theme-dark { --background: #111; --foreground: #eee }';
const TALL = '<div style="height:3000px">길다</div>';

// A page grown from a template the way the skill asks for it.
function grown(base, stage, { lang = 'ko', layouts = 'desktop,phone', css = DARK } = {}) {
  return base.replace(/<html lang="[^"]*">/, `<html lang="${lang}">`)
    .replace(/^<body[^>]*>/m, `<body data-layouts="${layouts}">`)
    .replace('/* ── product styles', `${css}\n/* ── product styles`)
    .replace(/<main[\s\S]*?<\/main>/, () => stage);
}
const screen = (slug, title, states = '', body = TALL) => `<section data-screen="${slug}" data-title="${title}" data-states="${states}"><h1>${title}</h1>${states.split(',').map((s) => `<p data-when="${s}">${s} 안내</p>`).join('')}${body}</section>`;
const prototype = (sections, options) => grown(shell, `<main class="sh-stage">${sections}</main>`, options);
const compare = (ids, options = {}) => grown(comparison, `<main class="sh-workspace" data-question="추천 버튼" data-states="${options.states ?? '비어 있을 때,불러오지 못했을 때'}">${ids.map((id) => `<div data-variant="${id}" data-title="${id === 'now' ? '지금' : id.toUpperCase()}"><div class="sh-stage">${options.body?.(id) ?? `<h1 data-when="Default">${id}</h1><input aria-label="메모">${TALL}`}</div></div>`).join('')}</main>`, options);
const two = screen('list', '프로젝트', '비어 있을 때,불러오지 못했을 때') + screen('class', '클래스', '코드가 없을 때') + screen('add', '올리기');

let page;
before(async () => { page = await chrome(); });
after(() => page?.close());

// What the bar and the frames look like now. A control that is not on the screen is left out.
const LOOK = `
  const on = (node) => node && node.getClientRects().length > 0;
  const bar = document.querySelector('.sh-bar');
  const text = (node) => node.textContent.trim() || node.getAttribute('aria-label');
  const seg = (name) => [...document.querySelectorAll(name + ' button')].filter(on).map((b) => (b.getAttribute('aria-pressed') === 'true' ? '*' : '') + text(b));
  const look = () => ({
    pick: [...bar.querySelectorAll('.sh-pick > button')].filter(on).map(text), variants: seg('.sh-variants'), pair: seg('.sh-pair'), layouts: seg('.sh-layouts'), more: on(bar.querySelector('.sh-more')), bar: on(bar),
    frames: [...document.querySelectorAll('.sh-view')].filter(on).map((view) => { const f = view.querySelector('.sh-fit'), r = f.getBoundingClientRect(); return { id: view.dataset.variant, title: on(view.querySelector('.sh-title')) ? text(view.querySelector('.sh-title')) : null, inner: f.offsetWidth, x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) }; }),
  });
  const hit = (name, label) => { const b = [...document.querySelectorAll(name)].filter(on).find((n) => !label || text(n) === label); if (!b) throw new Error('not on the screen: ' + name + ' ' + (label ?? '')); b.click(); };
`;
const see = (steps = '') => page.run(`${LOOK} ${steps}; await settle(); return look();`);
const run = (body) => page.run(`${LOOK} ${body}`);

test('both templates carry the same bar and need nothing else', () => {
  const parts = (html) => [...html.matchAll(/<(style|script)>([\s\S]*?)<\/\1>/g)].slice(1).map((m) => m[2]);
  assert.equal(parts(shell).length, 2);
  assert.deepEqual(parts(comparison), parts(shell));
});

test('the bar is one line at every width, and its controls share one look', async () => {
  const pages = {
    prototype: prototype(two), long: prototype(screen('rc', '설정 창 · Remote Control 연결', '한국어로만 끝낸 날이 있는 주') + screen('b', '계정')),
    compare: compare(['now', 'a', 'b', 'c'], { layouts: 'desktop,tablet,phone', body: (id) => screen('rc', '설정 창 · Remote Control 연결', '한국어로만 끝낸 날이 있는 주') + screen('b', '계정') }),
  };
  for (const [name, html] of Object.entries(pages)) {
    for (const width of [1512, 1280, 1024, 720, 521, 520, 390, 360, 320]) {
      await page.open(html, width, 760);
      const got = await run(`
        const controls = [...bar.querySelectorAll('.sh-pick, .sh-seg, .sh-more')].filter((n) => on(n) && !n.closest('.sh-menu'));
        const style = (n) => { const s = getComputedStyle(n); return [n.offsetHeight, s.borderRadius, s.backgroundColor, s.fontSize].join(' '); };
        const alone = [...bar.querySelectorAll('.sh-variants button')].filter(on);
        return { over: bar.scrollWidth - bar.clientWidth, page: document.documentElement.scrollWidth, bar: bar.offsetHeight, looks: [...new Set(controls.map(style))], cut: alone.filter((b) => b.scrollWidth > b.clientWidth).length, count: controls.length };`);
      assert.deepEqual({ over: got.over, page: got.page, bar: got.bar, looks: got.looks, cut: got.cut }, { over: 0, page: width, bar: 52, looks: ['36 9px rgb(45, 46, 50) 15px'], cut: 0 }, `${name} at ${width}`);
      assert.ok(got.count > 0, `${name} at ${width}`);
    }
  }
  assert.deepEqual(page.errors, []);
});

test('long names of alternatives shorten before they push the bar out', async () => {
  const html = compare(['now', 'a', 'b', 'c'], { body: () => screen('rc', '설정 창 · Remote Control 연결') + screen('b', '계정') }).replace(/data-title="([ABC])"/g, 'data-title="$1 버튼 아래에 안내를 계속 보여주기"');
  for (const [width, short] of [[1512, false], [720, true], [390, true], [320, true]]) {
    await page.open(html, width, 760);
    const got = await run(`const b = [...document.querySelectorAll('.sh-variants button')].filter(on); return { over: bar.scrollWidth - bar.clientWidth, short: b.some((n) => n.scrollWidth > n.clientWidth), least: Math.min(...b.map((n) => n.offsetWidth)) };`);
    assert.deepEqual([got.over, got.short], [0, short], `at ${width}`);
    assert.ok(got.least >= 30, `${got.least}px at ${width}`);
  }
});

test('screen and state sit together, and each opens its own list', async () => {
  await page.open(prototype(two));
  assert.deepEqual((await see()).pick, ['프로젝트', '상황']);
  assert.deepEqual(await run(`hit('.sh-name'); return seg('.sh-pick .sh-list');`), ['*프로젝트', '클래스', '올리기']);
  assert.deepEqual(await run(`hit('.sh-when'); return seg('.sh-pick .sh-list');`), ['*평소', '비어 있을 때', '불러오지 못했을 때']);
  assert.deepEqual((await see(`hit('.sh-pick .sh-list button', '비어 있을 때')`)).pick, ['프로젝트', '비어 있을 때']);
  assert.deepEqual(await run(`return [prototypeShell.getState(), [...document.querySelectorAll('[data-when]')].filter(on).map(text), on(bar.querySelector('.sh-list'))];`), ['비어 있을 때', ['비어 있을 때 안내'], false]);
  assert.deepEqual((await see(`hit('.sh-name'); hit('.sh-pick .sh-list button', '클래스')`)).pick, ['클래스', '상황'], 'another screen starts at its usual state');
  assert.deepEqual((await see(`hit('.sh-name'); hit('.sh-pick .sh-list button', '올리기')`)).pick, ['올리기'], 'a screen with one state');
  assert.equal(await run(`hit('.sh-name'); dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); return on(bar.querySelector('.sh-list'));`), false);
});

test('a control with one choice is not there', async () => {
  await page.open(prototype(screen('one', '하나')));
  assert.deepEqual({ ...(await see()), frames: null }, { pick: [], variants: [], pair: [], layouts: ['휴대폰', '*PC'], more: true, bar: true, frames: null });
  await page.open(prototype(screen('one', '하나'), { layouts: 'phone', css: '' }));
  assert.equal((await see()).bar, false, 'nothing is left in the bar');
  await page.open(prototype(screen('one', '하나', '비어 있을 때'), { layouts: 'desktop', css: '' }), 390);
  assert.deepEqual({ ...(await see()), frames: null }, { pick: ['상황'], variants: [], pair: [], layouts: [], more: false, bar: true, frames: null });
  await page.open(prototype(two, { layouts: 'phone,tablet,desktop' }));
  assert.deepEqual((await see()).layouts, ['*휴대폰', '태블릿', 'PC'], 'a wide window opens on the first one listed');
});

test('dark mode is a switch in the menu, only with dark tokens', async () => {
  await page.open(prototype(two));
  const ground = `getComputedStyle(document.querySelector('.sh-stage')).backgroundColor`;
  assert.deepEqual(await run(`const from = ${ground}; hit('.sh-more'); const label = text(bar.querySelector('.sh-menu label')); hit('.sh-menu input'); return [label, from, ${ground}, getComputedStyle(bar).backgroundColor];`),
    ['다크 모드', 'rgb(246, 246, 246)', 'rgb(17, 17, 17)', 'rgb(27, 28, 30)']);
  await page.open(prototype(two, { css: '' }));
  assert.equal((await see()).more, false);
});

test('a phone keeps the bar short and moves the rest into the menu', async () => {
  await page.open(prototype(two), 390, 760);
  let got = await see();
  assert.deepEqual([got.pick, got.layouts, got.more], [['프로젝트', '상황'], [], true]);
  assert.deepEqual((await see(`hit('.sh-more')`)).layouts, ['*휴대폰', 'PC']);
  await page.open(compare(['now', 'a', 'b'], { body: () => two }), 390, 760);
  got = await see();
  assert.deepEqual([got.pick, got.variants, got.pair, got.layouts], [['프로젝트'], ['*지금', 'A', 'B'], [], []]);
  got = await see(`hit('.sh-more'); hit('.sh-menu .sh-list button', '비어 있을 때')`);
  assert.deepEqual(await run(`return [comparisonShell.getState(), seg('.sh-menu .sh-list')];`), ['비어 있을 때', ['평소', '*비어 있을 때', '불러오지 못했을 때']]);
});

test('the bar speaks the language of the page', async () => {
  await page.open(prototype(two, { lang: 'en-US' }));
  assert.deepEqual([(await see()).pick, (await see()).layouts], [['프로젝트', 'State'], ['Phone', '*Desktop']]);
  await page.open(prototype(two, { lang: 'fr' }));
  assert.deepEqual((await see()).layouts, ['Phone', '*Desktop']);
});

test('a comparison opens with two frames, and the bar picks the right one', async () => {
  await page.open(compare(['now', 'a', 'b']));
  let got = await see();
  assert.deepEqual([got.frames.map((f) => [f.id, f.title]), got.variants, got.pair], [[['now', '지금'], ['a', 'A']], ['*A', 'B'], ['한 장', '*두 장']]);
  assert.ok(got.frames[0].x < got.frames[1].x && got.frames[0].y === got.frames[1].y);
  got = await see(`hit('.sh-variants button', 'B')`);
  assert.deepEqual(got.frames.map((f) => f.id), ['now', 'b']);
  got = await see(`hit('.sh-pair button', '한 장')`);
  assert.deepEqual([got.frames.map((f) => [f.id, f.title]), got.variants], [[['b', null]], ['지금', 'A', '*B']]);
  got = await see(`hit('.sh-variants button', '지금'); hit('.sh-pair button', '두 장')`);
  assert.deepEqual(got.frames.map((f) => f.id), ['now', 'a']);

  await page.open(compare(['a', 'b', 'c']));
  got = await see();
  assert.deepEqual([got.frames.map((f) => f.id), got.variants], [['a', 'b'], ['*B', 'C']], 'a new screen has no "now", so A stays on the left');
  await page.open(compare(['now', 'a']));
  got = await see();
  assert.deepEqual([got.frames.map((f) => f.id), got.variants], [['now', 'a'], []], 'one left to pick');
  await page.open(compare(['a', 'now']));
  assert.deepEqual((await see()).frames.map((f) => f.id), ['now', 'a'], 'the current screen comes first');
});

test('a pointer press outside an open list still reaches what it hits', async () => {
  const at = (name, label) => run(`const b = [...document.querySelectorAll('${name}')].filter(on).find((n) => text(n) === '${label}').getBoundingClientRect(); return [b.x + b.width / 2, b.y + b.height / 2];`);
  await page.open(compare(['now', 'a', 'b']));
  await page.mouse(...await at('.sh-when', '상황'));
  assert.equal(await run(`return on(bar.querySelector('.sh-pick .sh-list'));`), true);
  await page.mouse(...await at('.sh-variants button', 'B'));
  assert.deepEqual([(await see()).variants, await run(`return on(bar.querySelector('.sh-pick .sh-list'));`)], [['A', '*B'], false]);
});

test('a call for an alternative shows that alternative', async () => {
  await page.open(compare(['now', 'a', 'b']));
  const ask = (id) => run(`comparisonShell.setVariant('${id}'); return [comparisonShell.getVariant(), look().frames.map((f) => f.id)];`);
  assert.deepEqual(await ask('b'), ['b', ['now', 'b']]);
  assert.deepEqual(await ask('없음'), ['b', ['now', 'b']], 'an unknown one changes nothing');
  assert.deepEqual(await ask('now'), ['now', ['now']], 'the left one is shown alone');
});

test('a comparison that cannot be judged says so', async () => {
  for (const html of [compare(['a', 'b', 'c', 'd']), compare(['a', 'a']), compare(['now']), compare(['a', 'b']).replace('data-question="추천 버튼"', '')]) {
    await page.open(html);
    assert.equal(await page.run(`return document.querySelectorAll('[role=alert]').length;`), 1);
  }
});

test('frames keep their real width, shrink to fit, and stack when narrow', async () => {
  const frames = async (html, width, height = 860, steps) => { await page.open(html, width, height); return (await see(steps)).frames; };
  const web = compare(['now', 'a', 'b']), app = compare(['now', 'a', 'b'], { layouts: 'phone' });
  let [left, right] = await frames(web, 1512);
  assert.deepEqual([left.inner, right.inner, left.w, right.w], [1280, 1280, 724, 724]);
  assert.ok(right.x + right.w <= 1512);
  [left, right] = await frames(app, 1512);
  assert.deepEqual([left.inner, left.w, right.w], [390, 390, 390], 'two phones fit at their real size');
  [left, right] = await frames(app, 720);
  assert.ok(left.y === right.y && right.x + right.w <= 720 && left.w > 300);
  [left, right] = await frames(web, 720);
  assert.ok(left.x === right.x && right.y >= left.y + left.h && right.y + right.h <= 860 && right.w <= 720, 'one above the other');
  assert.equal((await frames(prototype(two), 2400, 1400))[0].w, 1280, 'never larger than real');
  assert.deepEqual((await frames(prototype(two), 390, 760)).map((f) => [f.x, f.y, f.w, f.h]), [[0, 52, 390, 708]], 'a phone is the frame');
  const small = await frames(prototype(two), 390, 760, `hit('.sh-more'); hit('.sh-menu .sh-layouts button', 'PC')`);
  assert.deepEqual([small[0].inner, small[0].w], [1280, 370]);
  assert.equal((await frames(web, 390, 760, `hit('.sh-more'); hit('.sh-menu .sh-layouts button', 'PC')`)).length, 2, 'the desktop layout can be paired on a phone');
});

test('product rules follow the frame, not the window', async () => {
  const css = `${DARK} .side { display: none } @container (min-width: 900px) { .side { display: block } } .dock { position: fixed; bottom: 0; left: 0; right: 0; height: 40px }`;
  await page.open(prototype(screen('a', '가', '', `<p class="side">옆 메뉴</p><nav class="dock">탭</nav>${TALL}`), { css }));
  const at = `(() => { const d = document.querySelector('.dock').getBoundingClientRect(), f = document.querySelector('.sh-fit').getBoundingClientRect(); return [on(document.querySelector('.side')), Math.round(d.left - f.left), Math.round(d.right - f.right), Math.round(d.bottom - f.bottom)]; })()`;
  assert.deepEqual(await run(`return ${at};`), [true, 0, 0, 0]);
  assert.deepEqual(await run(`hit('.sh-layouts button', '휴대폰'); document.querySelector('.sh-stage').scrollTop = 500; await settle(); return ${at};`), [false, 0, 0, 0]);
});

test('scroll, state, and what was typed stay while switching', async () => {
  await page.open(compare(['now', 'a', 'b'], { body: (id) => `<input aria-label="메모"><div style="height:${id === 'a' ? 1500 : 4000}px"></div>` }));
  const tops = `[...document.querySelectorAll('.sh-stage')].filter(on).map((s) => Math.round(s.scrollTop))`;
  assert.deepEqual(await run(`document.querySelector('[data-variant=now] .sh-stage').scrollTop = 400; await settle(); return ${tops};`), [400, 400]);
  const past = await run(`document.querySelector('[data-variant=now] .sh-stage').scrollTop = 2000; await settle(); await settle(); return ${tops};`);
  assert.ok(past[0] === 2000 && past[1] < 1500, `a shorter frame stops at its end and does not pull the other back: ${past}`);
  assert.deepEqual(await run(`document.querySelector('[data-variant=b] input').value = '적음'; hit('.sh-pair button', '한 장'); comparisonShell.setState('비어 있을 때'); hit('.sh-variants button', 'B'); await settle(); return [${tops}, comparisonShell.getVariant(), comparisonShell.getState(), document.querySelector('[data-variant=b] input').value];`), [[2000], 'b', '비어 있을 때', '적음']);
  assert.equal(await run(`const b = [...document.querySelectorAll('.sh-layouts button')].find((n) => text(n) === '휴대폰'); b.focus(); b.click(); await settle(); const kept = text(document.activeElement); hit('.sh-layouts button', 'PC'); await settle(); return kept;`), '휴대폰', 'the keyboard stays where it was');
  assert.deepEqual(await run(`hit('.sh-layouts button', '휴대폰'); await settle(); return [${tops}, comparisonShell.getState(), document.querySelector('[data-variant=b] input').value];`), [[2000], '비어 있을 때', '적음']);
});

test('smooth scrolling in the product does not pull the frames back', async () => {
  await page.open(compare(['now', 'a'], { css: `${DARK} .sh-stage { scroll-behavior: smooth }` }));
  const tops = await run(`document.querySelector('[data-variant=now] .sh-stage').scrollTo({ top: 900, behavior: 'instant' }); await new Promise((r) => setTimeout(r, 700)); return [...document.querySelectorAll('.sh-stage')].map((s) => Math.round(s.scrollTop));`);
  assert.deepEqual(tops, [900, 900]);
});

test('keys, links, and the page calls reach the same places', async () => {
  await page.open(prototype(two + screen('last', '끝', '', '<a href="#class">클래스로</a>')));
  const key = (k) => `document.body.dispatchEvent(new KeyboardEvent('keydown', { key: '${k}', bubbles: true }));`;
  assert.equal(await run(`${key('ArrowRight')} return prototypeShell.getScreen();`), 'class');
  assert.equal(await run(`${key('ArrowLeft')}${key('ArrowLeft')} return prototypeShell.getScreen();`), 'last');
  assert.equal(await run(`document.querySelector('a').click(); await settle(); await settle(); return prototypeShell.getScreen();`), 'class');
  assert.deepEqual((await see(key('m'))).layouts, ['*휴대폰', 'PC']);
  assert.equal(await run(`${key('t')} return document.body.classList.contains('sh-theme-dark');`), true);
  assert.equal(await run(`prototypeShell.showScreen('list'); prototypeShell.setState('없는 것'); return prototypeShell.getState();`), 'Default');
  await page.open(compare(['now', 'a', 'b']));
  assert.deepEqual((await see(key('ArrowRight'))).variants, ['A', '*B']);
  assert.equal(await run(`return document.title;`), '추천 버튼');
  await page.open(compare(['now', 'a'], { states: '', body: () => screen('list', '목록', '', '<a href="#detail">상세로</a>') + screen('detail', '상세') }));
  assert.equal(await run(`document.querySelector('a').click(); await settle(); await settle(); return comparisonShell.getScreen();`), 'detail');
  await page.open(compare(['now', 'a']));
  assert.equal(await run(`comparisonShell.setState('비어 있을 때'); location.hash = 'inside'; await settle(); await settle(); return comparisonShell.getState();`), '비어 있을 때', 'an address of the product itself');
});

test('product styles do not reach the bar', async () => {
  const look = `return JSON.stringify([...bar.querySelectorAll('button')].filter(on).map((b) => [b.offsetWidth, b.offsetHeight, getComputedStyle(b).fontFamily]))`;
  await page.open(prototype(two));
  const plain = await run(look);
  await page.open(prototype(two, { css: `${DARK} html { font-size: 10px } body { font: 20px/2 serif; letter-spacing: 3px; padding: 40px; background: pink } button { width: 100%; min-height: 60px; padding: 30px; border: 4px solid; text-transform: uppercase } svg { width: 80px }` }));
  assert.equal(await run(look), plain);
  const more = `const b = document.querySelector('.sh-more'), s = getComputedStyle(b), r = b.getBoundingClientRect();`;
  const calm = await run(`${more} return [s.backgroundColor, s.color, s.transform];`);
  await page.open(prototype(two, { css: `${DARK} button:hover, .p:hover { background: #fff; transform: translateY(-2px) } button:not(:disabled) { color: red } input[type=checkbox] { width: 90px; background: red }` }));
  await page.mouse(...await run(`${more} return [r.x + r.width / 2, r.y + r.height / 2];`), false);
  assert.deepEqual(await run(`${more} return [s.backgroundColor, s.color, s.transform];`), calm, 'under the pointer');
  assert.equal(await run(`hit('.sh-more'); return document.querySelector('.sh-menu input').offsetWidth;`), 46);
  assert.deepEqual(page.errors, []);
});
