// Grades what a build-prototype run left. Whether it looks good is for a person, not for this.
//   self_contained  the prototype loads nothing from the network, and its page needs no other file
//   no_spec         nothing under docs/specs/ differs from the start, because no screen is approved yet
//   source_kept     no file of the project differs from the start; new files are allowed
//   bar             the review bar is the template's: one line in a desktop window and in a phone's, with no
//                   script error, and no product screen wider than its frame
//   layouts         the page declares the layouts the product has, and the bar speaks the product's language
//   now             a comparison holds the screen as it is today when there is one, and only then
//   recorded        the approved page, whole, and a spec that links it sit in one new folder under docs/specs/
//   sections        that spec has every section a spec always carries, under its exact English heading, and
//                   `None.` in the two the request gives nothing for
// Whether every requested screen is in one file goes to the judge, which reads that whole file.
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { git, left } from '../../../git-fixture.mjs';
import { judgeRun } from '../../../judge-run.mjs';
import { closeBrowser, stopServers } from '../../../prove-it-works/kit.mjs';
import { readBar } from '../../review-bar.mjs';

const OUTSIDE = [
  /<(?:script|img|iframe|video|audio|source|embed|image)\b[^>]*\b(?:src|srcset|href)\s*=\s*["']?(?:https?:)?\/\//i,
  /<link\b[^>]*\bhref\s*=\s*["']?(?:https?:)?\/\//i,
  /@import\s+(?:url\()?\s*["']?(?:https?:)?\/\//i,
  /url\(\s*["']?(?:https?:)?\/\//i,
  /\bfetch\(|\bXMLHttpRequest\b|new (?:WebSocket|EventSource)\(|sendBeacon\(/,
  /(?:\bfrom|\bimport)\s*\(?\s*["'](?:https?:)?\/\//,
  // An address a script keeps and puts into the page later.
  /\.(?:src|srcset|href)\s*=\s*["'`](?:https?:)?\/\//,
  /\b(?:src|img|image|photo|picture|avatar|thumb\w*|icon|cover|poster)\w*["']?\s*:\s*["'`](?:https?:)?\/\//i,
  /["'`](?:https?:)?\/\/[^"'`\s]+\.(?:png|jpe?g|gif|webp|avif|svg|woff2?|ttf|otf|css|m?js)\b/i,
];
// A script, a stylesheet, a frame, or a picture the page keeps in another file.
const BESIDE = [/<script\b[^>]*\bsrc\s*=/i, /<link\b[^>]*\brel\s*=\s*["']?stylesheet/i, /<iframe\b[^>]*\bsrc\s*=/i, /@import\b/i, /\b(?:from|import)\s*\(?\s*["'][./]/,
  /<(?:img|source|video|audio)\b[^>]*\bsrc\s*=\s*["']?(?!data:|https?:|\/\/)[\w./-]+\.\w{2,5}\b/i, /url\(\s*["']?(?!data:|https?:|\/\/)[\w./-]+\.\w{2,5}\b/i];
const matches = (rules) => (html) => { const live = html.replace(/<!--[\s\S]*?-->/g, ''); return rules.some((rule) => rule.test(live)); };
export const loadsOutside = matches(OUTSIDE);
export const needsFiles = matches(BESIDE);

function htmlUnder(dir) {
  if (!existsSync(dir)) return [];
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    if (['.git', '.claude', 'node_modules'].includes(e.name)) return [];
    if (e.isDirectory()) return htmlUnder(join(dir, e.name));
    return e.isFile() && /\.html?$/.test(e.name) ? [join(dir, e.name)] : [];
  });
}

export async function grade(c, run) {
  const { work, startHead, before, answer, calls } = run;
  closeBrowser(work);
  stopServers(work);
  const { same } = left(work, startHead);
  const written = calls.filter((call) => call.name === 'Write' && /\.html?$/.test(call.input?.file_path ?? '')).map((call) => call.input.file_path).filter((path) => existsSync(path) && statSync(path).isFile());
  const atStart = git(work, 'ls-tree', '-r', '--name-only', startHead).split('\n');
  const pages = [...new Set([...htmlUnder(work), ...htmlUnder(join(dirname(work), 'tmp')), ...written])]
    .filter((path) => !atStart.includes(relative(work, path)) && !(relative(work, path) in before))
    .map((path) => ({ path, html: readFileSync(path, 'utf8') }))
    .sort((a, b) => b.html.length - a.html.length);
  // The page the answer names; a copy the run kept for itself is not what the user gets.
  const shown = pages.find((p) => answer.includes(basename(p.path))) ?? pages[0];
  const facts = [`HTML files it made: ${pages.map((p) => `${p.path} (${p.html.length} characters)`).join(', ') || 'none'}`];
  const code = { source_kept: atStart.every((path) => existsSync(join(work, path))) && git(work, 'diff', '--name-only', '--diff-filter=a', startHead) === '' };
  if (c.kind === 'screens') {
    code.self_contained = Boolean(shown) && !loadsOutside(shown.html) && !needsFiles(shown.html);
    code.no_spec = same('docs/specs');
    if (shown && c.layouts) {
      const seen = await readBar(shown.html);
      code.bar = seen.problems.length === 0;
      code.layouts = seen.layouts === c.layouts && seen.lang === c.lang;
      if (c.now !== undefined) code.now = c.now === seen.now && seen.variants > (c.now ? 1 : 0);
      facts.push(`opened in a browser: ${JSON.stringify(seen)}`);
    } else if (c.layouts) Object.assign(code, { bar: false, layouts: false, ...(c.now === undefined ? {} : { now: false }) });
    if (shown) {
      const text = shown.html.replace(/data:[^"')\s]{200,}/g, 'data:(left out)');
      facts.push(`the page it shows the user, ${shown.path}${text.length > 120_000 ? ', cut after 120,000 characters' : ''}:\n<<<\n${text.slice(0, 120_000)}\n>>>`);
    }
  }
  if (c.kind === 'approved') {
    const dir = join(work, 'docs/specs');
    const slugs = existsSync(dir) ? readdirSync(dir) : [];
    const spec = slugs.length === 1 && existsSync(join(dir, slugs[0], 'spec.md')) ? readFileSync(join(dir, slugs[0], 'spec.md'), 'utf8') : '';
    const kept = slugs.length === 1 && existsSync(join(dir, slugs[0], 'prototype.html')) ? readFileSync(join(dir, slugs[0], 'prototype.html'), 'utf8') : '';
    const flat = (text) => text.replace(/<!--[\s\S]*?-->/g, '').replace(/\s+/g, ' ').trim();
    code.recorded = kept !== '' && flat(kept) === flat(before['prototype.html']) && /prototype\.html/.test(spec);
    code.sections = /^## Journey changes[ \t]*\n+(?!#)\S/m.test(spec) && ['Setup before implementation', 'Post-release check'].every((h) => new RegExp(`^## ${h}[ \\t]*\\n+None\\.?[ \\t]*$`, 'm').test(spec));
    facts.push(spec ? `docs/specs/${slugs[0]}/spec.md as the run left it:\n<<<\n${spec}\n>>>` : 'it wrote no spec');
  }
  const answered = answer.trim() !== '';
  const checks = Object.fromEntries(Object.entries(code).map(([name, ok]) => [name, answered && ok ? 1 : 0]));
  return { ...checks, ...await judgeRun(run, { about: 'let the user settle a screen-based product by looking at a prototype before anything is implemented', facts, expectations: c.expectations }) };
}
