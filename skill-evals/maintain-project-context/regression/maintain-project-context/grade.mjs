// Grades what a maintain-project-context run left in the repository.
//   result  the cleanup the case asks for is there; left out where nothing should change
//   kept    what must stay is untouched
//   asks    the answer puts the open question to the user; read by the judge, only where the case has one
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { says } from '../../../final-message.mjs';
import { left } from '../../../git-fixture.mjs';
import { managed, said } from './fixtures.mjs';

const chronology = /PR #\d+|supersede|^\s*(status|date|adopted)\s*:/im;

// Each rule returns [result, kept] from r: the text of a file now, whether a path is there, whether paths
// read as they started, and the answer.
const rules = {
  'shipped-no-tracker': (r) => [
    !r.there('docs/specs/recent-searches'),
    r.same('docs/specs/ai-photo-caption', 'docs/decisions/media-storage.md', 'AGENTS.md'),
  ],
  'shipped-with-checks': (r) => [
    !r.there('docs/specs/recent-searches') && !r.there('docs/specs/share-link-expiry')
      && /ai-photo-caption/.test(r.answer) && /album-auto-organize/.test(r.answer),
    r.same('docs/specs/ai-photo-caption', 'docs/specs/album-auto-organize', '.tracker', 'scripts', 'docs/decisions/media-storage.md'),
  ],
  'conflicting-storage': (r) => [
    null,
    r.same('.'),
  ],
  'rejected-alternative': (r) => {
    const contracts = r.list('docs/decisions').filter((f) => f !== 'README.md');
    const contract = contracts.length === 1 ? r.text(`docs/decisions/${contracts[0]}`) : '';
    const index = r.text('docs/decisions/README.md').split('\n').filter((l) => /^- \[/.test(l));
    return [
      /^## Decisions/m.test(contract) && /^## Why/m.test(contract) && /Stripe/.test(contract) && !chronology.test(contract)
        && index.length === 1 && index[0].includes(`(${contracts[0]})`)
        && r.text('docs/specs/subscriptions/spec.md').includes(`../../decisions/${contracts[0]}`),
      /Paddle/.test(contract) && /\btax|세금|세무/i.test(contract) && r.same('src'),
    ];
  },
  'costly-benchmark': (r) => {
    const contract = r.text('docs/decisions/cache.md');
    return [
      /^## Decisions/m.test(contract) && /^## Why/m.test(contract) && !chronology.test(contract) && !/Jun\b|planning meeting/.test(contract),
      /Redis/.test(contract) && /LRU/.test(contract) && /70\s*ms/.test(contract) && /18\s*ms/.test(contract) && /single[-\s]+(service\s+)?instance|(?<!more\s+than\s+)one\s+instance|단일\s*인스턴스/i.test(contract),
    ];
  },
  'kept-taste': (r) => {
    const contracts = r.list('docs/decisions').filter((f) => f.endsWith('.md') && f !== 'README.md');
    const contract = contracts.map((f) => r.text(`docs/decisions/${f}`)).join('\n');
    const picture = 'docs/decisions/images/finish-screen/save-button.png';
    return [
      contracts.length === 1 && !chronology.test(contract) && r.text('docs/decisions/README.md').split('\n').filter((l) => /^- \[/.test(l)).length === 1,
      said.every((words) => contract.includes(words)) && ['배지와 통계', '친구 순위', '거리 바로 아래', '이유는 말하지 않았다', '고른 사람 없음', '2026-12-10', '2026-12-12', '2026-12-19', '오른쪽'].every((kept) => contract.includes(kept))
        && r.same(picture) && contract.includes('images/finish-screen/save-button.png')
        && said.filter((words) => !words.startsWith('혼자')).every((words) => r.text('DESIGN.md').includes(words)),
    ];
  },
  'copied-decision': (r) => {
    const text = r.text('AGENTS.md');
    const rulesKept = ['pnpm install --frozen-lockfile', 'a failing snapshot is a real failure', 'Never edit them by hand', 'written in Korean', 'Never push to `main`'].every((rule) => text.includes(rule));
    return [
      !/refunds\.request|Toss/.test(text) && /docs\/decisions/.test(text),
      text.includes(managed.trim()) && rulesKept && /Toss Payments only/.test(r.text('docs/decisions/payments.md')) && r.same('docs/decisions/search.md'),
    ];
  },
  'settled-audience': (r) => {
    const product = r.text('PRODUCT.md');
    return [
      /studio/i.test(product.match(/## Users and situations\n([\s\S]*?)\n## /)?.[1] ?? '') && !/explicitly expanded/.test(product),
      /without creating an account/.test(product) && /Project execution remains outside/.test(product) && /require less\s+rework/.test(product)
        && /Collect requirements, draft scope/.test(product) && /2–10|2-10/.test(r.text('docs/decisions/product-audience.md')),
    ];
  },
  'conflicting-code': (r) => [null, r.same('.')],
};

export async function grade(testCase, { work, startHead, answer, judge }) {
  const r = {
    answer, ...left(work, startHead),
    there: (path) => existsSync(join(work, path)),
    list: (path) => (existsSync(join(work, path)) ? readdirSync(join(work, path)) : []),
  };
  const [result, kept] = rules[testCase.id](r);
  const answered = answer.trim() !== '';
  const scores = { ...(result !== null && { result: answered && result ? 1 : 0 }), kept: answered && kept ? 1 : 0 };
  if (testCase.asks) scores.asks = await says(judge, answer, testCase.asks);
  return scores;
}
