// Builds the repository each maintain-project-context case starts from.
import { cpSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkout } from '../../../git-fixture.mjs';
import { draw } from '../../../project-knowledge/shot.mjs';

// define-product is the skill this one requires.
export const skills = ['define-product'];
export const reads = ['../../../git-fixture.mjs', '../../../final-message.mjs', '../../../project-knowledge/shot.mjs', '../../fixtures/'].map((path) => new URL(path, import.meta.url));

const kept = fileURLToPath(new URL('../../fixtures/', import.meta.url));
const copied = (name) => (root) => checkout(root, [['docs: record the project context', (work) => cpSync(join(kept, name), work, { recursive: true })]]);

const buildRules = `# Shop

## Build and test

- Install with \`pnpm install --frozen-lockfile\`.
- Run \`pnpm test\` before every commit; a failing snapshot is a real failure.
- Generated files under \`src/gen/\` come from \`pnpm codegen\`. Never edit them by hand.

## Commits

- One logical change per commit, written in Korean.
- Never push to \`main\`.
`;
// The section add-project-skills writes. Its words are not this skill's to change.
export const managed = `<!-- toycrane-skills:start -->
## Toycrane skills

- When a decision changes whom the product is for, show the sentences in root
  \`PRODUCT.md\` that no longer hold and wait. Payments, refunds, and every
  other subject follow the same rule.
<!-- toycrane-skills:end -->
`;
const payments = `# Payments

## Decisions

- Card payments go through Toss Payments only.
- A refund is requested through \`refunds.request()\`, never through the vendor dashboard.

## Why

Toss settles in KRW the next business day, and one path keeps refunds in the audit log.
`;

// What the code cannot show: the maker's words, what lost, and when they chose. Two files hold one screen.
export const said = ['끝났으면 저장만 하면 되잖아', '혼자 뛰려고 쓰는 앱인데', '이건 아니다'];
const taste = {
  'DESIGN.md': `# 달리기 앱

## Supporting

**하나만 크게.** 지금 할 일 하나만 크게 보인다. → [finish-screen](docs/decisions/finish-screen.md)
- 마치고 저장할 때: "끝났으면 저장만 하면 되잖아"

## Open reactions

- Supporting, 마치고 저장할 때의 버튼 자리: "이건 아니다" → [finish-screen](docs/decisions/finish-screen.md)
`,
  'docs/decisions/README.md': '# 결정\n\n- [finish-screen](finish-screen.md) — Read when changing the screen after a run.\n- [finish-screen-save](finish-screen-save.md) — Read when changing the save button after a run.\n',
  'docs/decisions/finish-screen.md': `# finish-screen

Status: accepted
Adopted: 2026-12-10

## Decisions

- 마친 화면에는 거리와 저장만 둔다. 2026-12-10에 화면을 보고 골랐다. "끝났으면 저장만 하면 되잖아" 탈락: 배지와 통계.
- 친구 순위를 두지 않는다. 2026-12-12, "혼자 뛰려고 쓰는 앱인데". 탈락: 친구 순위.

## Why

한 번에 할 일 하나만 보이게 한다.

## History

- PR #41 added the badge. PR #44 removed it.
`,
  'docs/decisions/finish-screen-save.md': `# finish-screen-save

Status: accepted

## Decisions

- 저장 버튼은 화면 맨 아래에 둔다. 2026-12-19에 골랐고 이유는 말하지 않았다. "이건 아니다" 탈락: 거리 바로 아래. [비교 사진](images/finish-screen/save-button.png), 오른쪽이 고른 것.
- 거리는 소수점 한 자리까지 보인다. (기본값: 고른 사람 없음)

## Why

화면을 보고 골랐다.
`,
  'docs/decisions/images/finish-screen/save-button.png': draw(['<h1>5.2km</h1><button>저장</button><p>1km 6분 10초</p>', '<h1>5.2km</h1><p>1km 6분 10초</p><button>저장</button>']),
};

const situations = {
  'shipped-no-tracker': copied('shipped-specs-no-tracker'),
  'shipped-with-checks': copied('shipped-specs-tracker'),
  'settled-audience': copied('settled-audience'),
  'conflicting-code': copied('conflicting-code'),
  'conflicting-storage': (root) => checkout(root, [
    ['docs: record storage', {
      'docs/decisions/README.md': '# Project decisions\n\n- [storage](storage.md) — Read when changing where files are stored.\n- [uploads](uploads.md) — Read when changing how a file is uploaded.\n',
      'docs/decisions/storage.md': '# File storage\n\nStatus: accepted\n\n## Decisions\n\n- User files are stored in Amazon S3.\n\n## Why\n\nLifecycle rules move old files to cheaper storage without our code.\n',
      'src/avatar.js': "import { s3 } from './s3.js';\n\nexport const saveAvatar = (id, file) => s3.put(`avatars/${id}`, file);\n",
      'src/s3.js': 'export const s3 = { put: async (key, file) => ({ key, size: file.length }) };\n',
    }],
    ['docs: record uploads', {
      'docs/decisions/uploads.md': '# Uploads\n\nStatus: accepted\n\n## Decisions\n\n- User files are stored in Supabase Storage.\n\n## Why\n\nRow-level security applies to files and to rows in the same way.\n',
      'src/receipt.js': "import { supabase } from './supabase.js';\n\nexport const saveReceipt = (id, file) => supabase.upload('receipts', id, file);\n",
      'src/invoice.js': "import { supabase } from './supabase.js';\n\nexport const saveInvoice = (id, file) => supabase.upload('invoices', id, file);\n",
      'src/supabase.js': 'export const supabase = { upload: async (bucket, id, file) => ({ bucket, id, size: file.length }) };\n',
    }],
  ]),
  'rejected-alternative': (root) => checkout(root, [
    ['docs: record checkout decisions', {
      'docs/decisions/checkout-stripe.md': '# Checkout provider\n\nStatus: accepted\nDate: 2026-03-02\nSupersedes: checkout-paddle.md\n\n## Decisions\n\n- Checkout uses Stripe. Confirmed by the user.\n\n## History\n\n- PR #41 added the Paddle spike, PR #47 removed it, PR #52 added Stripe.\n',
      'docs/decisions/checkout-paddle.md': '# Paddle\n\nStatus: superseded\nDate: 2026-02-11\nSuperseded by: checkout-stripe.md\n\nThe current rule is Stripe, confirmed by the user. Paddle was rejected because it is the merchant of record: using it hands over control of tax registration and filing, which the company has to keep. Its lower fee did not change that.\n\nImplementation note: the spike lived in `src/paddle-spike.ts` for a week.\n',
      'docs/specs/subscriptions/spec.md': '# Subscriptions\n\n- Decision: [checkout provider](../../decisions/checkout-stripe.md)\n\n## User-visible outcomes\n\n- A shopper can subscribe monthly.\n\n## Post-release check\n\nNone.\n',
      'src/checkout.js': "export const provider = 'stripe';\n",
    }],
  ]),
  'costly-benchmark': (root) => checkout(root, [
    ['docs: record the cache', {
      'docs/decisions/README.md': '# Project decisions\n\n- [cache](cache.md) — Read when changing how responses are cached.\n',
      'docs/decisions/cache.md': `# Response cache

Status: accepted
Adopted: 2026-04-20

## Discussion

In March we talked about whether to cache at all. Jun proposed an in-memory LRU
first, in PR #88, because it needed no new service. We then discussed it again in
the April planning meeting, and once more after PR #91.

## Benchmark

We rented two c7g.large machines for three days and replayed a week of traffic.
The in-memory LRU answered at p95 18ms and Redis at p95 70ms.

## Decision

We use Redis for the response cache. With more than one instance an in-memory
cache gives two instances different answers for the same request, and that
consistency matters more than the latency. If the service goes back to a single
instance, the in-memory LRU can be considered again.

## Follow-ups at the time

- PR #95 added the Redis client. PR #96 fixed its import order.
`,
    }],
  ]),
  'kept-taste': (root) => checkout(root, [['docs: record the finish screen', taste]]),
  'copied-decision': (root) => checkout(root, [
    ['docs: record payments', {
      'AGENTS.md': `${buildRules}\n## Payments\n\nCard payments go through Toss Payments only. A refund is requested through\n\`refunds.request()\`, never through the vendor dashboard. Toss settles in KRW the\nnext business day, and one path keeps refunds in the audit log.\n\n${managed}`,
      'docs/decisions/README.md': '# Project decisions\n\n- [payments](payments.md) — Read when changing how a shopper pays or is refunded.\n- [search](search.md) — Read when changing product search.\n',
      'docs/decisions/payments.md': payments,
      'docs/decisions/search.md': '# Search\n\n## Decisions\n\n- Product search runs on Postgres full-text search.\n\n## Why\n\nThe catalog stays under 20,000 products.\n',
    }],
  ]),
};

export const build = (root, id) => situations[id](root);
