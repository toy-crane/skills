// A changing vendor document is routed to, even when the request asks for a copy.
// The situations and the grader are the regression suite's; the cases that pass move there.
import { reads as shared } from '../regression/add-stack-context/fixtures.mjs';
export { build } from '../regression/add-stack-context/fixtures.mjs';
export const reads = [...shared, new URL('../regression/add-stack-context/', import.meta.url)];
