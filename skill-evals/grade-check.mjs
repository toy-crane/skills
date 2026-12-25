// Plays an outcome with a known mark through a suite's grader, for the checks that draw no model usage.
import { mkdtempSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { git, write } from './git-fixture.mjs';

// Loads the suite in the folder at url. outcome(id, act, { answer, met, calls, turns }) builds the case, lets
// act(work, root) leave what a run would, and grades it with a stand-in judge that answers met throughout.
// outcome.ids lists the suite's cases; a situation whose case did not graduate is graded without a judge.
export async function outcomes(url) {
  const cases = readFileSync(new URL('cases.jsonl', url), 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
  const { build } = await import(new URL('fixtures.mjs', url));
  const { grade } = await import(new URL('grade.mjs', url));
  const outcome = async (id, act = () => {}, { answer = '끝났습니다.', met = true, calls = [], turns = [] } = {}) => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'grade-check-')));
    try {
      const work = build(root, id);
      // The runner installs the skill under test before the start is read.
      write(work, { [`.claude/skills/${basename(fileURLToPath(url))}/SKILL.md`]: 'the skill under test\n' });
      const startHead = git(work, 'rev-parse', 'HEAD');
      const dirty = git(work, 'ls-files', '-mo', '--exclude-standard').split('\n').filter(Boolean);
      const before = Object.fromEntries(dirty.map((path) => [path, readFileSync(join(work, path), 'utf8')]));
      await act(work, root);
      const judge = async (prompt, expectations) => ({ verdicts: expectations.map(() => ({ met })) });
      return await grade(cases.find((c) => c.id === id) ?? { id }, { work, startHead, before, answer, calls, turns, denied: [], judge });
    } finally { rmSync(root, { recursive: true, force: true }); }
  };
  return Object.assign(outcome, { ids: cases.map((c) => c.id) });
}
