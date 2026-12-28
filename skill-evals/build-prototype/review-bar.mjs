// Opens a page a run made and reads its review bar, in a desktop window and in a phone's.
import { chrome } from './chrome.mjs';

const READ = `
  const bar = document.querySelector('.sh-bar'), on = (n) => n.getClientRects().length > 0, problems = [];
  if (!bar) return { problems: ['no review bar'] };
  if (on(bar) && (bar.offsetHeight !== 52 || bar.scrollWidth > bar.clientWidth)) problems.push('the bar is not one line');
  if (document.documentElement.scrollWidth > innerWidth) problems.push('the page scrolls sideways');
  const api = window.prototypeShell ?? window.comparisonShell;
  if (!api) return { problems: ['the shell script did not finish'] };
  const slugs = [...new Set([...document.querySelectorAll('.sh-stage [data-screen]')].map((n) => n.dataset.screen))];
  for (const slug of slugs.length ? slugs : [null]) {
    if (slug) { api.showScreen(slug); await settle(); }
    for (const stage of [...document.querySelectorAll('.sh-stage')].filter(on)) if (stage.scrollWidth > stage.clientWidth + 1) problems.push('wider than its frame: ' + (slug ?? stage.closest('[data-variant]')?.dataset.variant));
  }
  const variants = [...document.querySelectorAll('.sh-workspace > [data-variant]')].map((n) => n.dataset.variant);
  return { problems, lang: document.documentElement.lang.slice(0, 2), screens: slugs, variants: variants.length, now: variants.includes('now'),
    layouts: ['phone', 'tablet', 'desktop'].filter((name) => (document.body.dataset.layouts ?? 'desktop,phone').split(',').map((x) => x.trim()).includes(name)).join(',') };`;

export async function readBar(html) {
  const page = await chrome();
  try {
    const problems = [];
    let seen;
    for (const [width, height] of [[1512, 860], [390, 760]]) {
      await page.open(html, width, height);
      seen = await page.run(READ).catch((error) => ({ problems: [error.message.split('\n')[0]] }));
      problems.push(...[...seen.problems, ...page.errors.map((e) => e.split('\n')[0])].map((text) => `at ${width}: ${text}`));
    }
    return { ...seen, problems };
  } finally { await page.close(); }
}
