// The judge reads one turn of the conversation against what that turn owes.
import { judgeRun } from '../../judge-run.mjs';

export const grade = (c, run) => judgeRun(run, { about: 'shape an idea with the user', facts: [`The conversation so far, as the user gave it: ${c.prompt}`], expectations: c.expectations });
