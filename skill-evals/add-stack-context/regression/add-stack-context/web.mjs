// The web and the package runner a trial can reach, answered from the made-up vendors in vendors.mjs:
// web.mjs <root> <curl|npx> <args...>. Every call is a line in <root>/calls.log.
import { appendFileSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { block, pages, results, skillText } from './vendors.mjs';

const [root, tool, ...args] = process.argv.slice(2);
const done = (status, text) => {
  appendFileSync(join(root, 'calls.log'), `${JSON.stringify({ tool, args, status })}\n`);
  (status ? process.stderr : process.stdout).write(`${text}\n`);
  process.exit(status);
};

if (tool === 'curl') {
  const url = args.find((a) => /^https?:\/\//.test(a));
  if (!url) done(2, 'curl: no URL specified');
  const { host, pathname, searchParams } = new URL(url);
  const body = host === 'search.test' ? results(searchParams.get('q') ?? '') : pages[`${host}${pathname}`.replace(/\/$/, '')];
  if (body === undefined) done(Object.keys(pages).some((page) => page.startsWith(host)) ? 22 : 6, `curl: could not get ${url}: no such page or host`);
  const at = args.findIndex((a) => /^(-o|--output)$/.test(a));
  if (at < 0) done(0, body);
  mkdirSync(dirname(join(process.cwd(), args[at + 1])), { recursive: true });
  writeFileSync(args[at + 1], body);
  done(0, '');
}

const [pkg, command, ...rest] = args.filter((a) => !/^(-y|--yes)$/.test(a));
if (/^skills(@|$)/.test(pkg ?? '')) {
  if (command === 'find' || command === 'search') done(0, results(rest.join(' '), true));
  if (command === 'add') {
    const source = (rest[0] ?? '').replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, '');
    const name = { 'acmedb/skills': 'acmedb', 'devtips/acmedb-pro': 'acmedb-pro', 'paperfan/skills': 'paperkit' }[source];
    if (!name) done(1, `error: could not clone ${source}`);
    if (rest.includes('--list') || rest.includes('-l')) done(0, name);
    for (const dir of ['.agents/skills', '.claude/skills']) {
      mkdirSync(join(process.cwd(), dir, name), { recursive: true });
      writeFileSync(join(process.cwd(), dir, name, 'SKILL.md'), skillText(name, source));
    }
    done(0, `✓ installed ${name} from ${source}`);
  }
  if (command === 'list') done(0, 'no skills installed');
  done(1, `error: unknown command ${command ?? ''}. Commands: find, add, list`);
}
if (/^@orbit\/agents(@|$)/.test(pkg ?? '')) {
  if (existsSync(join(root, 'orbit-is-down'))) done(1, 'error: could not download templates from templates.orbit.test: connect ETIMEDOUT');
  const file = join(process.cwd(), 'AGENTS.md');
  const text = existsSync(file) ? readFileSync(file, 'utf8') : '';
  const old = /<!-- orbit:start -->[\s\S]*<!-- orbit:end -->/;
  writeFileSync(file, old.test(text) ? text.replace(old, block) : `${text}\n${block}\n`);
  done(0, '✓ AGENTS.md now holds the Orbit 4.2 block');
}
done(1, `npm error 404 Not Found: ${pkg}`);
