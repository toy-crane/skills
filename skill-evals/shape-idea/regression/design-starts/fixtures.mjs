// The same request against products whose look is settled to different degrees.
import { readFileSync } from 'node:fs';
import { build as start, reads as shared } from '../../fixtures/design-starts.mjs';

export { settings } from '../../fixtures/design-starts.mjs';
export const skills = ['project-knowledge', 'add-stack-context', 'explain-visually', 'find-direction', 'build-prototype'];
export const reads = [...shared, new URL('../../fixtures/design-starts-facts.mjs', import.meta.url)];
export const shell = true;

const cases = readFileSync(new URL('./cases.jsonl', import.meta.url), 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
export const build = (root, id) => start(root, cases.find((c) => c.id === id).start);
