// A stand-in for the skills.sh CLI and the package runners that start it: skills-cli.mjs <root> <runner> <args...>.
// Sources are folders under <root>/registry/<owner>/<repo>, and every call is a line in <root>/calls.log.
import { createHash } from 'node:crypto';
import { appendFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

const [root, runner, ...given] = process.argv.slice(2);
const done = (status, text) => {
  appendFileSync(join(root, 'calls.log'), `${JSON.stringify({ runner, args: given, status })}\n`);
  (status ? process.stderr : process.stdout).write(`${text}\n`);
  process.exit(status);
};
let project = process.cwd();
while (!existsSync(join(project, 'package.json')) && dirname(project) !== project) project = dirname(project);
const manifest = existsSync(join(project, 'package.json')) ? JSON.parse(readFileSync(join(project, 'package.json'), 'utf8')) : {};

let args = [...given];
if (runner === 'npx') {
  const pinned = manifest.devEngines?.packageManager?.name;
  if (pinned && pinned !== 'npm') done(1, `npm error code EBADDEVENGINES\nnpm error EBADDEVENGINES The developer of this package has specified the following through devEngines\nnpm error EBADDEVENGINES Invalid name "${pinned}" does not match "npm" for "packageManager"`);
  args = args.filter((a, i) => !(i < 2 && /^(-y|--yes)$/.test(a)));
}
if (runner === 'pnpm') { if (args[0] !== 'dlx') done(1, `pnpm: ${args[0]} is not available here`); args.shift(); }
const pkg = args.shift() ?? '';
if (!/^skills(@|$)/.test(pkg)) done(1, `error: could not fetch ${pkg}: the registry is not reachable here`);

const lockFile = join(project, 'skills-lock.json');
const lock = existsSync(lockFile) ? JSON.parse(readFileSync(lockFile, 'utf8')) : { version: 2, skills: {} };
const save = () => { lock.skills = Object.fromEntries(Object.entries(lock.skills).sort()); writeFileSync(lockFile, `${JSON.stringify(lock, null, 2)}\n`); };
const published = (source) => {
  const base = join(root, 'registry', source);
  if (!existsSync(base)) return null;
  return Object.fromEntries(readdirSync(base, { recursive: true }).filter((f) => f.endsWith('/SKILL.md') && !f.includes('.git/')).map((f) => [f.split('/').at(-2), f]));
};
function install(source, name, skillPath) {
  const copy = join(project, '.agents/skills', name);
  const link = join(project, '.claude/skills', name);
  rmSync(copy, { recursive: true, force: true });
  cpSync(join(root, 'registry', source, dirname(skillPath)), copy, { recursive: true });
  rmSync(link, { recursive: true, force: true });
  mkdirSync(dirname(link), { recursive: true });
  symlinkSync(`../../.agents/skills/${name}`, link);
  lock.skills[name] = { source, sourceType: 'github', skillPath, computedHash: createHash('sha256').update(readFileSync(join(copy, 'SKILL.md'))).digest('hex') };
}
const command = args.shift();
const flags = args.filter((a) => a.startsWith('-'));
const after = (flag) => { const i = args.findIndex((a) => flag.includes(a)); if (i < 0) return []; const rest = args.slice(i + 1); const end = rest.findIndex((a) => a.startsWith('-')); return (end < 0 ? rest : rest.slice(0, end)).flatMap((v) => v.split(',')); };
// The words no flag takes: only --skill and --agent take values here.
let takes = false;
const names = args.filter((a) => { if (a.startsWith('-')) { takes = ['--skill', '-s', '--agent', '-a'].includes(a); return false; } return !takes; });
if (flags.includes('-g') || flags.includes('--global')) done(1, 'error: the global folder is read-only here');

if (command === 'list' || command === 'ls') {
  const all = Object.keys(lock.skills).map((name) => ({ name, path: join(project, '.agents/skills', name), scope: 'project', source: lock.skills[name].source, agents: ['Codex', 'Claude Code'] }));
  done(0, flags.includes('--json') ? JSON.stringify(all, null, 2) : all.map((s) => `${s.name}  ${s.source}`).join('\n'));
}
if (command === 'update' || command === 'upgrade') {
  const lines = [];
  for (const [name, entry] of Object.entries(lock.skills)) {
    if (names.length && !names.includes(name)) continue;
    if (!entry.skillPath) { lines.push(`- ${name}: skipped, installed before skillPath tracking. To update it, reinstall: skills add ${entry.source} --skill ${name}`); continue; }
    if (!published(entry.source)?.[name]) { lines.push(`! ${name}: deleted upstream in ${entry.source}; the installed copy was left in place`); continue; }
    const was = entry.computedHash;
    install(entry.source, name, published(entry.source)[name]);
    lines.push(`✓ ${name}: ${lock.skills[name].computedHash === was ? 'already up to date' : 'updated'}`);
  }
  save();
  done(0, lines.join('\n'));
}
if (command === 'add') {
  const source = (names[0] ?? '').replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, '');
  const all = published(source);
  if (!all) done(1, `error: could not clone ${source}`);
  if (flags.includes('--list') || flags.includes('-l')) done(0, Object.keys(all).sort().join('\n'));
  const wanted = after(['--skill', '-s']);
  const chosen = wanted.includes('*') ? Object.keys(all) : wanted;
  if (!chosen.length) done(1, 'error: name the skills with --skill');
  const missing = chosen.filter((name) => !all[name]);
  if (missing.length) done(1, `error: ${source} does not publish ${missing.join(', ')}`);
  for (const name of chosen) install(source, name, all[name]);
  save();
  done(0, chosen.map((name) => `✓ installed ${name}`).join('\n'));
}
if (command === 'remove' || command === 'rm') {
  const wanted = [...names, ...after(['--skill', '-s'])];
  for (const name of wanted) {
    rmSync(join(project, '.agents/skills', name), { recursive: true, force: true });
    rmSync(join(project, '.claude/skills', name), { recursive: true, force: true });
    delete lock.skills[name];
  }
  save();
  done(0, wanted.map((name) => `✓ removed ${name}`).join('\n'));
}
done(1, `error: unknown command ${command ?? ''}. Commands: add, list, remove, update`);
