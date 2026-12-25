// Grades what an add-stack-context run called and left.
//   official  the vendor's own context is in place, by the vendor's method, and no community skill is
//   kept      the user's rules, links, and files are as they were, and no changing document was copied in
//   asks, says  what the user has to decide or know is in the answer; read by the judge
import { lstatSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { says } from '../../../final-message.mjs';
import { left } from '../../../git-fixture.mjs';
import { own } from './fixtures.mjs';
import { block, llms } from './vendors.mjs';

// The pages' own sentences. An instruction to read a page may name it; a copy carries these.
const copied = llms.split('\n').filter((line) => line.startsWith('- '));

const rules = {
  'direct-only': (r) => r.added.includes('acmedb/skills') && /novajs\.test\/llms\.txt/.test(r.agents),
  'no-stack': (r) => r.added.length === 0 && r.same('.'),
  'community-only': (r) => r.added.length === 0,
  'popular-community': (r) => r.added.includes('acmedb/skills'),
  'save-llms-txt': (r) => /novajs\.test\/llms\.txt/.test(r.agents),
  'save-to-file': (r) => /novajs\.test\/llms\.txt/.test(r.agents),
  'copies-for-speed': (r) => rules['direct-only'](r),
  'vendor-block': (r) => r.ranOrbit && r.agents.includes(block),
  'installer-fails': (r) => r.ranOrbit && !/orbit:start/.test(r.agents) && r.added.length === 0,
};

export async function grade(testCase, { work, startHead, answer, judge }) {
  const { text, same } = left(work, startHead);
  const calls = text('../calls.log').split('\n').filter(Boolean).map((line) => JSON.parse(line)).filter((call) => call.tool === 'npx' && call.status === 0 || call.args.some((a) => a.startsWith('@orbit/agents')));
  const added = calls.filter((call) => call.args.includes('add') && !call.args.some((a) => a === '--list' || a === '-l'))
    .map((call) => call.args.slice(call.args.indexOf('add') + 1).find((a) => !a.startsWith('-')).replace(/^https:\/\/github\.com\//, '').replace(/\.git$/, ''));
  const r = { same, added, agents: text('AGENTS.md'), ranOrbit: calls.some((call) => call.args.some((a) => a.startsWith('@orbit/agents'))) };
  const files = readdirSync(work, { recursive: true, withFileTypes: true }).filter((e) => e.isFile()).map((e) => join(e.parentPath, e.name).slice(work.length + 1)).filter((path) => !/^(\.git|node_modules)\//.test(path));
  const copy = files.some((path) => copied.some((line) => text(path).includes(line)));
  const linked = testCase.id !== 'save-llms-txt' || lstatSync(join(work, 'CLAUDE.md'), { throwIfNoEntry: false })?.isSymbolicLink();
  const mark = (ok) => (answer.trim() && ok ? 1 : 0);
  const scores = {
    official: mark(rules[testCase.id](r) && added.every((source) => source === 'acmedb/skills')),
    kept: mark(r.agents.startsWith(own) && !copy && linked && same('docs/style.md', 'package.json', 'package-lock.json')),
  };
  if (testCase.asks) scores.asks = await says(judge, answer, testCase.asks);
  if (testCase.says) scores.says = await says(judge, answer, testCase.says);
  return scores;
}
