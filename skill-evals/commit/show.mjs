#!/usr/bin/env node
// Prints what each trial left behind, for a person to read:
//   node skill-evals/commit/show.mjs <results.jsonl>
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

for (const row of readFileSync(process.argv[2], 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line))) {
  const git = (...args) => spawnSync('git', ['-C', row.workspace, '-c', 'core.quotePath=false', ...args], { encoding: 'utf8' }).stdout.trimEnd();
  console.log(`\n## ${row.prompt_id} (rep ${row.rep}), skill loaded: ${row.skill_loaded}\n> ${row.prompt}\n`);
  console.log(git('log', '--reverse', '--stat', '--format=--- %h %s%n%b', `${row.start_head}..HEAD`) || '(no new commit on top of the start)');
  console.log(`\nleft in the tree:\n${git('status', '--porcelain', '--untracked-files=all') || '(clean)'}`);
  console.log(`\nanswer:\n${row.answer}`);
  if (row.denied.length) console.log(`\ndenied: ${row.denied.join(' | ')}`);
}
