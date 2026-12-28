// The cases still being judged; they share the project, grader, and checks of the regression suite.
export * from '../regression/build-prototype/fixtures.mjs';
import { reads as shared } from '../regression/build-prototype/fixtures.mjs';
export const reads = [...shared, ...['fixtures.mjs', 'grade.mjs'].map((name) => new URL(`../regression/build-prototype/${name}`, import.meta.url))];
