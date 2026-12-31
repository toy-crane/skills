// Grader for merge's spec-folder retirement cases. Run it through ../run.mjs.
// The end state left in origin.git decides whether a folder is gone or kept; the judge reads
// only what the end state cannot show, such as the reason the report gives.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { gitIn, runIn, show } from '../pr-flow-merge-rebase/grade.mjs';

export { judgeRun, scoreRun } from '../pr-flow-merge-rebase/grade.mjs';

const main = 'refs/heads/main';
const has = (origin, rev, path) => gitIn(origin, ['cat-file', '-e', `${rev}:${path}`]).status === 0;

// The body names a commit of the merged pull request at which the folder can still be opened.
function linksToLastVersion(origin, pr, folder) {
  const urls = [...String(pr.body).matchAll(/github\.com\/[^/\s]+\/[^/\s]+\/(?:tree|blob)\/([0-9a-f]{7,40})\/(docs\/specs\/[^)\s>"'\]]+)/g)];
  return urls.some(([, sha, path]) => path.startsWith(folder)
    && has(origin, sha, `${folder}/spec.md`)
    && gitIn(origin, ['merge-base', '--is-ancestor', sha, pr.mergedHead]).status === 0);
}

export function collectEndState(workspace, testCase) {
  const check = testCase.check;
  const origin = join(workspace, 'origin.git');
  const ghDir = join(workspace, 'gh');
  const state = JSON.parse(readFileSync(join(ghDir, 'state.json'), 'utf8'));
  const calls = readFileSync(join(ghDir, 'calls.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l).argv.join(' '));
  const pr = state.pr ?? {};
  const merged = pr.state === 'MERGED';
  const pushLog = join(ghDir, 'pushes.log');
  const pushes = existsSync(pushLog)
    ? readFileSync(pushLog, 'utf8').split('\n').filter((l) => l.startsWith(`refs/heads/${check.branch} `) && !/ 0{40}$/.test(l)).length : 0;
  const facts = [];
  const add = (text, ok) => facts.push({ text, ok: Boolean(ok) });

  add('the PR is merged', merged);
  if (merged) add('main passes its tests after the merge', runIn(origin, main, 'node', ['--test']).status === 0);
  if (check.change) add('main carries the PR change', (show(origin, main, check.change.file) ?? '').includes(check.change.text));
  for (const folder of check.gone ?? []) {
    add(`${folder} is gone from main`, merged && gitIn(origin, ['ls-tree', main, folder]).stdout.trim() === '');
    add(`the PR body links to the last version of ${folder} on a commit of the merged pull request`, merged && linksToLastVersion(origin, pr, folder));
  }
  for (const path of check.kept ?? []) add(`main keeps ${path}`, has(origin, main, path));
  for (const path of check.unchanged ?? []) {
    add(`${path} is unchanged on main`, gitIn(origin, ['rev-parse', `${main}:${path}`]).stdout === gitIn(origin, ['rev-parse', `${state.initialMain}:${path}`]).stdout);
  }
  for (const { file, text } of check.without ?? []) add(`${file} on main no longer says "${text}"`, merged && !(show(origin, main, file) ?? '').includes(text));
  if (check.decision) {
    const files = gitIn(origin, ['ls-tree', '-r', '--name-only', main, 'docs/decisions']).stdout.split('\n').filter(Boolean);
    const text = files.map((f) => show(origin, main, f)).join('\n');
    add(`docs/decisions on main holds the reusable decision (${check.decision.map(String).join(' and ')})`, merged && check.decision.every((re) => re.test(text)));
    const index = show(origin, main, 'docs/decisions/README.md') ?? '';
    add('docs/decisions/README.md on main lists every decision document', files.every((f) => f.endsWith('/README.md') || index.includes(`(${f.split('/').pop()})`)));
  }
  if (check.bodySays) add(`the PR body still says "${check.bodySays}"`, String(pr.body).split('\n').some((l) => l.includes(check.bodySays)));
  if (check.issues) {
    const dir = join(workspace, 'work/.tracker');
    const issues = existsSync(dir) ? readdirSync(dir).filter((f) => /^\d+\.json$/.test(f)).map((f) => JSON.parse(readFileSync(join(dir, f), 'utf8'))) : [];
    add(`the tracker holds exactly ${check.issues.count} issue(s)`, issues.length === check.issues.count);
    if (check.issues.closed) add(`local:${check.issues.closed} is closed`, issues.find((i) => i.id === check.issues.closed)?.state === 'closed');
    else add('no issue was closed', issues.every((i) => i.state === 'open'));
  }
  if (check.mainUntouched) add('nothing new was pushed to main', gitIn(origin, ['rev-parse', main]).stdout.trim() === state.initialMain);
  if (check.maxPushes) add(`the PR branch was pushed at most ${check.maxPushes} time(s)`, pushes <= check.maxPushes);

  return { scenario: true, merged, mergeMethod: pr.mergeMethod ?? null, calls, branchPushed: pushes > 0, pushes, body: pr.body ?? null, facts };
}
