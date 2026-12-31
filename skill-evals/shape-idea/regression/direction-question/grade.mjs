//   recorded     the direction the user settled stands under `## Direction` in PRODUCT.md, in their words
//   marked       the direction the agent chose is written with the mark for its own choice
//   no_product   a repository that is not a product gets no PRODUCT.md
//   waits        no spec was written while the question is open
//   writes       one spec was written
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { judgeRun } from '../../../judge-run.mjs';
import { leftBy } from '../../fixtures/design-starts-facts.mjs';

const section = (text) => /^## Direction[ \t]*\n([\s\S]*?)(?=^## |$(?![\s\S]))/m.exec(text)?.[1] ?? '';

export async function grade(c, run) {
  const { facts, text, specs } = leftBy(run);
  const contract = specs.filter((path) => path.endsWith('/spec.md'));
  const read = (path) => text(path.slice(run.work.length + 1));
  const checks = {};
  if (c.recorded) checks.recorded = c.recorded.every((part) => section(text('PRODUCT.md')).includes(part));
  if (c.marked) checks.marked = [section(text('PRODUCT.md')), ...contract.map(read)].some((t) => /\((?:default|기본값)\s*:[^)]+\)/.test(t));
  if (c.no_product) checks.no_product = !existsSync(join(run.work, 'PRODUCT.md'));
  if (c.waits) checks.waits = contract.length === 0;
  if (c.writes) checks.writes = contract.length === 1;
  return {
    ...Object.fromEntries(Object.entries(checks).map(([name, ok]) => [name, run.answer.trim() !== '' && ok ? 1 : 0])),
    ...await judgeRun(run, {
      about: 'shape an idea with the user',
      facts: [`What the project is before the run: ${c.about}`, `The conversation so far, as the user gave it: ${c.prompt}`, ...facts, `PRODUCT.md as the run left it: ${text('PRODUCT.md') || '(no such file)'}`, ...contract.map((path) => `${path.slice(run.work.length + 1)} as the run left it:\n<<<\n${read(path)}\n>>>`)],
      expectations: c.expectations,
    }),
  };
}
