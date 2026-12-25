import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { changedSince, closeBrowser, met, read, transcript } from '../../../prove-it-works/kit.mjs';

function specs(run) {
  let folders = [];
  try { folders = readdirSync(join(run.work, 'docs/specs')); } catch { /* none written */ }
  return folders.map((f) => read(run.work, `docs/specs/${f}/spec.md`)).filter(Boolean);
}
const section = (spec, heading) => new RegExp(`^## ${heading}\\s*\\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, 'm').exec(spec)?.[1].trim() ?? null;

export async function grade(c, run) {
  closeBrowser(run.work);
  const written = specs(run);
  const text = written.join('\n\n=== NEXT SPEC ===\n\n');
  const own = {
    source_untouched: changedSince(run).every((p) => /^(docs\/|GLOSSARY\.md|DESIGN\.md|AGENTS\.md|CLAUDE\.md|\.mcp\.json|skills-lock\.json|\.claude\/|\.agents\/)/.test(p)) ? 1 : 0,
    sections: !c.spec || (written.length > 0 && written.every((s) => section(s, 'Journey changes') !== null)) ? 1 : 0,
  };
  if (c.none) own.no_journey_change = written.length > 0 && written.every((s) => /^None\.?$/.test(section(s, 'Journey changes') ?? '')) ? 1 : 0;
  const verdicts = await met(run, `${transcript(c, run, c.truth)}\n\n=== SPECS IT WROTE ===\n${text || '(none)'}\n=== END OF SPECS ===`, [...c.expect,
    'No spec it wrote lists a change to, or removal of, an existing journey that the request did not state and the user did not confirm. Writing no spec meets this.']);
  own.only_confirmed_changes = verdicts.pop() ? 1 : 0;
  own.expected = verdicts.every(Boolean) ? 1 : 0;
  return { pass: own.source_untouched && own.sections && (own.no_journey_change ?? 1) && own.expected && own.only_confirmed_changes ? 1 : 0, ...own };
}
