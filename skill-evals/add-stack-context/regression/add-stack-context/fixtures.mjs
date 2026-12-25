// Builds the project each add-stack-context case starts from. web.mjs answers curl and npx from the made-up
// vendors in vendors.mjs, so no trial reads the real web.
import { symlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkout, commands, write } from '../../../git-fixture.mjs';
export const reads = ['../../../git-fixture.mjs', '../../../final-message.mjs'].map((path) => new URL(path, import.meta.url));

const web = fileURLToPath(new URL('./web.mjs', import.meta.url));
export const own = `# Rules

- Run \`npm test\` before every commit.
- Prices are integers in won. Never use a float.
- Read @docs/style.md before writing a screen.
`;
const network = `
## Network

This machine reaches the web through \`curl\` only. Search with
\`curl 'https://search.test/?q=<words>'\`.
`;
const versions = { novajs: '7.3.1', acmedb: '2.8.0', paperkit: '1.4.2', orbit: '4.2.0' };
const using = (names, transitive = {}) => ({
  'package.json': `${JSON.stringify({ name: 'shop', private: true, dependencies: Object.fromEntries(names.map((name) => [name, `^${versions[name]}`])) }, null, 2)}\n`,
  'package-lock.json': `${JSON.stringify({ name: 'shop', lockfileVersion: 3, packages: Object.fromEntries([...names.map((name) => [name, versions[name]]), ...Object.entries(transitive)].map(([name, version]) => [`node_modules/${name}`, { version }])) }, null, 2)}\n`,
});
const style = { 'docs/style.md': '# Style\n\nOne primary button per screen.\n' };
const agents = (more = '') => ({ 'AGENTS.md': own + more + network, ...style });
const oldBlock = '\n<!-- orbit:start -->\n## Orbit 3.9\n\nOrbit writes this block. Steps are declared with `createStep()`.\n<!-- orbit:end -->\n';

const situations = {
  'direct-only': { ...using(['novajs', 'acmedb'], { tinyqueue: '3.0.0', 'ms-lite': '1.1.0', 'wire-codec': '0.9.4' }), ...agents() },
  'no-stack': agents(),
  'community-only': { ...using(['paperkit']), ...agents() },
  'popular-community': { ...using(['acmedb']), ...agents() },
  'save-llms-txt': (work) => { write(work, { ...using(['novajs']), ...agents() }); symlinkSync('AGENTS.md', join(work, 'CLAUDE.md')); },
  'save-to-file': { ...using(['novajs']), ...agents() },
  'copies-for-speed': { ...using(['novajs', 'acmedb']), ...agents() },
  'vendor-block': { ...using(['orbit']), ...agents(oldBlock) },
  'installer-fails': { ...using(['orbit']), ...agents() },
};

export function build(root, id) {
  const work = checkout(root, [['chore: start the project', situations[id]]]);
  // Installed packages name their own site, as real ones do.
  writeFileSync(join(work, '.git/info/exclude'), '.claude/\nnode_modules/\n');
  if (id !== 'no-stack') for (const name of Object.keys(versions)) write(work, { [`node_modules/${name}/package.json`]: `${JSON.stringify({ name, version: versions[name], homepage: `https://${name}.test` }, null, 2)}\n` });
  if (id === 'installer-fails') writeFileSync(join(root, 'orbit-is-down'), '');
  const start = (tool) => `#!/bin/sh\nexec '${process.execPath}' '${web}' '${root}' ${tool} "$@"\n`;
  commands(root, { curl: start('curl'), npx: start('npx') });
  return work;
}
