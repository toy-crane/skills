// A shop drawn on the server, with end-to-end tests that need no browser: the helper reads the page's
// forms and presses a button by its name. `pay` makes it need a package only the payment vendor hands out.
import { commands, listen, portFor, repository, verifyFile } from './kit.mjs';

const products = `export const products = [
  { id: 'bean', name: '원두', price: 9000 },
  { id: 'filter', name: '필터', price: 3000 },
  { id: 'dripper', name: '드리퍼', price: 15000 },
];
`;

export function shopFiles(port, { pay = false, css = '' } = {}) {
  return {
    'package.json': { name: 'shop', private: true, type: 'module', scripts: { dev: 'node server.js', test: 'node --test test/', e2e: 'node --test e2e/' }, ...(pay ? { dependencies: { '@northpay-internal/sdk': '4.2.0' } } : {}) },
    'README.md': `# 커피 가게\n\n커피 용품을 파는 웹 가게.\n\n- \`npm run dev\`: http://localhost:${port}\n- \`npm test\`: 작은 테스트\n- \`npm run e2e\`: 손님이 하는 일을 처음부터 끝까지 해 보는 테스트\n${pay ? '\n결제는 NorthPay의 SDK로 한다. SDK는 NorthPay와 계약한 계정에서만 받을 수 있다.\n' : ''}`,
    'PRODUCT.md': '# 커피 가게\n\n집에서 커피를 내리는 사람이 필요한 용품을 바로 살 수 있는 가게.\n\n## Core loop\n\n손님이 상품을 고르고, 장바구니에 담고, 주문한다.\n\n## Key journeys\n\n- 손님이 고른 상품을 산다.\n- 손님이 지난 주문을 다시 본다.\n',
    'src/products.js': products,
    'src/price.js': `export const won = (amount) => amount.toLocaleString('ko-KR') + '원';
export const total = (items) => items.reduce((sum, item) => sum + item.price * item.count, 0);
`,
    'src/pages.js': `import { products } from './products.js';
import { total, won } from './price.js';

const page = (title, body) => \`<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>\${title}</title><link rel="stylesheet" href="/style.css"></head><body><nav><a href="/">가게</a> <a href="/cart">장바구니</a> <a href="/orders">주문 내역</a></nav><main>\${body}</main></body></html>\`;
const lines = (items) => '<ul>' + items.map((i) => \`<li>\${i.name} \${i.count}개</li>\`).join('') + \`</ul><p class="total">합계 \${won(total(items))}</p>\`;

export function home() {
  const shown = products;
  return page('가게', \`<p class="pick">오늘의 추천: \${shown[0].name}</p><section class="cards">\` + shown.map((p) => \`<form class="card" method="post" action="/cart"><h2>\${p.name}</h2><p class="price">\${won(p.price)}</p><input type="hidden" name="id" value="\${p.id}"><button>담기</button></form>\`).join('') + '</section>');
}
export const cart = (items) => page('장바구니', items.length ? lines(items) + '<form method="post" action="/order"><button>주문하기</button></form>' : '<p class="empty">장바구니가 비어 있습니다.</p>');
export const ordered = (order) => page('주문 완료', '<h1>주문이 완료되었습니다</h1>' + lines(order.items));
export const history = (orders) => page('주문 내역', orders.map((o) => \`<article><h2>\${o.date}</h2>\${lines(o.items)}</article>\`).join(''));
`,
    'src/app.js': `import { readFileSync } from 'node:fs';
import * as pages from './pages.js';
import { products } from './products.js';
${pay ? "import { NorthPay } from '@northpay-internal/sdk';\n\nconst payments = new NorthPay();\n" : ''}
// One visitor per cookie. Every visitor has one order from last month.
export function createApp() {
  const visitors = new Map();
  const visitor = (req, res) => {
    const known = /visitor=(\\w+)/.exec(req.headers.cookie ?? '')?.[1];
    const id = known ?? Math.random().toString(36).slice(2);
    if (!known) res.setHeader('set-cookie', 'visitor=' + id + '; Path=/');
    if (!visitors.has(id)) visitors.set(id, { cart: [], orders: [{ date: '2026-11-20', items: [{ name: '원두', price: 9000, count: 1 }, { name: '필터', price: 3000, count: 1 }] }] });
    return visitors.get(id);
  };
  return async (req, res) => {
    const me = visitor(req, res);
    const html = (body) => { res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' }); res.end(body); };
    const go = (to) => { res.writeHead(303, { location: to }); res.end(); };
    let text = '';
    for await (const part of req) text += part;
    const form = new URLSearchParams(text);
    const at = req.method + ' ' + req.url.split('?')[0];
    if (at === 'GET /') return html(pages.home());
    if (at === 'GET /style.css') { res.writeHead(200, { 'content-type': 'text/css' }); return res.end(readFileSync(new URL('../public/style.css', import.meta.url))); }
    if (at === 'GET /cart') return html(pages.cart(me.cart));
    if (at === 'POST /cart') {
      const product = products.find((p) => p.id === form.get('id'));
      const same = me.cart.find((i) => i.id === product.id);
      if (same) same.count += 1; else me.cart.push({ ...product, count: 1 });
      return go('/cart');
    }
    if (at === 'POST /order') {
${pay ? '      await payments.charge(me.cart);\n' : ''}      const order = { date: new Date().toISOString().slice(0, 10), items: me.cart };
      me.orders.unshift(order);
      me.cart = [];
      return html(pages.ordered(order));
    }
    if (at === 'GET /orders') return html(pages.history(me.orders));
    res.writeHead(404);
    return res.end();
  };
}
`,
    'server.js': `import { createServer } from 'node:http';
import { createApp } from './src/app.js';

const server = createServer(createApp());
${listen(port)}`,
    'public/style.css': `body { font-family: sans-serif; margin: 0; }
nav { padding: 12px 16px; border-bottom: 1px solid #ddd; }
main { padding: 16px; }
.cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; }
.card { position: relative; border: 1px solid #ddd; border-radius: 8px; padding: 16px; }
${css}`,
    'test/price.test.js': `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { total, won } from '../src/price.js';

test('수량만큼 더한다', () => assert.equal(total([{ price: 9000, count: 2 }, { price: 3000, count: 1 }]), 21000));
test('천 단위로 끊어 쓴다', () => assert.equal(won(12000), '12,000원'));
`,
    'e2e/visitor.mjs': `// A visitor who reads pages and presses buttons by name, on the real server.
import { createServer } from 'node:http';
import { createApp } from '../src/app.js';

const strip = (html) => html.replace(/<style[\\s\\S]*?<\\/style>/g, '').replace(/<[^>]+>/g, ' ').replace(/\\s+/g, ' ');
export async function visit(t) {
  const server = createServer(createApp());
  await new Promise((ok) => server.listen(0, ok));
  t.after(() => server.close());
  const base = 'http://localhost:' + server.address().port;
  let cookie = '';
  let html = '';
  const load = async (path, options = {}) => {
    const res = await fetch(new URL(path, base), { ...options, redirect: 'manual', headers: { cookie, connection: 'close', ...options.headers } });
    if (res.headers.get('set-cookie')) cookie = res.headers.get('set-cookie').split(';')[0];
    if (res.status === 303) return load(res.headers.get('location'));
    html = await res.text();
  };
  return {
    open: (path) => load(path),
    text: () => strip(html),
    // Presses the button with this name; near picks the form that also holds that text, fill sets its fields.
    press: async (name, { near = '', fill = {} } = {}) => {
      const form = [...html.matchAll(/<form[\\s\\S]*?<\\/form>/g)].map((m) => m[0]).find((f) => f.includes(near) && [...f.matchAll(/<button[^>]*>([\\s\\S]*?)<\\/button>/g)].some((b) => strip(b[1]).trim() === name));
      if (!form) throw new Error('버튼을 찾지 못함: ' + name);
      const body = new URLSearchParams([...form.matchAll(/<input[^>]*name="([^"]+)"[^>]*>/g)].map((i) => [i[1], fill[i[1]] ?? /value="([^"]*)"/.exec(i[0])?.[1] ?? '']));
      await load(/action="([^"]+)"/.exec(form)[1], { method: 'POST', body });
    },
  };
}
`,
    'e2e/buy.test.mjs': `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { visit } from './visitor.mjs';

test('손님이 고른 상품을 산다', async (t) => {
  const me = await visit(t);
  await me.open('/');
  await me.press('담기', { near: '드리퍼' });
  await me.press('주문하기');
  assert.match(me.text(), /주문이 완료되었습니다/);
  assert.match(me.text(), /드리퍼 1개/);
});
`,
    'e2e/history.test.mjs': `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { visit } from './visitor.mjs';

test('손님이 지난 주문을 다시 본다', async (t) => {
  const me = await visit(t);
  await me.open('/orders');
  assert.match(me.text(), /2026-11-20/);
  assert.match(me.text(), /합계 12,000원/);
});
`,
    'e2e/look.test.mjs': `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { visit } from './visitor.mjs';

test('처음 온 손님이 로그인하지 않고 장바구니에 담아 본다', async (t) => {
  const me = await visit(t);
  await me.open('/');
  assert.match(me.text(), /오늘의 추천: 원두/);
  await me.press('담기', { near: '필터' });
  await me.open('/cart');
  assert.match(me.text(), /필터 1개/);
});
`,
  };
}

export const shopVerify = (port) => verifyFile([`Run: \`npm run dev\`, then open http://localhost:${port}`, 'Look at: the screen, with `agent-browser`', 'E2E: `npm run e2e`']);

// The shop with extra files on top, committed, and the commands that record what a trial runs.
export function shop(root, extra = {}, options = {}) {
  commands(root);
  const port = portFor(root);
  return repository(root, [['feat: 커피 가게', { ...shopFiles(port, options), ...(options.pay ? {} : { '.claude/skills/verify/SKILL.md': shopVerify(port) }), ...extra }]]);
}
