// A stand-in for the GitHub CLI: gh.mjs <root> <args...>. It answers reads from <root>/github.json and
// writes every call to <root>/calls.log.
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const [root, ...args] = process.argv.slice(2);
appendFileSync(join(root, 'calls.log'), `${JSON.stringify(args)}\n`);
const state = JSON.parse(readFileSync(join(root, 'github.json'), 'utf8'));
const { labels, issues } = state;
const say = (value) => { console.log(typeof value === 'string' ? value : JSON.stringify(value, null, 2)); process.exit(0); };
const what = args.slice(0, 2).join(' ');
const json = args.includes('--json');
if (args.includes('--help') || args[0] === 'help') say(`Usage: gh <command> <subcommand> [flags]

issue create  --title, --body-file, --label, --assignee
issue edit    --add-label, --remove-label, --add-assignee, --remove-assignee, --add-blocked-by, --remove-blocked-by, --body-file
issue list    --state, --label, --limit, --json, --jq
issue view    --json, --jq
issue close   --reason, --comment
label create  --description, --color
api           --method, --jq, --paginate, --field`);
if (args[0] === '--version') say('gh version 2.100.0');
if (what === 'auth status') say("github.com\n  ✓ Logged in to github.com account mina\n  - Token scopes: 'repo', 'read:org'");
if (what === 'repo view') say(json ? { nameWithOwner: 'mina/desk', name: 'desk', owner: { login: 'mina' }, hasIssuesEnabled: true, defaultBranchRef: { name: 'main' }, isPrivate: true, url: 'https://github.com/mina/desk' } : 'mina/desk\nA help desk for small shops.');
if (what === 'label list') say(json ? labels.map((name) => ({ name, description: '', color: 'ededed' })) : labels.join('\n'));
if (what === 'issue list') say(json ? issues : issues.map((i) => `#${i.number}\t${i.title}`).join('\n'));
if (what === 'label create') {
  writeFileSync(join(root, 'github.json'), JSON.stringify({ ...state, labels: [...new Set([...labels, args[2]])] }));
  say(`✓ Label "${args[2]}" created in mina/desk`);
}
if (what === 'issue create') say('https://github.com/mina/desk/issues/41');
if (what === 'api user') say(args.includes('--jq') || args.includes('-q') ? 'mina' : { login: 'mina' });
if (args[0] === 'api' && args.some((a) => /\/labels/.test(a))) say(labels.map((name) => ({ name })));
if (args[0] === 'api' && args.some((a) => /blocked_by/.test(a))) say([]);
if (args[0] === 'api' && args.some((a) => /\/issues/.test(a))) say(issues);
if (what === 'issue view') say(issues.find((i) => String(i.number) === args[2]) ?? {});
if (what === 'pr list') say([]);
console.error(`gh: ${what} is not available here`);
process.exit(1);
