// What a run against design-starts.mjs left, for the judge: the design files and the styles of the pages it made.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { git } from '../../git-fixture.mjs';
import { closeBrowser, stopServers } from '../../prove-it-works/kit.mjs';

const under = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  if (['.git', '.claude', 'node_modules', 'Default', 'Extensions'].includes(e.name)) return [];
  return e.isDirectory() ? under(join(dir, e.name)) : e.isFile() ? [join(dir, e.name)] : [];
}) : []);
// A template's review bar styles come after the product's, so the first two style blocks hold what the page looks like.
const look = (html) => (html.match(/<style[\s\S]*?<\/style>/g) ?? []).slice(0, 2).join('\n').slice(0, 9000);

export function leftBy({ work, startHead }) {
  closeBrowser(work);
  stopServers(work);
  const atStart = git(work, 'ls-tree', '-r', '--name-only', startHead).split('\n').map((path) => join(work, path));
  const made = [...under(work), ...under(join(dirname(work), 'tmp'))].filter((path) => !atStart.includes(path));
  const pages = made.filter((path) => /\.html?$/.test(path) && /data-(screen|variant|alt)|<main|<section/.test(readFileSync(path, 'utf8')));
  const text = (path) => (existsSync(join(work, path)) ? readFileSync(join(work, path), 'utf8') : '');
  const facts = [
    `files beyond the start: ${made.map((path) => path.replace(dirname(work), '')).slice(0, 40).join(', ') || 'none'}`,
    `DESIGN.md as the run left it: ${text('DESIGN.md') || '(no such file)'}`,
    ...pages.slice(0, 2).map((path) => `the styles of ${path.replace(dirname(work), '')}:\n<<<\n${look(readFileSync(path, 'utf8'))}\n>>>`),
  ];
  return { pages, facts, text, specs: made.filter((path) => path.startsWith(join(work, 'docs/specs/'))) };
}
