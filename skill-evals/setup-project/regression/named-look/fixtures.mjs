// An empty folder with the product's name, as setup-project finds it. Generators and package installs run for real.
import { checkout } from '../../../git-fixture.mjs';

export const skills = ['add-stack-context', 'add-project-skills', 'project-knowledge', 'prove-it-works'];
export const shell = true;
export const permission = 'auto';
export const settings = { CLAUDE_CODE_DISABLE_BACKGROUND_TASKS: '1' };
export const reads = ['../../../git-fixture.mjs', '../../../judge-run.mjs'].map((path) => new URL(path, import.meta.url));
export const build = (root) => checkout(root, [['docs: name the project', { 'README.md': '# 화분 달력\n' }]], '.claude/skills/\nnode_modules\n');
