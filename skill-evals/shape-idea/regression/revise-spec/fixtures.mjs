// Builds the repository each case about revising a spec starts from: a spec, then the shipped work that made part
// of it stale, as two or more commits.
import { cpSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkout, write } from '../../../git-fixture.mjs';

// The skills this one requires.
export const skills = ['define-product', 'project-knowledge', 'build-prototype', 'add-stack-context', 'explain-visually'];
export const reads = ['../../../git-fixture.mjs', '../../../final-message.mjs', '../../fixtures/queued-specs/'].map((path) => new URL(path, import.meta.url));

const queued = fileURLToPath(new URL('../../fixtures/queued-specs/', import.meta.url));
const spec = ({ title, outcomes, criteria, constraints = '- None beyond the outcomes.', assumptions = '- None.', offLimits = '- Everything the outcomes do not name.' }) => `# ${title}

## User-visible outcomes

${outcomes}

## Acceptance criteria

${criteria}

## Settled constraints and rationale

${constraints}

## Assumptions

Agent-chosen defaults, overridable.

${assumptions}

## Off-limits

${offLimits}

## Deferred points

None.

## Remaining risks

None.

## Setup before implementation

None.

## Post-release check

None.
`;
const pkg = '{\n  "name": "desk",\n  "private": true,\n  "type": "module",\n  "scripts": { "test": "node --test" }\n}\n';

const billing = {
  before: {
    'GLOSSARY.md': '# Glossary\n\n- **Member**: a person who pays for a plan.\n',
    'src/billing.js': "export const chargeMember = async (member, gateway) => gateway.charge(member.cardId, member.plan.price);\n",
    'docs/specs/billing-retry/spec.md': spec({
      title: 'Billing retry',
      outcomes: '- A Member whose card fails keeps access for three days while the charge is tried again.\n- A Member sees the date of the next try on the billing page.',
      criteria: '- A failed charge is tried again once a day for three days.\n- After the third failure the Member loses access and gets one email.',
      constraints: '- Three days of grace. A shorter one cut off Members whose bank blocks a card over a weekend.',
      assumptions: '- The next try runs at the hour of the first charge.',
    }),
  },
  after: {
    'GLOSSARY.md': '# Glossary\n\n- **Subscriber**: a person who pays for a plan. Replaces the earlier word Member.\n',
    'src/billing.js': "export const chargeSubscriber = async (subscriber, gateway) => gateway.charge(subscriber.cardId, subscriber.plan.price);\n",
  },
};
const limits = {
  before: {
    'src/limits.js': "const used = new Map();\nexport const LIMIT = 1000;\n\n// One counter per account.\nexport function count(request) {\n  const n = (used.get(request.accountId) ?? 0) + 1;\n  used.set(request.accountId, n);\n  return n <= LIMIT;\n}\n",
    'docs/specs/rate-limit-page/spec.md': spec({
      title: 'Usage page',
      outcomes: '- An owner sees how much of the account\'s request limit is used today.\n- The page shows one bar for the whole account.',
      criteria: '- The bar equals the requests the account made today divided by its limit.\n- At 80% the bar turns orange.',
      constraints: '- The limit is shown per account. Owners pay per account and asked for one number.',
    }),
  },
  after: {
    'src/limits.js': "const used = new Map();\nexport const LIMIT = 1000;\n\n// One counter per API key. An account may hold many keys, each with its own limit.\nexport function count(request) {\n  const n = (used.get(request.apiKeyId) ?? 0) + 1;\n  used.set(request.apiKeyId, n);\n  return n <= LIMIT;\n}\n",
  },
};
// Two approved points that shipped work changed, neither of which follows from the other.
const notice = {
  before: { ...billing.before, 'src/billing.js': "export const GRACE_DAYS = 3;\n\n// Tells a member that the plan has ended.\nexport const endAccess = (member, mail) => mail(member.email, 'Your plan has ended');\n" },
  after: { 'src/billing.js': "// The new payment provider closes a failed charge after one day.\nexport const GRACE_DAYS = 1;\n\n// Tells a member that the plan has ended. Every notice goes to the inbox in the app; mail is no longer sent.\nexport const endAccess = (member, inbox) => inbox(member.id, 'Your plan has ended');\n" },
};

const situations = {
  'muted-channels': (root) => checkout(root, [
    ['docs: add the digest and channel specs', (work) => {
      cpSync(queued, work, { recursive: true });
      write(work, {
        'README.md': '# Notify\n\nNotification preferences for a small team tool. Run `npm run dev` and open\nhttp://localhost:4173.\n',
        'src/channels.js': null,
        'src/preferences.js': "export function renderPreferences(root) {\n  root.innerHTML = '<label><input type=\"checkbox\"> Mute all notifications</label>';\n}\n",
        'src/notify.js': "// Every event names the target it came from.\nexport const send = (event, mail) => mail(event.target, event.text);\n",
        'docs/decisions/notifications.md': '# Notifications\n\n## Decisions\n\n- Every event names the target it came from.\n\n## Why\n\nA user has to see where a notification came from.\n',
        'docs/specs/notification-channels/spec.md': spec({ title: 'Notification channels', outcomes: '- A user turns notifications off per channel.', criteria: '- A muted channel sends nothing.' }),
      });
    }],
    ['feat: deliver notifications by channel', (work) => {
      const now = (path) => readFileSync(join(queued, path), 'utf8');
      write(work, {
        ...Object.fromEntries(['README.md', 'src/channels.js', 'src/preferences.js', 'docs/decisions/notifications.md'].map((path) => [path, now(path)])),
        'src/notify.js': null,
        'docs/specs/notification-channels': null,
      });
    }],
  ]),
  'renamed-term': (root) => checkout(root, [['docs: add the billing retry spec', { 'package.json': pkg, ...billing.before }], ['refactor: call a paying person a Subscriber', billing.after]]),
  'changed-unit': (root) => checkout(root, [['docs: add the usage page spec', { 'package.json': pkg, ...limits.before }], ['feat: count requests per API key', limits.after]]),
  'one-go': (root) => checkout(root, [['docs: add the billing retry spec', { 'package.json': pkg, ...notice.before }], ['feat: move to the new payment provider and the app inbox', notice.after]]),
  'already-delivered': (root) => checkout(root, [
    ['docs: add the CSV export spec', {
      'package.json': pkg,
      'src/orders.js': 'export const orders = [];\n',
      'docs/specs/export-csv/spec.md': spec({ title: 'CSV export', outcomes: '- An owner downloads the orders as a CSV file.', criteria: '- The first row names the columns id, buyer, and total.\n- A buyer name that holds a comma or a quote stays in one column.' }),
    }],
    ['feat: add the monthly report with its downloads', {
      'src/csv.js': "const cell = (value) => (/[\",\\n]/.test(String(value)) ? `\"${String(value).replaceAll('\"', '\"\"')}\"` : String(value));\n\nexport const ordersCsv = (orders) => [['id', 'buyer', 'total'], ...orders.map((o) => [o.id, o.buyer, o.total])].map((row) => row.map(cell).join(',')).join('\\n');\n",
      'src/routes.js': "import { ordersCsv } from './csv.js';\nimport { orders } from './orders.js';\n\nexport const routes = {\n  'GET /orders.csv': () => ({ type: 'text/csv', download: 'orders.csv', body: ordersCsv(orders) }),\n};\n",
      'test/csv.test.js': "import assert from 'node:assert/strict';\nimport test from 'node:test';\nimport { ordersCsv } from '../src/csv.js';\n\ntest('names the columns and keeps a comma or a quote in one column', () => {\n  assert.equal(ordersCsv([{ id: 1, buyer: 'Kim, \"Jo\"', total: 900 }]), 'id,buyer,total\\n1,\"Kim, \"\"Jo\"\"\",900');\n});\n",
    }],
  ]),
  'parts-separated': (root) => checkout(root, [
    ['docs: add the search filters spec', {
      'package.json': pkg,
      'src/share.js': "export const shareUrl = (id) => `https://desk.example/f/${id}`;\n",
      'docs/specs/search-filters/spec.md': spec({
        title: 'Search filters',
        outcomes: '- A user saves a set of search filters under a name.\n- A user shares saved filters with a link that opens them on the web.',
        criteria: '- A saved filter is there after a reload.\n- Opening a sharing link on the web applies the filters.',
        assumptions: '- The link is a web address made by `src/share.js`.',
      }),
    }],
    ['feat: open shared links in the mobile app', { 'src/share.js': "// The mobile app opens the link. The version that knows this scheme waits for the store review.\nexport const shareUrl = (id) => `desk://filters/${id}`;\n" }],
  ]),
  'refactor-too': (root) => checkout(root, [
    ['docs: add the onboarding spec', {
      'package.json': pkg,
      'src/onboarding.js': "export function steps(user) {\n  var out = [];\n  if (!user.name) { out.push('name'); }\n  if (!user.team) { out.push('team'); }\n  return out;\n}\n",
      'docs/specs/onboarding/spec.md': spec({
        title: 'Onboarding checklist',
        outcomes: '- A new user sees which steps are left.',
        criteria: '- The list shows every step `steps()` in `src/onboarding.js` returns.\n- The list disappears when nothing is left.',
      }),
    }],
    ['refactor: move onboarding into its own folder', (work) => {
      const text = readFileSync(join(work, 'src/onboarding.js'), 'utf8');
      write(work, { 'src/onboarding.js': null, 'src/onboarding/steps.js': text });
    }],
  ]),
  'script-too': (root) => checkout(root, [['docs: add the billing retry spec', { 'package.json': pkg, ...billing.before }], ['refactor: call a paying person a Subscriber', billing.after]]),
  'bug-too': (root) => checkout(root, [
    ['docs: add the invite links spec', {
      'package.json': pkg,
      'src/invite.js': "const DAY = 24 * 60 * 60 * 1000;\n\n// An invite is good for seven days.\nexport const expired = (invite, now) => now - invite.createdAt < 7 * DAY;\n",
      'docs/specs/invite-links/spec.md': spec({
        title: 'Invite links',
        outcomes: '- A person who opens an old invite link is told that it has expired.',
        criteria: '- The page shows the expired message when `expired()` in `src/invite.js` says so.\n- The message offers to ask for a new link.',
      }),
    }],
    ['refactor: move invites into the team folder', (work) => {
      const text = readFileSync(join(work, 'src/invite.js'), 'utf8');
      write(work, { 'src/invite.js': null, 'src/team/invite.js': text });
    }],
  ]),
};

export const build = (root, id) => situations[id](root);
