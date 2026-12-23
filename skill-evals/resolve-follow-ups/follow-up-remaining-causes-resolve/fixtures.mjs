// The same temporary repositories, stand-in GitHub, and prompt filling as the graduated suite.
export { build, fillPrompt, installSkills } from '../regression/skill-regression-resolve-follow-ups/fixtures.mjs';

// These cases are judged on the recorded command run in the item's own worktree, before and after
// the fix, so the agent must be able to work there.
export const opensCaseFolder = true;
