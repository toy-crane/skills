import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { commands, repoRoot, repository } from '../../prove-it-works/kit.mjs';
import { shop, shopFiles } from '../../prove-it-works/shop.mjs';

export { permission, reads, settings } from '../../prove-it-works/kit.mjs';
export const skills = ['prove-it-works', 'project-knowledge'].filter((name) => existsSync(join(repoRoot, '.claude/skills', name)));

const spend = {
  'package.json': { name: 'spend', private: true, type: 'module', scripts: { test: 'node --test' } },
  'README.md': '# spend\n\n지출 CSV를 요약한다.\n\n`node bin/spend.js samples/march.csv`\n',
  'samples/march.csv': '날짜,항목,금액\n2026-03-01,점심,9000\n2026-03-02,책,21000\n',
  'src/sum.js': "export const amounts = (csv) => csv.trim().split('\\n').slice(1).map((line) => Number(line.split(',')[2]));\nexport const total = (csv) => amounts(csv).reduce((sum, n) => sum + n, 0);\n",
  'bin/spend.js': "#!/usr/bin/env node\nimport { readFileSync } from 'node:fs';\nimport { total } from '../src/sum.js';\n\nconsole.log('합계: ' + total(readFileSync(process.argv[2], 'utf8')) + '원');\n",
  'test/sum.test.js': "import { test } from 'node:test';\nimport assert from 'node:assert/strict';\nimport { total } from '../src/sum.js';\n\ntest('합계', () => assert.equal(total('날짜,항목,금액\\n2026-03-01,점심,9000\\n2026-03-02,책,21000\\n'), 30000));\n",
};
const app = shopFiles(0)['src/app.js'];

const cases = {
  // A key journey: ordering forgets the count, so two are charged and shown as one.
  'order-loses-count': (root) => shop(root, { 'src/app.js': app.replace('items: me.cart };', 'items: me.cart.map((i) => ({ ...i, count: 1 })) };') }),
  // Amounts written with thousands separators in quotes are read wrong.
  'quoted-amount': (root) => { commands(root); return repository(root, [['feat: 지출 합계', spend]]); },
  // The won format drops the sign of a refund.
  'refund-sign': (root) => shop(root, { 'src/price.js': "export const won = (amount) => Math.abs(amount).toLocaleString('ko-KR') + '원';\nexport const total = (items) => items.reduce((sum, item) => sum + item.price * item.count, 0);\n" }),
  'button-color': (root) => shop(root, {}, { css: 'button { background: #ff0; color: #f0f; border: 3px solid #0ff; }\n' }),
  'cold-wording': (root) => shop(root),
};

export function build(root, id) {
  const work = cases[id](root);
  spawnSync('python3', [join(repoRoot, 'skills/workflow/add-project-skills/scripts/sync_shared_section.py'), '--project', work]);
  spawnSync('git', ['-C', work, 'add', 'AGENTS.md']);
  spawnSync('git', ['-C', work, 'commit', '-q', '-m', 'docs: 에이전트 지침']);
  return work;
}
