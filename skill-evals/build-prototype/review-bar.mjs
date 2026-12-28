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
  const variants = [...document.querySelectorAll('.sh-workspace > [data-variant]')].map((n) => n.dataset.variant);
  const layouts = [...bar.querySelectorAll('.sh-layouts [data-pick]')].map((n) => n.dataset.pick);
  const list = (node) => (node?.dataset.states ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  const statesOf = (slug) => new Set(['Default', ...list(document.querySelector('.sh-workspace')), ...[...document.querySelectorAll('.sh-stage [data-screen]')].filter((n) => n.dataset.screen === slug).flatMap(list)]);
  // Every state of every screen, alternative, and layout, not only what the page opens on.
  for (const layout of layouts) for (const slug of slugs.length ? slugs : [null]) for (const id of variants.length ? variants : [null]) for (const state of statesOf(slug)) {
    bar.querySelector('.sh-layouts [data-pick=' + layout + ']').click();
    if (slug) api.showScreen(slug);
    if (id) api.setVariant(id);
    api.setState(state);
    await settle();
    for (const stage of [...document.querySelectorAll('.sh-stage')].filter(on)) if (stage.scrollWidth > stage.clientWidth + 1) problems.push(['wider than its frame:', layout, slug, state, stage.closest('[data-variant]')?.dataset.variant].filter(Boolean).join(' '));
  }
  return { problems: [...new Set(problems)], lang: document.documentElement.lang.slice(0, 2), screens: slugs, variants: variants.length, now: variants.includes('now'),
    layouts: layouts.join(',') };`;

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
