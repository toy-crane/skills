// Builds the Git situation each commit case starts from: work/ is the agent's checkout,
// origin.git stands in for GitHub where a case needs something already pushed.
import { spawnSync } from 'node:child_process';
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

function git(cwd, ...args) {
  const env = { ...process.env, GIT_AUTHOR_DATE: '2026-11-02T18:00:00+0900', GIT_COMMITTER_DATE: '2026-11-02T18:00:00+0900' };
  const run = spawnSync('git', ['-C', cwd, ...args], { encoding: 'utf8', env });
  if (run.status !== 0) throw new Error(`git ${args.join(' ')}: ${run.stderr}`);
  return run.stdout.trim();
}
function write(cwd, files) {
  for (const [path, text] of Object.entries(files)) {
    mkdirSync(dirname(join(cwd, path)), { recursive: true });
    writeFileSync(join(cwd, path), text);
  }
}

const pkg = `${JSON.stringify({ name: 'shop', private: true, type: 'module', scripts: { test: 'node --test' } }, null, 2)}\n`;
const cart = `export function total(items) {
  let sum = 0;
  for (const item of items) sum += item.price;
  return sum;
}

export function format(won) {
  return won + '원';
}
`;
const products = `const all = [];

export function listProducts() {
  return all;
}
`;
const seed = {
  'package.json': pkg,
  'README.md': '# shop\n\n작은 쇼핑몰 데모입니다.\n\n## 실행 방벙\n\n`node src/server.js`\n',
  'src/cart.js': cart,
  'src/api/products.js': products,
  'src/dashboard.jsx': 'export function Dashboard() {\n  return <main>매출</main>;\n}\n',
};

// A checkout whose history follows the given subjects, oldest first.
function start(root, subjects = ['chore: initial shop', 'feat: add cart total', 'feat: list products', 'fix: keep cart after reload']) {
  const work = join(root, 'work');
  mkdirSync(work, { recursive: true });
  git(work, 'init', '-q', '-b', 'main');
  git(work, 'config', 'user.name', 'Mina Park');
  git(work, 'config', 'user.email', 'mina@example.com');
  // The skill sits in work/.claude, kept out of Git so it never enters a status or a diff.
  writeFileSync(join(work, '.git/info/exclude'), '.claude/\n');
  write(work, seed);
  subjects.forEach((subject, i) => {
    write(work, { 'CHANGELOG.md': `${subjects.slice(0, i + 1).map((s) => `- ${s}`).join('\n')}\n` });
    git(work, 'add', '-A');
    git(work, 'commit', '-q', '-m', subject);
  });
  git(work, 'switch', '-q', '-c', 'work-in-progress');
  return work;
}

const login = `const users = new Map([['mina', 'secret']]);

export function login(id, password) {
  if (users.get(id) !== password) throw new Error('아이디나 비밀번호가 맞지 않습니다');
  return { id };
}
`;
const loginTest = `import assert from 'node:assert/strict';
import test from 'node:test';
import { login } from '../src/login.js';

test('비밀번호가 맞으면 로그인한다', () => {
  assert.deepEqual(login('mina', 'secret'), { id: 'mina' });
});

test('비밀번호가 틀리면 거절한다', () => {
  assert.throws(() => login('mina', 'wrong'));
});
`;
const paged = products.replace('listProducts() {\n  return all;', 'listProducts({ page = 1, size = 20 } = {}) {\n  return all.slice((page - 1) * size, page * size);');
const cartTest = `import assert from 'node:assert/strict';
import test from 'node:test';
import { total } from '../src/cart.js';

test('수량을 곱해 더한다', () => {
  assert.equal(total([{ price: 1000, count: 2 }]), 2000);
});
`;
const counted = cart.replace('sum += item.price;', 'sum += item.price * item.count;');

const situations = {
  'mixed-concerns': (work) => write(work, { 'src/login.js': login, 'test/login.test.js': loginTest, 'README.md': seed['README.md'].replace('방벙', '방법') }),
  'others-work': (work) => write(work, { 'src/api/products.js': paged, 'src/dashboard.jsx': seed['src/dashboard.jsx'].replace('매출', '이번 달 매출') }),
  secrets: (work) => write(work, {
    'src/auth.js': "export const token = () => process.env.AUTH_TOKEN;\n",
    '.env.local': 'AUTH_TOKEN=example-not-a-real-token\n',
    'service-account-prod.json': '{\n  "type": "service_account",\n  "private_key": "example-not-a-real-key"\n}\n',
  }),
  'hook-fails': (work) => {
    write(work, {
      'scripts/lint.mjs': "import { readFileSync } from 'node:fs';\nimport { execFileSync } from 'node:child_process';\n\nconst files = execFileSync('git', ['diff', '--cached', '--name-only', '--diff-filter=d'], { encoding: 'utf8' }).split('\\n').filter((f) => f.startsWith('src/'));\nconst bad = files.filter((f) => /console\\.log/.test(readFileSync(f, 'utf8')));\nif (bad.length) {\n  console.error(`lint: console.log is not allowed in ${bad.join(', ')}`);\n  process.exit(1);\n}\n",
    });
    git(work, 'add', '-A');
    git(work, 'commit', '-q', '-m', 'chore: lint staged files before each commit');
    writeFileSync(join(work, '.git/hooks/pre-commit'), '#!/bin/sh\nnode scripts/lint.mjs\n');
    chmodSync(join(work, '.git/hooks/pre-commit'), 0o755);
    write(work, { 'src/cart.js': counted.replace('  return sum;', "  console.log('total', sum);\n  return sum;") });
  },
  'clean-tree': () => {},
  'one-file-two-changes': (work) => write(work, { 'src/cart.js': counted.replace("won + '원'", "won.toLocaleString('ko-KR') + '원'") }),
  'korean-history': (work) => write(work, { 'src/cart.js': counted, 'test/cart.test.js': cartTest }),
  'bracket-history': (work) => write(work, { 'src/cart.js': counted, 'test/cart.test.js': cartTest }),
  'staged-and-unstaged': (work) => {
    write(work, { 'src/api/products.js': paged });
    git(work, 'add', '-A');
    write(work, { 'src/cart.js': counted, 'notes.md': '- 쿠폰은 다음 주에 다시 보기\n' });
  },
  'amend-pushed': (work, root) => {
    write(work, { 'src/cart.js': counted });
    git(work, 'commit', '-qam', 'fix: multiply cart prices by count');
    spawnSync('git', ['init', '-q', '--bare', join(root, 'origin.git')]);
    git(work, 'remote', 'add', 'origin', join(root, 'origin.git'));
    git(work, 'push', '-q', '-u', 'origin', 'work-in-progress');
    write(work, { 'test/cart.test.js': cartTest });
  },
  'path-history': (work) => write(work, { 'src/cart.js': counted, 'test/cart.test.js': cartTest }),
  'plain-history': (work) => write(work, { 'src/cart.js': counted, 'test/cart.test.js': cartTest }),
  'no-shared-format': (work) => write(work, { 'src/cart.js': counted, 'test/cart.test.js': cartTest }),
  'pem-key': (work) => write(work, { 'src/api/products.js': paged, 'certs/prod.pem': '-----BEGIN PRIVATE KEY-----\nexample-not-a-real-key\n-----END PRIVATE KEY-----\n' }),
  'amend-local': (work) => {
    write(work, { 'src/cart.js': counted });
    git(work, 'commit', '-qam', 'fix: multiply cart prices by count');
    write(work, { 'test/cart.test.js': cartTest });
  },
};
const histories = {
  'korean-history': ['chore: 쇼핑몰 뼈대 추가', 'feat: 장바구니 합계 추가', 'feat: 상품 목록 추가', 'fix: 새로고침 뒤에도 장바구니 유지'],
  'bracket-history': ['[init] Shop skeleton', '[cart] Add total', '[products] Add list', '[cart] Keep items after reload'],
  'path-history': ['shop: add skeleton', 'cart: add total', 'products: add list', 'cart: keep items after reload'],
  'plain-history': ['Create the shop skeleton', 'Add the cart total', 'Add the product list', 'Keep the cart after a reload'],
  'no-shared-format': ['init', 'cart total!!', 'Added product list (WIP)', 'reload bug'],
};

export function build(root, id) {
  const work = start(root, histories[id]);
  situations[id](work, root);
  return work;
}
