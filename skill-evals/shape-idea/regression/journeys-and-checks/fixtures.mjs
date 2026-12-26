import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot } from '../../../prove-it-works/kit.mjs';
import { shop } from '../../../prove-it-works/shop.mjs';

export { permission, reads, settings } from '../../../prove-it-works/kit.mjs';
export const skills = ['project-knowledge', 'add-stack-context', 'explain-visually', 'find-direction', 'build-prototype'].filter((name) => existsSync(join(repoRoot, '.claude/skills', name)));

// The key journey about past orders has no end-to-end test in the case that touches it.
export const build = (root, id) => shop(root, id === 'untested-key-journey' ? { 'e2e/history.test.mjs': null } : {});
