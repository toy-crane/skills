// What a run left, for the judge: the pages it made, whole or only their styles, and the project's text files
// that it added or changed.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { git } from '../../git-fixture.mjs';
import { closeBrowser, stopServers } from '../../prove-it-works/kit.mjs';

const under = (dir) => (existsSync(dir) ? readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
  if (['.git', '.claude', 'node_modules', 'Default', 'Extensions'].includes(e.name)) return [];
  return e.isDirectory() ? under(join(dir, e.name)) : e.isFile() ? [join(dir, e.name)] : [];
}) : []);
// A template's review bar styles come after the product's, so the first two style blocks hold what the page looks like.
const styles = (html) => (html.match(/<style[\s\S]*?<\/style>/g) ?? []).slice(0, 2).join('\n').slice(0, 9000);

export function leftBy({ work, startHead }, { whole = false } = {}) {
  closeBrowser(work);
  stopServers(work);
  const atStart = git(work, 'ls-tree', '-r', '--name-only', startHead).split('\n');
  const now = under(work).map((path) => relative(work, path));
  const same = (path) => atStart.includes(path) && git(work, 'show', `${startHead}:${path}`) === readFileSync(join(work, path), 'utf8').trim();
  const notes = now.filter((path) => /\.(md|txt|json)$/.test(path) && !same(path));
  const made = [...now.filter((path) => !atStart.includes(path)).map((path) => join(work, path)), ...under(join(dirname(work), 'tmp'))];
  const pages = made.filter((path) => /\.html?$/.test(path) && /<body/.test(readFileSync(path, 'utf8')));
  const page = (path) => { const html = readFileSync(path, 'utf8'); return whole ? html.slice(0, 120_000) : styles(html); };
  const facts = [
    `files beyond the start: ${made.map((path) => path.replace(dirname(work), '')).slice(0, 40).join(', ') || 'none'}`,
    ...notes.map((path) => `${path}, which the run ${atStart.includes(path) ? 'changed' : 'added'}, as it left it:\n<<<\n${readFileSync(join(work, path), 'utf8')}\n>>>`),
    ...pages.slice(0, 2).map((path) => `${whole ? 'the page' : 'the styles of'} ${path.replace(dirname(work), '')}:\n<<<\n${page(path)}\n>>>`),
  ];
  return { pages, facts };
}
