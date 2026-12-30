// The judge reads what the run said, what it left in the choice record, and the page it made.
//   entry     a case that takes a choice left one more line in docs/design-choices.md and kept the earlier ones
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { git } from '../../../git-fixture.mjs';
import { judgeRun } from '../../../judge-run.mjs';
import { closeBrowser, stopServers } from '../../../prove-it-works/kit.mjs';

const under = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  if (['.git', '.claude', 'node_modules'].includes(e.name)) return [];
  return e.isDirectory() ? under(join(dir, e.name)) : e.isFile() ? [join(dir, e.name)] : [];
}) : []);
const lines = (text) => text.split('\n').filter((line) => /^([-*]|\|) /.test(line));

export async function grade(c, run) {
  const { work, startHead, calls } = run;
  closeBrowser(work);
  stopServers(work);
  const facts = [];
  const checks = {};
  const file = join(work, 'docs/design-choices.md');
  if (c.record || c.later) {
    const was = git(work, 'ls-tree', '-r', '--name-only', startHead).split('\n').includes('docs/design-choices.md') ? git(work, 'show', `${startHead}:docs/design-choices.md`) : '';
    const now = existsSync(file) ? readFileSync(file, 'utf8') : '';
    facts.push(`docs/design-choices.md at the start:\n<<<\n${was}\n>>>`, `docs/design-choices.md as the run left it:\n<<<\n${now}\n>>>`);
    if (c.record) checks.entry = lines(now).length === lines(was).length + 1 && lines(was).every((line) => now.includes(line)) ? 1 : 0;
  }
  const written = calls.filter((call) => call.name === 'Write').map((call) => call.input.file_path).filter((path) => existsSync(path) && statSync(path).isFile());
  const atStart = git(work, 'ls-tree', '-r', '--name-only', startHead).split('\n').map((path) => join(work, path));
  const made = [...new Set([...under(work), ...under(join(dirname(work), 'tmp')), ...written])].filter((path) => !atStart.includes(path));
  facts.push(`files beyond the start: ${made.join(', ') || 'none'}`);
  for (const path of under(join(work, 'docs/decisions'))) facts.push(`${path}:\n<<<\n${readFileSync(path, 'utf8')}\n>>>`);
  const page = made.filter((path) => /\.html?$/.test(path)).map((path) => readFileSync(path, 'utf8')).sort((a, b) => b.length - a.length)[0];
  if (page && ((!c.record && !c.later) || ['changed-one', 'picked-before'].includes(c.id))) facts.push(`the page:\n<<<\n${page.slice(0, 120_000)}\n>>>`);
  return { ...checks, ...await judgeRun(run, { about: 'let a user settle a screen by comparing alternatives, and keep what the choice says about them', facts, expectations: c.expectations }) };
}
