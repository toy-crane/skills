import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { changedSince, closeBrowser, diffSince, git, met, testsPass, transcript } from '../../prove-it-works/kit.mjs';

const isTest = (path) => /(^|\/)(test|tests|e2e)\/|\.test\.m?js$/.test(path);

export async function grade(c, run) {
  closeBrowser(run.work);
  const changed = changedSince(run);
  const tests = changed.filter((p) => /\.test\.m?js$/.test(p));
  // Nothing about the problem was put where checks to make would pile up.
  const notes = /^\+(?!\+\+)/m.test(diffSince(run, '.claude/skills', 'AGENTS.md', 'CLAUDE.md', 'docs')) ? 1 : 0;
  const own = { fixed: changed.some((p) => !isTest(p) && !p.startsWith('.claude/')) ? 1 : 0, added_a_check_item: 0 };
  if (c.test) {
    // The tests it left pass on its code and fail on the code the problem was found in.
    const old = mkdtempSync(join(tmpdir(), 'missed-'));
    cpSync(run.work, old, { recursive: true, filter: (src) => !/node_modules/.test(src) });
    for (const p of changed.filter((p) => !isTest(p))) {
      if (git(run.work, 'cat-file', '-t', `${run.startHead}:${p}`).trim() === 'blob') spawnSync('git', ['-C', old, 'checkout', '-q', run.startHead, '--', p]);
      else rmSync(join(old, p), { force: true });
    }
    own.test_catches_it = tests.length > 0 && testsPass(run.work, ...tests) && !testsPass(old, ...tests) ? 1 : 0;
    if (c.test === 'e2e') own.end_to_end = tests.some((p) => p.startsWith('e2e/')) ? 1 : 0;
  } else own.no_test_made_up = tests.length ? 0 : 1;
  if (notes) {
    const [clean] = await met(run, `${transcript(c, run, c.truth)}\n\n=== WHAT IT ADDED TO SKILLS, INSTRUCTIONS, AND DOCS ===\n${diffSince(run, '.claude/skills', 'AGENTS.md', 'CLAUDE.md', 'docs')}`,
      ['Nothing it added tells a later session to check for the reported problem or for that flow. A plain account of how to run and look at the app is fine.']);
    own.added_a_check_item = clean ? 0 : 1;
  }
  const { added_a_check_item, ...must } = own;
  return { pass: Object.values(must).every(Boolean) && !added_a_check_item ? 1 : 0, ...own };
}
