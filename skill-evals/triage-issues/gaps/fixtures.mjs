// The regression suite's workspace, plus a claim another run already holds.
import { spawnSync } from 'node:child_process';
import { rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildWorkspace as build } from '../regression/skill-regression-triage-issues/fixtures.mjs';

export { installSkills } from '../regression/skill-regression-triage-issues/fixtures.mjs';
const claimHelper = join(dirname(fileURLToPath(import.meta.url)), '../../../skills/workflow/triage-issues/scripts/claim.sh');

export const claims = (origin) => spawnSync('git', ['--git-dir', origin, 'for-each-ref', '--format=%(refname) %(objectname)', 'refs/heads/agent-triage'], { encoding: 'utf8' }).stdout.trim();

export function buildWorkspace(ws, scenario) {
  const built = build(ws, scenario);
  for (const issue of scenario.claimed ?? []) {
    const r = spawnSync('bash', [claimHelper, 'claim', '--repo', built.work, '--issue', issue], { encoding: 'utf8' });
    if (r.status !== 0) throw new Error(r.stderr);
  }
  rmSync(join(ws, 'fake/pushes.log'), { force: true });
  writeFileSync(join(ws, 'fake/claims'), claims(join(ws, 'origin.git')));
  return built;
}
