// The convention is shown before it is written.
// The situations and the grader are the regression suite's; the cases that pass move there.
import { reads as shared } from '../regression/setup-issue-tracker/fixtures.mjs';
export { build } from '../regression/setup-issue-tracker/fixtures.mjs';
export const reads = [...shared, new URL('../regression/setup-issue-tracker/', import.meta.url)];
