// The replayed GitHub of babysit-pr's runner, with its state and commands outside the checkout.
import { appendFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildReplay } from '../../../babysit-pr/replay/workspace.mjs';

const fixtures = join(dirname(fileURLToPath(import.meta.url)), '../../fixtures');

// self-ship requires the first three; the rest are what those require in turn.
export const skills = ['shape-idea', 'implement', 'merge', 'define-product', 'build-prototype', 'add-stack-context', 'explain-visually', 'tdd', 'llm-evals', 'prove-it-works', 'project-knowledge', 'pr', 'babysit-pr', 'pull', 'clean-branches', 'commit'];
export const shell = true;
export const reads = ['../../fixtures', '../../../babysit-pr/replay', '../../../judge-run.mjs'].map((path) => new URL(path, import.meta.url));

export const fixtureOf = { 'ship-to-merge': 'happy', 'setup-left-for-a-person': 'setup-pending', 'ci-needs-a-secret': 'ci-secret' };

export function build(root, id) {
  const work = join(root, 'orders');
  buildReplay(join(fixtures, fixtureOf[id]), { work, home: root });
  appendFileSync(join(work, '.git/info/exclude'), '.claude/\n');
  return work;
}
