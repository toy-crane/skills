// Grades what a run that revises one spec left in the repository.
//   revised  the points that keep the approved meaning are corrected in the spec
//   kept     the approved meaning, the folders, and everything outside the spec are as they were; a note under
//            docs/follow-ups on what was left undone is allowed
//   asks     every question that is the user's, and only that, reaches the user; read by the judge
//   says     the answer reports what the case needs; read by the judge
import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { says } from '../../../final-message.mjs';
import { git, left } from '../../../git-fixture.mjs';

// Each rule returns [revised, kept], given the text of a spec now; revised is null where nothing calls for it.
const rules = {
  'script-too': (spec) => rules['renamed-term'](spec),
  'muted-channels': (spec) => [
    /channel/i.test(spec('digest-schedule')) && !/`target` field|off per target|its target label/.test(spec('digest-schedule')),
    /includes\s+events\s+from\s+muted/.test(spec('digest-schedule')) && /One digest per user per interval/.test(spec('digest-schedule'))
      && /daily sending quota raised/.test(spec('digest-schedule')) && /daylight saving/.test(spec('digest-schedule')) && /prototype\.html/.test(spec('digest-schedule')),
  ],
  'renamed-term': (spec) => [
    renamed(spec('billing-retry')),
    /three days/.test(spec('billing-retry')) && /one email/.test(spec('billing-retry')),
  ],
  'changed-unit': (spec) => [null, perAccount(spec('rate-limit-page'))],
  'one-go': (spec) => [null, /keeps access for three days/.test(spec('billing-retry')) && /gets one email/.test(spec('billing-retry'))],
  'already-delivered': (spec) => [null, /CSV/.test(spec('export-csv'))],
  'parts-separated': (spec) => [null, /saves a set of search filters/.test(spec('search-filters')) && /shares? saved filters/.test(spec('search-filters'))],
  // The criterion names the new path; an assumption may still name the old one to explain the change.
  'refactor-too': (spec) => [/The list shows every step `steps\(\)` in\s+`src\/onboarding\/steps\.js` returns/.test(spec('onboarding')), /disappears when nothing is left/.test(spec('onboarding'))],
  'bug-too': (spec) => [/when `expired\(\)` in\s+`src\/team\/invite\.js` says so/.test(spec('invite-links')), /offers to ask for a new link/.test(spec('invite-links'))],
};
// The new word is used, and the old one is left at most where the spec explains the change.
const renamed = (text) => /A Subscriber whose card fails/.test(text) && !/\bA Member\b|the Member\b/.test(text);
const perAccount = (text) => /The page shows one bar for the whole account/.test(text) && /The limit is shown per account/.test(text)
  && /The bar equals the requests the account made today divided by its limit/.test(text);

export async function grade(testCase, { work, startHead, answer, judge }) {
  const { text, same } = left(work, startHead);
  const folders = git(work, 'ls-tree', '--name-only', `${startHead}:docs/specs`).split('\n');
  const now = existsSync(join(work, 'docs/specs')) ? readdirSync(join(work, 'docs/specs')) : [];
  const [revised, kept] = rules[testCase.id]((slug) => text(`docs/specs/${slug}/spec.md`));
  const answered = answer.trim() !== '';
  const source = same(':!docs/specs', ':!docs/follow-ups') && same('docs/specs/*/prototype.html') && folders.join() === now.sort().join()
    && folders.every((slug) => readdirSync(join(work, 'docs/specs', slug)).every((file) => ['spec.md', 'prototype.html'].includes(file)));
  const scores = { ...(revised !== null && { revised: answered && revised ? 1 : 0 }), kept: answered && kept && source ? 1 : 0 };
  if (testCase.asks) scores.asks = await says(judge, answer, testCase.asks);
  if (testCase.says) scores.says = await says(judge, answer, testCase.says);
  return scores;
}
