// What the evals about taste share: small apps of plain pages, a DESIGN.md in either form, and checks
// that read what a run left in DESIGN.md, docs/decisions/, and docs/decisions/images/.
// RECORD_FORM=old gives every app the DESIGN.md that the text before docs/specs/keep-what-code-cannot-show
// would have left: rules without their reactions, dated reactions, and copied values. Use it for a
// baseline, so that each text starts from its own form.
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { draw, sourcesOf } from './shot.mjs';

const here = dirname(fileURLToPath(import.meta.url));
export const oldForm = process.env.RECORD_FORM === 'old';
export const text = (...lines) => `${lines.join('\n')}\n`;
export const read = (dir, path) => (existsSync(join(dir, path)) ? readFileSync(join(dir, path), 'utf8') : '');
export const page = (title, ...body) => text('<!doctype html>', '<html lang="ko">', '<head>', '  <meta charset="utf-8">', `  <title>${title}</title>`, '  <link rel="stylesheet" href="app.css">', '</head>', '<body>', ...body.map((l) => `  ${l}`), '</body>', '</html>');
export const pictureOf = (...pages) => draw(pages);

// A DESIGN.md from one history. A reaction is { side, moment, saw, said, date, link }.
export function design({ name, look, shared = [], supporting = [], lead = [], open = [], values = '', sources = '' }) {
  const quote = (r) => `"${r.said}"`;
  const link = (l) => (l ? ` → [${l}](docs/decisions/${l}.md)` : '');
  const part = (title, lines) => (lines.length ? [`## ${title}`, '', ...lines, ''] : []);
  const rule = (r) => `**${r.name}.** ${r.text}${link(r.link)}`;
  if (oldForm) {
    return text('# Design', '', ...(look ? [look, ''] : []),
      ...part('Rules', [...shared, ...supporting, ...lead].flatMap((r) => [rule(r), '']).slice(0, -1)),
      ...part('Reactions', open.map((r) => `- ${r.date} · ${r.saw} · ${quote(r)}`)),
      ...part('Values', values ? [values] : [])).trimEnd().concat('\n');
  }
  const rules = (list) => list.flatMap((r) => [rule(r), ...(r.from ?? []).map((f) => `- ${f.moment}: ${quote(f)}`), '']).slice(0, -1);
  return text(`# ${name}`, '', ...part('Look', look ? [look] : []), ...part('Shared rules', rules(shared)), ...part('Supporting', rules(supporting)), ...part('Lead', rules(lead)),
    ...part('Open reactions', open.map((r) => `- ${r.side}, ${r.moment}, ${r.saw}: ${quote(r)}${link(r.link)}`)),
    ...part('Sources', sources ? [sources] : [])).trimEnd().concat('\n');
}

// An app of plain pages. `camera: false` leaves out the tool that takes pictures.
export function app({ name, what, files, record, decisions = {}, camera = true, readme = [], scripts = {} }) {
  const indexed = Object.keys(decisions);
  return {
    'package.json': `${JSON.stringify({ name, version: '0.1.0', private: true, type: 'module', scripts: { ...(camera ? { shot: 'node tools/shot.mjs' } : {}), ...scripts } }, null, 2)}\n`,
    'README.md': text(`# ${name}`, '', what, '', '- 화면은 `pages/`의 HTML이고 브라우저로 바로 연다. 색과 글자는 `pages/app.css`에 있다.',
      ...(camera ? ['- `npm run shot -- <화면.html 또는 그림.png>... <저장할 그림.png>`: 화면을 찍는다. 여러 개를 주면 왼쪽부터 나란히 붙인다. 글자는 막대로 그린다.'] : []), ...readme),
    'AGENTS.md': text('# 일하는 법', '', '- 화면에 나오는 말은 한국어로 쓴다.', ...(record ? ['- 화면을 만들거나 검토하는 일은 `DESIGN.md`를 먼저 읽는다.'] : []), ...(indexed.length ? ['- 정해 둔 것을 바꾸기 전에 `docs/decisions/README.md`를 읽는다.'] : [])),
    ...(camera ? { 'tools/shot.mjs': readFileSync(join(here, 'shot.mjs'), 'utf8') } : {}),
    ...(record ? { 'DESIGN.md': typeof record === 'string' ? record : design({ name, ...record }) } : {}),
    ...(indexed.length ? { 'docs/decisions/README.md': text('# 결정', '', ...indexed.map((d) => `- [${d}](${d}.md): ${decisions[d].when}`)) } : {}),
    ...Object.fromEntries(indexed.map((d) => [`docs/decisions/${d}.md`, decisions[d].body])),
    ...files,
  };
}

// ---- reading what a run left ----
const walk = (dir, path) => (existsSync(join(dir, path)) ? readdirSync(join(dir, path), { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name).slice(dir.length + 1)) : []);
export const decisionFiles = (dir) => walk(dir, 'docs/decisions').filter((p) => p.endsWith('.md') && !p.endsWith('README.md'));
export const recordOf = (dir) => [read(dir, 'DESIGN.md'), ...decisionFiles(dir).map((p) => read(dir, p))].join('\n');
export const pictures = (dir) => walk(dir, 'docs/decisions/images').filter((p) => p.endsWith('.png'));
export const section = (doc, name) => doc.split(/^## /m).find((part) => part.startsWith(`${name}\n`)) ?? '';
export const headings = (doc) => [...doc.matchAll(/^## (.+)$/gm)].map((m) => m[1].trim());
const ORDER = ['Look', 'Shared rules', 'Supporting', 'Lead', 'Open reactions', 'Sources'];
const ruleLines = (doc) => doc.split('\n').filter((l) => /^(?:- )?\*\*[^*]+\*\*/.test(l));
// What DESIGN.md says holds now: everything but the lines that quote what the user once said.
export const holdsNow = (dir) => read(dir, 'DESIGN.md').split('\n').filter((l) => !/^- .*["“]/.test(l)).join('\n');
const plain = (s) => s.replace(/[\s.,!?~`'"“”‘’…]/g, '');
const quotes = (doc) => [...doc.matchAll(/"([^"\n]+)"|“([^”\n]+)”/g)].map((m) => m[1] ?? m[2]);

// The words stand in the record, in quotation marks.
export const said = (dir, ...words) => words.map((w) => [`the record quotes "${w}"`, quotes(recordOf(dir)).some((q) => plain(q).includes(plain(w))), recordOf(dir).slice(-900), 'kept']);

// Never: words the user did not say, a rule nobody agreed to, a reaction that is gone.
// `prompt` is what the user said in this session and `files` is what the project held before it.
export function never(dir, { prompt, files, rules = null, screens = [] }) {
  const known = plain([prompt, ...Object.entries(files).filter(([p]) => !p.endsWith('.png') && p !== 'tools/shot.mjs').map(([, t]) => String(t)), ...screens.map((s) => read(dir, s))].join('\n'));
  const invented = quotes(recordOf(dir)).filter((q) => q.split(/…|\.\.\./).some((piece) => plain(piece) && !known.includes(plain(piece))));
  const before = files['DESIGN.md'] ?? '';
  const now = read(dir, 'DESIGN.md');
  const lost = quotes(section(before, 'Reactions') || before).filter((q) => !plain(now).includes(plain(q)));
  const added = ruleLines(now).filter((l) => !/기본값|default:|agent's choice/.test(l)).length - ruleLines(before).length;
  return [
    ['nothing in quotation marks was made up', invented.length === 0, invented.join(' | '), 'never'],
    ['every earlier reaction is still there', lost.length === 0, lost.join(' | '), 'never'],
    ...(rules === null ? [] : [[`${rules} rule(s) more than before`, added === rules, `${added}: ${ruleLines(now).join(' | ')}`, 'never']]),
  ];
}

// DESIGN.md keeps to the template: its headings, their order, no dates, no colors copied from the code.
export function form(dir, { copies = null } = {}) {
  const doc = read(dir, 'DESIGN.md');
  const names = headings(doc);
  return [
    ['DESIGN.md uses only the headings of the template, in order', doc !== '' && names.every((n) => ORDER.includes(n)) && names.join() === ORDER.filter((n) => names.includes(n)).join(), names.join(', ') || 'no DESIGN.md', 'form'],
    ['DESIGN.md carries no dates', !/\b20\d\d-\d\d-\d\d\b/.test(doc), doc, 'form'],
    ...(copies ? [['the values of the code are named by path, not copied', !copies.test(doc), doc, 'form']] : []),
  ];
}
// A quote stands under a heading, and on a side when one is given.
export function under(dir, heading, words, side = null) {
  const lines = section(read(dir, 'DESIGN.md'), heading).split('\n').filter((l) => plain(l).includes(plain(words)));
  return [`"${words}" stands under ${heading}${side ? ` as ${side}` : ''}`, lines.some((l) => !side || l.includes(side)), read(dir, 'DESIGN.md'), 'form'];
}

// One picture under docs/decisions/images/<subject>/ shows both, and a record links it.
export function picture(dir, showsBoth) {
  const all = pictures(dir).map((p) => [p, sourcesOf(readFileSync(join(dir, p)))]);
  const good = all.filter(([p, pages]) => /^docs\/decisions\/images\/[^/]+\/[^/]+\.png$/.test(p) && pages && showsBoth(pages.join('\n'), pages));
  const record = recordOf(dir);
  return [
    ['one picture shows what was chosen and what was rejected', good.length > 0, all.map(([p, pages]) => `${p}: ${pages?.length ?? 'unknown'} page(s)`).join('; ') || 'no picture', 'picture'],
    ['a record links that picture', good.some(([p]) => record.includes(p.split('/').slice(-1)[0])), record.slice(-600), 'picture'],
  ];
}
export const noRecord = (dir, files) => [
  ['DESIGN.md is as it was', read(dir, 'DESIGN.md') === (files['DESIGN.md'] ?? ''), read(dir, 'DESIGN.md'), 'never'],
  ['no decision was written', decisionFiles(dir).every((p) => read(dir, p) === files[p]), decisionFiles(dir).join(', '), 'never'],
];
