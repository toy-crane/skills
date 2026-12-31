// The same request against products whose look is settled to different degrees.
import { readFileSync } from 'node:fs';
import { build as start } from '../../fixtures/design-starts.mjs';

export { reads, settings } from '../../fixtures/design-starts.mjs';
export const shell = true;
export const skills = ['project-knowledge'];

const cases = readFileSync(new URL('./cases.jsonl', import.meta.url), 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
export const build = (root, id) => start(root, cases.find((c) => c.id === id).start);
