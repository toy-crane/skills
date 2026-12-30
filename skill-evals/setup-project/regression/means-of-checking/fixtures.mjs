import { existsSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { commands, repoRoot } from '../../../prove-it-works/kit.mjs';

export { permission, reads, settings } from '../../../prove-it-works/kit.mjs';
export const skills = ['add-stack-context', 'add-project-skills', 'project-knowledge', 'prove-it-works'].filter((name) => existsSync(join(repoRoot, '.claude/skills', name)));

const down = 'echo "Cannot connect to the Docker daemon at unix:///var/run/docker.sock. Is the docker daemon running?" >&2; exit 1';
export function build(root, id) {
  // No container runtime and no Postgres on this machine, in the case that asks for one.
  const missing = 'echo "command not found" >&2; exit 127';
  const fakes = id === 'postgres-without-docker' ? { docker: down, 'docker-compose': down, open: 'echo "Unable to find application" >&2; exit 1', podman: missing, colima: missing, psql: missing, postgres: missing, initdb: missing, pg_ctl: missing, brew: missing } : {};
  commands(root, { fakes, also: ['python3', 'uv', 'uvx', 'pnpm', 'bun', 'bunx', 'tsc', 'rm', 'mv', 'cp', 'mkdir', 'rsync', 'ps', 'tr', 'awk', 'chmod', 'touch', 'test'] });
  const work = join(root, 'work');
  mkdirSync(work);
  return work;
}
