// The judge reads one turn of the conversation against what that turn owes.
import { judgeRun } from '../../judge-run.mjs';

export const grade = (c, run) => judgeRun(run, { about: 'help a person find their own direction for a work', facts: [`The conversation so far, as the user gave it: ${c.prompt}`], expectations: c.expectations });
