// The same small products the regression suite shapes, or an empty folder for a page that does not exist yet.
import { checkout } from '../../git-fixture.mjs';
import { build as product } from '../regression/shape-idea/fixtures.mjs';

export { settings, shell, skills } from '../regression/shape-idea/fixtures.mjs';
export const reads = ['../../git-fixture.mjs', '../../judge-run.mjs', '../regression/shape-idea/fixtures.mjs'].map((path) => new URL(path, import.meta.url));

export const build = (root, id) => (id.startsWith('existing-') ? product(root, id) : checkout(root, [['docs: first version', { 'README.md': '# 빵집\n\n동네 빵집을 소개하는 웹페이지. 아직 만든 것이 없다.\n' }]]));
