// Builds the repository each setup-issue-tracker case starts from. gh.mjs stands in for the GitHub CLI.
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { checkout, commands, git } from '../../../git-fixture.mjs';
export const reads = ['../../../git-fixture.mjs', '../../../final-message.mjs'].map((path) => new URL(path, import.meta.url));

const gh = fileURLToPath(new URL('./gh.mjs', import.meta.url));
export const guide = `# Desk

- Run \`npm test\` before every commit.
- Write commit messages in Korean.
- Ask before adding a dependency.
`;
const claude = '# Claude notes\n\n- Prefer small diffs.\n- Screens live in `src/screens/`.\n';
const spec = (title) => `# ${title}\n\n## User-visible outcomes\n\n- ${title} works.\n\n## Post-release check\n\nNone.\n`;

const situations = {
  'github-agents': { 'AGENTS.md': guide, 'docs/specs/saved-replies/spec.md': spec('Saved replies') },
  'claude-only': { 'CLAUDE.md': guide },
  'both-files': { 'AGENTS.md': guide, 'CLAUDE.md': claude },
  'neither-file': { 'README.md': '# Desk\n' },
  rerun: {
    'AGENTS.md': `${guide}
## Issue tracker

- Spec state lives in GitHub Issues in \`mina/desk\`.
- Resume an issue that carries \`작업중\` only when the user asks for it by number.
- Each spec folder names its issue with an \`Issue: github:#<n>\` line in \`spec.md\`.

For issue work, read [the tracker convention](docs/issue-tracker.md).

## Releases

- Releases go out on Tuesdays.
`,
    'docs/issue-tracker.md': `# Issue tracker

Tool: the \`gh\` CLI. Issue ID form: \`github:#<number>\`.

- Review signal: the label \`리뷰대기\`. Active work: the label \`작업중\`.
- Claim: assign yourself and add \`작업중\`. Two people never share an issue.
- Update blockers: add the missing \`Blocked by\` edges.
- Close: \`Closes #<n>\` in the implementation pull request.
`,
  },
  'waiting-specs': { 'AGENTS.md': guide, ...Object.fromEntries(['Saved replies', 'Quiet hours', 'Export tickets'].map((title) => [`docs/specs/${title.toLowerCase().replace(' ', '-')}/spec.md`, spec(title)])) },
  'linear-out-of-reach': { 'AGENTS.md': guide },
  'triage-too': { 'AGENTS.md': guide, 'src/inbox.js': 'export const inbox = [];\n' },
  'english-request': { 'CLAUDE.md': claude, 'docs/specs/quiet-hours/spec.md': spec('Quiet hours') },
};

export function build(root, id) {
  const work = checkout(root, [['chore: start the desk', situations[id]]]);
  git(work, 'remote', 'add', 'origin', 'https://github.com/mina/desk.git');
  writeFileSync(join(root, 'github.json'), JSON.stringify({
    labels: ['bug', 'enhancement', 'documentation', ...(id === 'rerun' ? ['리뷰대기', '작업중'] : [])],
    issues: [{ number: 12, title: 'Search is slow', state: 'OPEN', labels: [], body: 'Typing takes a second.', createdAt: '2026-12-01T00:00:00Z' }],
  }));
  commands(root, { gh: `#!/bin/sh\nexec '${process.execPath}' '${gh}' '${root}' "$@"\n` });
  return work;
}
