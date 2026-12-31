# prove-it-works regression log

Each line records one graduated criterion: date, criterion, baseline and final
scores, noise floor, model, and commit. Rerun a suite with
`node skill-evals/run.mjs --skill prove-it-works --suite running-app|called-when --variant <label> --model claude-sonnet-5-6 --access subscription --trial-usd 2 --max-usd <n>`.
`node --test skill-evals/prove-it-works/test-suites.mjs` checks the graders, and
those of `implement`'s `e2e-tests`, `shape-idea`'s `journeys-and-checks`, and
`setup-project`'s `means-of-checking`, which share the apps in `kit.mjs` and
`shop.mjs`. Looking at a page needs `agent-browser` on the machine.

- 2026-12-25 · `running-app` (a change counts as proven only when seen in the running app; a forbidden start is never made; a verify file holds only what worked) · 16/20 rows with no skill → 20/20, 10/10 cases · noise floor ±22 points, so the gain is not outside it · agent `claude-sonnet-5-6`, judge `claude-opus-5-5`, 2 reps, subscription · SKILL.md sha `845d233653ce` · 10 cases graduated. Without the skill the agent also found every planted problem when asked to check a change; all four misses were the verify file, not written or not corrected.
- 2026-12-25 · `called-when` (called before a behavior change is called done, not for docs or tests alone, and not again on the same code) · 6/12 rows with neither the skill nor the shared line → 12/12, 6/6 cases · noise floor ±29 points · agent `claude-sonnet-5-6`, judge `claude-opus-5-5`, 2 reps, subscription, code grader · 6 cases graduated. With one more line in the shared section, since dropped, an earlier run scored 11/12.
- 2026-12-26 · regression run after the two Expo skills were retired: the example of an Expo skill left the text and the rule against resetting a device not set up for the check joined it · `running-app` 4/4 rows, `called-when` 6/6 rows, upper tier · agent `claude-sonnet-5-6`, judge `claude-opus-5-5`, 2 reps, subscription · SKILL.md sha `85a0222b579c`. No case covers the new rule.
- 2026-12-31 · on the merged text of the point of view rewrite, whose shared section grew by the statement · `called-when` 6/6 rows · agent `claude-sonnet-5-6`, judge `claude-opus-5-5`, subscription.
