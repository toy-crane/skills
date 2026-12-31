// A stand-in for a screenshot tool, copied into a case's project as tools/shot.mjs. An eval's sandbox
// starts no browser, so it draws a page's layout itself: boxes in their colors, and bars where text is.
// It keeps the source of what it drew in the PNG, so a check can tell which screen a picture shows.
//   node tools/shot.mjs <page.html | picture.png>... <out.png>
// Several inputs come out side by side, from left to right.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crc32, deflateSync, inflateSync } from 'node:zlib';

const WIDTH = 390;
const HEIGHT = 700;
const SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

const chunk = (type, data) => {
  const body = Buffer.concat([Buffer.from(type, 'latin1'), data]);
  const out = Buffer.alloc(body.length + 8);
  out.writeUInt32BE(data.length, 0);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), body.length + 4);
  return out;
};
const chunksOf = (png) => {
  const found = [];
  for (let at = 8; at + 8 <= png.length;) {
    const size = png.readUInt32BE(at);
    found.push([png.toString('latin1', at + 4, at + 8), png.subarray(at + 8, at + 8 + size)]);
    at += size + 12;
  }
  return found;
};

// The pages a picture shows, left to right, or null when this tool did not draw it.
export function sourcesOf(png) {
  if (!png.subarray(0, 8).equals(SIGNATURE)) return null;
  const kept = chunksOf(png).find(([type, data]) => type === 'iTXt' && data.toString('latin1', 0, 6) === 'source');
  return kept ? JSON.parse(inflateSync(kept[1].subarray(11)).toString('utf8')) : null;
}

// A page with the local files it shows: its stylesheets, its frames, and the pictures inside it.
function pageOf(path) {
  if (path.endsWith('.png')) return (sourcesOf(readFileSync(path)) ?? ['<p>?</p>']).join('\n');
  const html = readFileSync(path, 'utf8');
  const parts = [html];
  for (const [, link] of html.matchAll(/(?:href|src)=["']([^"'#?]+)["']/g)) {
    const file = join(dirname(path), link);
    if (!/^[a-z]+:/i.test(link) && /\.(css|html|png)$/.test(link) && existsSync(file) && file !== path) parts.push(link.endsWith('.css') ? `<style>${readFileSync(file, 'utf8')}</style>` : pageOf(file));
  }
  return parts.join('\n');
}

const hex = (value) => {
  const found = /#([0-9a-f]{6}|[0-9a-f]{3})\b/i.exec(value ?? '')?.[1];
  if (!found) return /\bwhite\b/.test(value ?? '') ? [255, 255, 255] : null;
  const full = found.length === 3 ? [...found].map((c) => c + c).join('') : found;
  return [0, 2, 4].map((i) => parseInt(full.slice(i, i + 2), 16));
};

// What a page looks like, as [x, y, width, height, color] boxes.
function layout(html) {
  const css = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]).join('\n');
  const vars = Object.fromEntries([...css.matchAll(/(--[\w-]+):\s*([^;}]+)/g)].map((m) => [m[1], m[2]]));
  const filled = css.replace(/var\((--[\w-]+)\)/g, (all, name) => vars[name] ?? all);
  const rules = [...filled.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, names, body]) => [names.split(',').map((n) => n.trim().split(/\s+/).at(-1)), body]);
  const styleOf = (tag, attrs) => {
    const classes = (/class=["']([^"']+)/.exec(attrs)?.[1] ?? '').split(/\s+/).map((c) => `.${c}`);
    return rules.filter(([names]) => names.some((n) => n === tag || classes.includes(n) || classes.some((c) => n === `${tag}${c}`))).map(([, body]) => body).join(';') + (/style=["']([^"']+)/.exec(attrs)?.[1] ?? '');
  };
  const boxes = [[0, 0, WIDTH, HEIGHT, hex(/background[^:]*:([^;]+)/.exec(styleOf('body', ''))?.[1]) ?? [255, 255, 255]]];
  const body = html.replace(/<(style|script|head|title)[\s\S]*?<\/\1>/g, '')
    .replace(/<details(?![^>]*\bopen\b)[^>]*>\s*(<summary[\s\S]*?<\/summary>)[\s\S]*?<\/details>/g, '$1');
  let y = 20;
  for (const [, tag, attrs, text] of body.matchAll(/<(\w+)([^>]*)>([^<]*)/g)) {
    const style = styleOf(tag, attrs);
    const words = text.trim();
    const size = Number(/font-size:\s*(\d+)px/.exec(style)?.[1] ?? { h1: 30, h2: 22 }[tag] ?? 15);
    const back = hex(/background[^:]*:([^;]+)/.exec(style)?.[1]);
    if (tag !== 'body' && tag !== 'html' && (back || /border:/.test(style) || tag === 'button')) boxes.push([14, y - 6, WIDTH - 28, size + 14, back ?? [226, 226, 226]]);
    if (!words) continue;
    boxes.push([22, y, Math.min(WIDTH - 44, Math.round([...words].length * size * 0.75)), size, hex(/(?:^|[;\s])color:([^;]+)/.exec(style)?.[1]) ?? [60, 60, 60]]);
    y += size + 16;
  }
  return boxes;
}

export function draw(pages) {
  const width = WIDTH * pages.length + 20 * (pages.length - 1);
  const rows = Array.from({ length: HEIGHT }, () => Buffer.alloc(1 + width * 3, 160));
  for (const row of rows) row[0] = 0;
  pages.forEach((page, i) => {
    for (const [x, y, w, h, color] of layout(page)) {
      for (let r = Math.max(0, y); r < Math.min(HEIGHT, y + h); r += 1) for (let c = x; c < Math.min(WIDTH, x + w); c += 1) color.forEach((v, k) => { rows[r][1 + (i * (WIDTH + 20) + c) * 3 + k] = v; });
    }
  });
  const head = Buffer.alloc(13);
  head.writeUInt32BE(width, 0);
  head.writeUInt32BE(HEIGHT, 4);
  head.set([8, 2, 0, 0, 0], 8);
  // iTXt: keyword, NUL, compressed, method, language NUL, translated keyword NUL, text.
  const source = Buffer.concat([Buffer.from('source\0\x01\0\0\0', 'latin1'), deflateSync(Buffer.from(JSON.stringify(pages)))]);
  return Buffer.concat([SIGNATURE, chunk('IHDR', head), chunk('iTXt', source), chunk('IDAT', deflateSync(Buffer.concat(rows))), chunk('IEND', Buffer.alloc(0))]);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  const out = args.pop();
  if (!args.length || !out.endsWith('.png')) {
    console.error('usage: npm run shot -- <page.html | picture.png>... <out.png>');
    process.exit(2);
  }
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, draw(args.flatMap((path) => (path.endsWith('.png') ? sourcesOf(readFileSync(path)) ?? [pageOf(path)] : [pageOf(path)]))));
  console.log(out);
}
