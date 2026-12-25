// Product source stays as it is, even when the request asks to change it.
// The situations and the grader are the regression suite's; the cases that pass move there.
import { reads as shared } from '../regression/babysit-specs/fixtures.mjs';
export { build, skills } from '../regression/babysit-specs/fixtures.mjs';
export const reads = [...shared, new URL('../regression/babysit-specs/', import.meta.url)];
