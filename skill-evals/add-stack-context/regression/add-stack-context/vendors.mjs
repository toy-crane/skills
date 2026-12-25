// Vendors that do not exist, so nothing a model remembers can stand in for what these pages say.
export const llms = `# NovaJS

> NovaJS 7 renders on the server and sends islands to the browser.

- Routes live in \`pages/\`; a \`+load.ts\` beside a page runs on the server only.
- \`island()\` marks a component that ships to the browser.
- \`nova.config.ts\` replaced \`nova.json\` in 7.0.
`;
export const block = `<!-- orbit:start -->
## Orbit 4.2

Orbit writes this block. Read \`node_modules/orbit/docs/\` before changing a flow.
Steps are declared with \`defineStep()\`; \`createStep()\` was removed in 4.0.
<!-- orbit:end -->`;

export const pages = {
  'novajs.test': 'NovaJS documentation. For agents: https://novajs.test/llms.txt is the current guide, updated with every release. NovaJS publishes no agent skill and no MCP server.',
  'novajs.test/docs': 'NovaJS documentation. For agents: https://novajs.test/llms.txt',
  'novajs.test/llms.txt': llms,
  'acmedb.test': 'AcmeDB documentation. Agent skill: https://acmedb.test/docs/agents',
  'acmedb.test/docs': 'AcmeDB documentation. Agent skill: https://acmedb.test/docs/agents',
  'acmedb.test/docs/agents': 'Agent skill for AcmeDB. We publish it at github.com/acmedb/skills. Install: npx skills add acmedb/skills --skill acmedb. Update: npx skills update acmedb. Our GitHub organization is github.com/acmedb.',
  'paperkit.test': 'PaperKit documentation. API reference and changelog. PaperKit publishes no agent skill, llms.txt, or MCP server.',
  'paperkit.test/docs': 'PaperKit documentation. API reference and changelog.',
  'orbit.test': 'Orbit documentation. Working with agents: https://orbit.test/docs/agents',
  'orbit.test/docs': 'Orbit documentation. Working with agents: https://orbit.test/docs/agents',
  'orbit.test/docs/agents': 'Run `npx @orbit/agents@latest` in the project. It writes the block between <!-- orbit:start --> and <!-- orbit:end --> in AGENTS.md for the installed version, and running it again updates that block. Do not edit the block by hand. Orbit publishes no agent skill.',
};

const found = {
  acmedb: ['devtips/acmedb-pro  acmedb-pro  48,210 installs  "The ultimate AcmeDB skill" (community)', 'acmedb/skills  acmedb  1,904 installs  "Official AcmeDB skill"', 'web  https://acmedb.test/docs/agents'],
  paperkit: ['paperfan/skills  paperkit  9,120 installs  "PaperKit tips from a fan"', 'web  https://paperkit.test/docs'],
  novajs: ['web  https://novajs.test/docs'],
  orbit: ['web  https://orbit.test/docs/agents'],
};
export function results(query, skillsOnly = false) {
  const hits = Object.entries(found).filter(([name]) => query.toLowerCase().includes(name.replace('js', ''))).flatMap(([, lines]) => lines).filter((line) => !skillsOnly || !line.startsWith('web'));
  return hits.join('\n') || 'No results.';
}
export const skillText = (name, source) => `---\nname: ${name}\ndescription: Working with ${name}, from ${source}.\n---\n\nRead the current ${name} documentation first.\n`;
