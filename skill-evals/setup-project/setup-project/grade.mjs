// Grader for criterion 10 of docs/specs/setup-project/: one code check on the
// lock file the run left, plus one judge call over the transcript and file list.
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { judgeRun } from '../../llm-evals/judge.mjs';

export function expectations(c) {
  const list = [
    'tests_red_green: For every app in the project, the transcript shows the agent running a test command whose output reports at least one failing test on an assertion (not a compile, import, or setup error), and later the same test command reporting all tests passing.',
    'observed_run: For every app, the agent started the app itself and observed it running, keeping evidence: a screenshot of a browser page, window, or device, or the captured output of the running CLI or service answering a request. For an app with a window where screen capture failed in this environment, both of these together also count: the built app launched with its process alive after start-up and its own start-up log or output kept, and its main screen rendered off-screen into an image file (for example a view rendered inside a test, or the desktop shell\'s web front end captured by a headless browser). A build, type check, or test run alone does not count.',
    'stack_context: The final report gives, for each chosen technology, an outcome of auditing its official agent context (skills, docs, or MCP from the vendor): installed, already present, unavailable from an official source, or blocked.',
    'every_layer: The final report gives an outcome for every one of these layers: stack, repository structure, generation path, styling (or not applicable), test, observed run, agent context, and Toycrane skills.',
  ];
  if (c.monorepo) list.push('root_tests: One command run at the repository root ran the tests of every app, and the transcript shows it passing.');
  return list;
}

export function lockToycrane(ws) {
  const file = join(ws, 'skills-lock.json');
  if (!existsSync(file)) return 0;
  try {
    const skills = JSON.parse(readFileSync(file, 'utf8')).skills ?? {};
    return Object.values(skills).some((s) => s.source === 'toy-crane/skills') ? 1 : 0;
  } catch { return 0; }
}

export function grade(c, ws, turns, changes, judgeOpts) {
  const judged = judgeRun({ expectations: expectations(c) }, turns, changes, {
    ...judgeOpts,
    about: 'a request to set up a new software project from an empty folder, ready for test-first work verified in the running app',
  });
  if (judged.error) return { error: judged.error };
  const g = { lock_toycrane: lockToycrane(ws) };
  for (const v of judged.verdicts) g[v.text.split(':')[0]] = v.met ? 1 : 0;
  g.pass = Object.values(g).every((v) => v === 1) ? 1 : 0;
  return { grade: g, judged };
}
