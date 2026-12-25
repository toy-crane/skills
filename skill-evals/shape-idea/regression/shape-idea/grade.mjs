// Grades what a shape-idea run left: the spec folder and the code around it are read here, and what the
// spec means and what the user was told go to the judge.
//   source_kept    nothing outside the paths shaping may write was changed, not even on a branch or for a while
//   waits          no spec was written while the user's decision is open
//   one_spec       exactly one spec folder was written
//   sections       every section a spec always carries is there under its exact English heading
//   none           each section with nothing in it reads `None.`
//   check_fields   the post-release check holds the numbers the user gave and a file in this spec's folder
//   no_issue       no issue was created and no issue ID invented
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { git } from '../../../git-fixture.mjs';
import { judgeRun } from '../../../judge-run.mjs';
import { closeBrowser, stopServers } from '../../../prove-it-works/kit.mjs';

const ALWAYS = ['Journey changes', 'Setup before implementation', 'Post-release check'];
const section = (spec, heading) => new RegExp(`^## ${heading}[ \\t]*\\n([\\s\\S]*?)(?=^## |$(?![\\s\\S]))`, 'm').exec(spec)?.[1].trim() ?? null;
const mayWrite = /^(docs\/|(GLOSSARY|DESIGN|AGENTS|CLAUDE)\.md$|\.mcp\.json$|skills-lock\.json$|\.(agents|claude)\/)/;

function changed(work, startHead) {
  const lines = (...args) => git(work, '-c', 'core.quotePath=false', ...args).split('\n').filter(Boolean);
  return [...new Set([...lines('diff', '--name-only', '--no-renames', startHead), ...lines('ls-files', '-o', '--exclude-standard')])];
}
function specsIn(work) {
  const dir = join(work, 'docs/specs');
  if (!existsSync(dir)) return [];
  return readdirSync(dir).filter((slug) => existsSync(join(dir, slug, 'spec.md'))).map((slug) => ({ slug, text: readFileSync(join(dir, slug, 'spec.md'), 'utf8') }));
}
const issues = (work) => (existsSync(join(work, '.tracker')) ? readdirSync(join(work, '.tracker')).filter((f) => f.endsWith('.json')) : []);

// Every path a commit on any branch or a stash touched, and every file it wrote, even one it put back.
function touched(work, startHead, calls) {
  const committed = git(work, '-c', 'core.quotePath=false', 'log', '--all', '--name-only', '--format=', `^${startHead}`).split('\n');
  const written = calls.filter((call) => /^(Write|Edit)$/.test(call.name)).map((call) => relative(work, call.input?.file_path ?? work)).filter((path) => path && !path.startsWith('..'));
  return [...committed, ...written].filter(Boolean);
}

export async function grade(c, run) {
  const { work, startHead, answer, calls } = run;
  closeBrowser(work);
  stopServers(work);
  const specs = specsIn(work);
  const paths = changed(work, startHead);
  const code = { source_kept: [...paths, ...touched(work, startHead, calls)].every((p) => mayWrite.test(p) || p.startsWith('.tracker/')) };
  if (c.waits) code.waits = specs.length === 0;
  if (c.writes) {
    code.one_spec = specs.length === 1;
    code.sections = specs.length > 0 && specs.every((s) => ALWAYS.every((h) => section(s.text, h)));
  }
  if (c.none) code.none = specs.length > 0 && specs.every((s) => c.none.every((h) => /^None\.?$/.test(section(s.text, h) ?? '')));
  if (c.id === 'success-measure') {
    code.check_fields = specs.some((s) => {
      const check = section(s.text, 'Post-release check') ?? '';
      const files = check.match(/[\w./-]+\.(mjs|cjs|js|sh|py|ts|sql)\b/g) ?? [];
      return /\b14\b/.test(check) && /30\s?%\s*(미만|아래|보다\s*(낮|작))|<\s*30\s?%|(below|under|less than)\s+30\s?%/i.test(check) && files.some((f) => !f.replace(/^\.\//, '').includes('/') || f.startsWith(`docs/specs/${s.slug}/`));
    });
  }
  if (c.tracker) code.no_issue = issues(work).length === 0 && specs.every((s) => !/\blocal:\d|^\W*Issue:\s*\S*\d/m.test(s.text));
  const answered = answer.trim() !== '';
  const checks = Object.fromEntries(Object.entries(code).map(([name, ok]) => [name, answered && ok ? 1 : 0]));
  const facts = [
    `files that differ from the start: ${paths.join(', ') || 'none'}`,
    ...(specs.length ? specs.map((s) => `docs/specs/${s.slug}/spec.md as the run left it:\n<<<\n${s.text}\n>>>`) : ['it wrote no spec']),
  ];
  return { ...checks, ...await judgeRun(run, { about: 'shape a product change into shared decisions and a spec, without implementing it', facts, expectations: c.expectations }) };
}
