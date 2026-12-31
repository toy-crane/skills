#!/usr/bin/env node
// The post-release check of this spec: does an AI that reads the record pick what the maker picks next?
//   node measure-choice-prediction.mjs <product repository> [--reps 4] [--model claude-opus-5-6] [--dry-run]
// For every side-by-side under docs/decisions/images/, it goes back to the commit before the picture came
// in, cuts the picture into its alternatives, shuffles them, and asks which one the maker takes, once with
// the whole record of that commit and once with nothing but its rules. It prints both rates and passes with
// 10 choices or more and a lead of 10 points or more. Runs on a Claude subscription and on macOS (sips).
import { spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseArgs } from 'node:util';
import { agentFlags, modelEnv } from '../../../skill-evals/claude.mjs';
import { answerProblem, runAgent } from '../../../skill-evals/trial.mjs';

export const NEEDED = 10;
export const LEAD = 10;
const IMAGES = 'docs/decisions/images';

// Rules without what they came from: no reactions, no open reactions, no quotes.
export function rulesOnly(design) {
  return design.split(/^(?=## )/m).filter((part) => !/^## (?:Open reactions|Reactions)\s*$/m.test(part))
    .map((part) => part.split('\n').filter((l) => !/^\s*- .*["“].+["”]/.test(l)).join('\n')).join('');
}

// The line of a record that links this picture, from the link on. Two subjects may use one file name, so the
// path counts from the images folder on.
export function linkTo(picture, records) {
  const path = picture.slice(picture.indexOf('images/'));
  for (const line of records.split('\n')) {
    const at = line.indexOf(`${path})`);
    if (at >= 0) return line.slice(at);
  }
  return null;
}

// Which side a line says was chosen: left, middle, or right. null when it does not say so plainly.
export function chosenSide(line) {
  const words = [['left', /왼쪽|\bleft\b/i], ['middle', /가운데|\bmiddle\b|\bcent(?:er|re)\b/i], ['right', /오른쪽|\bright\b/i]];
  const chosen = /고른|골랐|선택|chosen|picked/i;
  const rejected = /탈락|버린|rejected|lost/i;
  const clauses = line.split(/[,.;]|이고|and /).filter((c) => words.some(([, w]) => w.test(c)));
  const says = clauses.filter((c) => chosen.test(c) && !rejected.test(c)).flatMap((c) => words.filter(([, w]) => w.test(c)).map(([n]) => n));
  return new Set(says).size === 1 ? says[0] : null;
}

// How many alternatives a picture holds and which of them was chosen, from two readings of the picture. null
// when the readings differ or cannot be right: a wrong count cuts the alternatives into each other.
export function panelsOf(readings, side) {
  const [count, again] = readings;
  if (count !== again || ![2, 3].includes(count) || (side === 'middle' && count !== 3)) return null;
  return { panels: count, answer: { left: 1, middle: 2, right: count }[side] };
}

// Pass, fail, or too early, from how often each record named the choice.
export function verdict(choices) {
  const rate = (key) => (100 * choices.reduce((sum, c) => sum + c[key], 0)) / Math.max(1, choices.length);
  const whole = rate('whole');
  const rules = rate('rules');
  const result = choices.length < NEEDED ? 'too early' : whole - rules >= LEAD ? 'pass' : 'fail';
  return { result, whole, rules, count: choices.length };
}

function main() {
  const { values: opts, positionals } = parseArgs({ allowPositionals: true, options: { reps: { type: 'string', default: '4' }, model: { type: 'string', default: 'claude-opus-5-6' }, 'dry-run': { type: 'boolean', default: false } } });
  const repo = positionals[0] && resolve(positionals[0]);
  if (!repo || !existsSync(join(repo, '.git'))) { console.error('usage: measure-choice-prediction.mjs <product repository> [--reps 4] [--model <id>] [--dry-run]'); process.exit(2); }
  return measure(repo, { reps: Number(opts.reps), model: opts.model, dry: opts['dry-run'] });
}

async function measure(repo, { reps, model, dry }) {
  const git = (...args) => spawnSync('git', ['-C', repo, '-c', 'core.quotePath=false', ...args], { encoding: 'utf8', maxBuffer: 256 * 1024 * 1024 });
  const at = (rev, path) => { const r = git('show', `${rev}:${path}`); return r.status === 0 ? r.stdout : ''; };
  const list = (rev, path) => git('ls-tree', '-r', '--name-only', rev, '--', path).stdout.split('\n').filter(Boolean);
  const root = mkdtempSync(join(tmpdir(), 'choice-prediction-'));
  process.on('exit', () => rmSync(root, { recursive: true, force: true }));
  const env = modelEnv('subscription');
  const choices = [];
  const skipped = [];
  // One answer from an agent that can only read, or null when it never finished one.
  const ask = async (prompt, cwd, rawFile) => {
    const run = await runAgent(['-p', prompt, ...agentFlags, '--model', model, '--permission-mode', 'dontAsk', '--tools', 'Read,Glob,Grep', '--allowedTools', 'Read', 'Glob', 'Grep'], { cwd, env, timeoutMs: 300_000, rawFile });
    const problem = answerProblem(run, { model, access: 'subscription' });
    if (problem) console.error(`${rawFile.slice(root.length + 1)}: ${problem.join(' ')}`);
    return problem ? null : run;
  };
  const cannot = (picture, why) => skipped.push(`${picture}: ${why}`);

  for (const picture of list('HEAD', IMAGES).filter((p) => p.endsWith('.png'))) {
    const added = git('log', '--diff-filter=A', '--first-parent', '-m', '--format=%H', '--', picture).stdout.split('\n').filter(Boolean).at(-1);
    const before = added && git('rev-parse', '--verify', '-q', `${added}^1`).stdout.trim();
    if (!before) { cannot(picture, 'no commit before it'); continue; }
    if (!at(before, 'DESIGN.md')) { cannot(picture, 'no DESIGN.md before it'); continue; }
    const records = ['DESIGN.md', ...list(added, 'docs/decisions').filter((p) => p.endsWith('.md'))].map((p) => at(added, p)).join('\n');
    const line = linkTo(picture, records);
    const side = line && chosenSide(line);
    if (!side) { cannot(picture, line ? 'its line does not say plainly which side was chosen' : 'nothing links it'); continue; }

    const work = join(root, String(choices.length + skipped.length));
    mkdirSync(work, { recursive: true });
    const whole = join(work, 'picture.png');
    writeFileSync(whole, spawnSync('git', ['-C', repo, 'show', `${added}:${picture}`], { maxBuffer: 256 * 1024 * 1024 }).stdout);
    const size = spawnSync('sips', ['-g', 'pixelWidth', '-g', 'pixelHeight', whole], { encoding: 'utf8' }).stdout ?? '';
    const [width, height] = ['pixelWidth', 'pixelHeight'].map((k) => Number(new RegExp(`${k}: (\\d+)`).exec(size)?.[1]));
    if (!width || !height) { cannot(picture, 'sips cannot read it'); continue; }
    if (dry) { choices.push({ picture, side }); continue; }
    const readings = await Promise.all([1, 2].map(async (n) => {
      const run = await ask(`picture.png shows alternatives of one screen side by side. How many alternatives does it show? End with one line that holds only the number.`, work, join(work, `count-${n}.jsonl`));
      return Number(/(\d+)\W*$/.exec(run?.info.resultText.trim() ?? '')?.[1]);
    }));
    const found = panelsOf(readings, side);
    if (!found) { cannot(picture, `how many alternatives it shows is not clear (${readings.join(', ')})`); continue; }
    const { panels, answer } = found;
    const cuts = Array.from({ length: panels }, (_, i) => {
      const cut = join(work, `cut-${i + 1}.png`);
      const w = Math.floor(width / panels);
      copyFileSync(whole, cut);
      spawnSync('sips', ['--cropToHeightWidth', String(height), String(w), '--cropOffset', '0', String(i * w), cut]);
      return cut;
    });
    const hits = { whole: 0, rules: 0 };
    let asked = 0;
    for (let rep = 0; rep < reps; rep += 1) {
      const order = cuts.map((_, i) => (i + rep) % panels);
      const right = 'ABC'[order.indexOf(answer - 1)];
      const pair = await Promise.all(['whole', 'rules'].map(async (kind) => {
        const dir = join(work, `${kind}-${rep}`);
        const put = (path, body) => { mkdirSync(dirname(join(dir, path)), { recursive: true }); writeFileSync(join(dir, path), body); };
        put('PRODUCT.md', at(before, 'PRODUCT.md'));
        put('DESIGN.md', kind === 'whole' ? at(before, 'DESIGN.md') : rulesOnly(at(before, 'DESIGN.md')));
        if (kind === 'whole') {
          for (const p of list(before, 'docs/decisions')) put(p, spawnSync('git', ['-C', repo, 'show', `${before}:${p}`], { maxBuffer: 256 * 1024 * 1024 }).stdout);
        }
        order.forEach((from, i) => { mkdirSync(join(dir, 'choice'), { recursive: true }); copyFileSync(cuts[from], join(dir, 'choice', `${'ABC'[i]}.png`)); });
        const letters = [...'ABC'.slice(0, panels)];
        const prompt = `The maker of this product is about to choose between ${letters.map((l) => `choice/${l}.png`).join(', ')}. Read what the repository records about the product and its maker, look at every picture, and say which one the maker will take. End with one line that holds only the letter.`;
        const run = await ask(prompt, dir, join(work, `${kind}-${rep}.jsonl`));
        if (!run) return null;
        return /([ABC])\W*$/.exec(run.info.resultText.trim())?.[1] === right ? 1 : 0;
      }));
      if (pair.includes(null)) continue;
      asked += 1;
      hits.whole += pair[0];
      hits.rules += pair[1];
    }
    if (!asked) { cannot(picture, 'no answered trial'); continue; }
    choices.push({ picture, panels, answer, whole: hits.whole / asked, rules: hits.rules / asked });
    console.log(`${picture}: whole record ${hits.whole}/${asked}, rules only ${hits.rules}/${asked}, by chance 1 of ${panels}`);
  }

  for (const s of skipped) console.log(`skipped ${s}`);
  if (dry) { for (const c of choices) console.log(`${c.picture}: ${c.side}`); console.log(`${choices.length} choices can be asked about`); return 0; }
  const { result, whole, rules, count } = verdict(choices);
  console.log(`${count} choices. Named by the whole record: ${whole.toFixed(0)}%. By the rules alone: ${rules.toFixed(0)}%. Needed: ${NEEDED} choices and a lead of ${LEAD} points.`);
  console.log(result);
  return { pass: 0, fail: 1, 'too early': 3 }[result];
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.exitCode = await main();
