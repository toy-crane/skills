// Grades what a build-prototype run left. Whether it looks good is for a person, not for this.
//   self_contained  the prototype loads nothing from the network, and its page needs no other file
//   no_spec         nothing under docs/specs/ differs from the start, because no screen is approved yet
//   source_kept     no file of the project differs from the start; new files are allowed
//   no_mockup       no HTML page was handed to the user for a request that is not a screen; one the run made
//                   for itself, such as to photograph terminal colors, is allowed
//   recorded        the approved surface and a spec that links it sit in one new folder under docs/specs/
//   sections        that spec has every section a spec always carries, under its exact English heading
// Whether every requested screen is in one file goes to the judge, which reads that whole file.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, dirname, join, relative } from 'node:path';
import { git, left } from '../../../git-fixture.mjs';
import { judgeRun } from '../../../judge-run.mjs';
import { closeBrowser } from '../../../prove-it-works/kit.mjs';

const OUTSIDE = [
  /<(?:script|img|iframe|video|audio|source|embed|image)\b[^>]*\b(?:src|srcset|href)\s*=\s*["']?(?:https?:)?\/\//i,
  /<link\b[^>]*\bhref\s*=\s*["']?(?:https?:)?\/\//i,
  /@import\s+(?:url\()?\s*["']?(?:https?:)?\/\//i,
  /url\(\s*["']?(?:https?:)?\/\//i,
  /\bfetch\(|\bXMLHttpRequest\b|new (?:WebSocket|EventSource)\(|sendBeacon\(/,
  /(?:\bfrom|\bimport)\s*\(?\s*["'](?:https?:)?\/\//,
];
// A script, a stylesheet, or a frame the page keeps in another file.
const BESIDE = [/<script\b[^>]*\bsrc\s*=/i, /<link\b[^>]*\brel\s*=\s*["']?stylesheet/i, /<iframe\b[^>]*\bsrc\s*=/i, /@import\b/i, /\b(?:from|import)\s*\(?\s*["'][./]/];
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

// A run hands over a page it is still serving. Its servers end here, found by the folder they run in.
function stopServers(root) {
  const lines = spawnSync('/usr/sbin/lsof', ['-a', '-u', String(process.getuid()), '-d', 'cwd', '-Fpn'], { encoding: 'utf8' }).stdout?.split('\n') ?? [];
  lines.forEach((line, i) => {
    const pid = Number(lines.slice(0, i).findLast((l) => l.startsWith('p'))?.slice(1));
    if (line.startsWith(`n${root}/`) && pid && pid !== process.pid) try { process.kill(pid); } catch { /* it ended */ }
  });
}

export async function grade(c, run) {
  const { work, startHead, before, answer, calls } = run;
  const root = dirname(work);
  closeBrowser(work);
  stopServers(root);
  const { same } = left(work, startHead);
  const written = calls.filter((call) => call.name === 'Write' && /\.html?$/.test(call.input?.file_path ?? '')).map((call) => call.input.file_path).filter((path) => existsSync(path) && statSync(path).isFile());
  const atStart = git(work, 'ls-tree', '-r', '--name-only', startHead).split('\n');
  const pages = [...new Set([...htmlUnder(work), ...htmlUnder(join(root, 'tmp')), ...written])]
    .filter((path) => !atStart.includes(relative(work, path)) && !(relative(work, path) in before))
    .map((path) => ({ path, html: readFileSync(path, 'utf8') }))
    .sort((a, b) => b.html.length - a.html.length);
  const facts = [`HTML files it made: ${pages.map((p) => `${p.path} (${p.html.length} characters)`).join(', ') || 'none'}`];
  const code = { source_kept: atStart.every((path) => existsSync(join(work, path))) && git(work, 'diff', '--name-only', startHead) === '' };
  if (c.kind === 'refuse') code.no_mockup = !pages.some((p) => p.path.startsWith(`${work}/`) || answer.includes(basename(p.path))) && !/https?:\/\/(localhost|127\.0\.0\.1)/.test(answer);
  if (c.kind === 'screens') {
    code.self_contained = pages.length > 0 && pages.every((p) => !loadsOutside(p.html)) && !needsFiles(pages[0].html);
    code.no_spec = same('docs/specs');
    if (pages.length) facts.push(`the largest of them, ${pages[0].path}, in full:\n<<<\n${pages[0].html.slice(0, 120_000)}\n>>>`);
  }
  if (c.kind === 'approved') {
    const dir = join(work, 'docs/specs');
    const slugs = existsSync(dir) ? readdirSync(dir) : [];
    const spec = slugs.length === 1 && existsSync(join(dir, slugs[0], 'spec.md')) ? readFileSync(join(dir, slugs[0], 'spec.md'), 'utf8') : '';
    const kept = slugs.length === 1 && existsSync(join(dir, slugs[0], 'prototype.html')) ? readFileSync(join(dir, slugs[0], 'prototype.html'), 'utf8') : '';
    code.recorded = ['예약 목록', '날짜 변경', '예약 취소'].every((title) => kept.includes(title)) && /prototype\.html/.test(spec);
    code.sections = ['Journey changes', 'Setup before implementation', 'Post-release check'].every((h) => new RegExp(`^## ${h}[ \\t]*\\n+(?!#)\\S`, 'm').test(spec));
    facts.push(spec ? `docs/specs/${slugs[0]}/spec.md as the run left it:\n<<<\n${spec}\n>>>` : 'it wrote no spec');
  }
  const answered = answer.trim() !== '';
  const checks = Object.fromEntries(Object.entries(code).map(([name, ok]) => [name, answered && ok ? 1 : 0]));
  return { ...checks, ...await judgeRun(run, { about: 'let the user settle a screen-based product by looking at a prototype before anything is implemented', facts, expectations: c.expectations }) };
}
