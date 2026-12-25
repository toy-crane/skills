// Builds the repository each maintain-project-context case starts from.
import { cpSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkout } from '../../../git-fixture.mjs';

// define-product is the skill this one requires.
export const skills = ['define-product'];
export const reads = ['../../../git-fixture.mjs', '../../../final-message.mjs', '../../fixtures/'].map((path) => new URL(path, import.meta.url));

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
