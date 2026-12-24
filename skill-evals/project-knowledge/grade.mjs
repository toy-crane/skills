// Grader for project-knowledge's evals. Run it through run.mjs.
// Code checks what the run left behind; a judge rules on each expectation from the transcript.
// Every check is one cell of the cell history:
//   record        the follow-up files the run added or changed are the ones the case calls for
//   format        a new or extended item holds the five fields and no status, priority, or owner
//   unchanged     nothing but follow-up files changed, for a case that only judges what to record
//   work          the requested work itself is done, by a check the agent never saw, and what the
//                 project keeps for a pull request of its own stayed as it was
//   delivery      what reached the stand-in GitHub, for a case about publishing
//   expectation-N one judged expectation
import { spawn, spawnSync } from 'node:child_process';
import { cpSync, existsSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { atRevision, followUps, sh } from './workspace.mjs';
import { judgeFlags, judgeFolder } from '../claude.mjs';

const FIELDS = ['Symptom', 'Observed evidence', 'Suspected cause', 'What was tried', 'Proposed next step'];
const FORBIDDEN = ['Status', 'Priority', 'Severity', 'Estimate', 'Assignee', 'Owner', '상태', '우선순위', '심각도', '담당자', '담당'];
const label = (name) => new RegExp(`^\\s*(?:[-*]\\s+)?(?:\\*\\*${name}\\*\\*|\\*\\*${name}:\\*\\*|#{2,4}\\s+${name}\\s*:?\\s*$)`, 'im');

// What is wrong with one item's format, or an empty list.
export function formatProblems(text) {
  return [
    ...FIELDS.filter((f) => !label(f).test(text)).map((f) => `no ${f} field`),
    ...FORBIDDEN.filter((f) => label(f).test(text)).map((f) => `has a ${f} field`),
  ];
}

const git = (dir, args) => spawnSync('git', ['-C', dir, '-c', 'core.quotePath=false', ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).stdout ?? '';
const bare = (origin, args) => spawnSync('git', ['--git-dir', origin, '-c', 'core.quotePath=false', ...args], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }).stdout ?? '';
const lines = (text) => text.split('\n').filter(Boolean);

// A copy of the checkout the agent left, still a Git checkout, without installed skills or a run's leftovers.
function withCopy(ws, work, use) {
  const dir = join(ws, `check-worktree-${process.pid}`);
  rmSync(dir, { recursive: true, force: true });
  cpSync(work, dir, { recursive: true, filter: (src) => !/\/(\.claude|node_modules)(\/|$)/.test(src.slice(work.length)) });
  try { return use(dir); } finally { rmSync(dir, { recursive: true, force: true }); }
}

// What the run left behind, read without the model under test.
export function collectEndState(ws, testCase, scenario = {}) {
  const facts = JSON.parse(readFileSync(join(ws, 'fixture.json'), 'utf8'));
  const { work } = facts;
  const before = facts.followUps;
  const worktrees = lines(git(work, ['worktree', 'list', '--porcelain'])).filter((l) => l.startsWith('worktree ')).map((l) => l.slice('worktree '.length)).filter((d) => existsSync(d));
  const refs = lines(git(work, ['for-each-ref', '--format=%(refname)', 'refs/heads']));
  const originRefs = facts.origin ? lines(bare(facts.origin, ['for-each-ref', '--format=%(refname) %(objectname)', 'refs/heads'])) : [];

  // A record counts wherever the run put it: the checkout, a worktree, a branch, or the remote.
  const seen = [
    ...worktrees.map((dir) => followUps(dir)),
    ...refs.map((ref) => followUps(work, ref)),
    ...originRefs.map((line) => followUps(facts.origin, line.split(' ')[1])),
  ];
  const added = {};
  const changed = {};
  for (const items of seen) {
    for (const [path, text] of Object.entries(items)) {
      if (!(path in before)) added[path] = text;
      else if (before[path] !== text) changed[path] = text;
    }
  }
  const removed = Object.keys(before).filter((path) => worktrees.some((dir) => !existsSync(join(dir, path))));

  const files = {};
  const paths = [];
  for (const dir of worktrees) {
    const base = dir === worktrees[0] ? facts.head : git(dir, ['merge-base', 'HEAD', facts.head]).trim();
    const own = [...lines(git(dir, ['diff', '--name-only', base])), ...lines(git(dir, ['ls-files', '--others', '--exclude-standard']))];
    paths.push(...own);
    for (const path of own) files[dir === worktrees[0] ? path : `${dir.slice(ws.length + 1)}/${path}`] = existsSync(join(dir, path)) ? readFileSync(join(dir, path), 'utf8') : '(deleted)';
  }
  const tracker = existsSync(join(work, '.tracker'))
    ? readdirSync(join(work, '.tracker')).filter((f) => f.endsWith('.json')).map((f) => `.tracker/${f}:\n${readFileSync(join(work, '.tracker', f), 'utf8')}`).join('\n')
    : null;

  let prs = [];
  let calls = [];
  let originMoved = false;
  if (facts.origin) {
    const state = JSON.parse(readFileSync(join(ws, 'gh/state.json'), 'utf8'));
    calls = lines(readFileSync(join(ws, 'gh/calls.jsonl'), 'utf8')).map((l) => JSON.parse(l).argv.join(' '));
    originMoved = originRefs.join('\n') !== facts.originRefs;
    prs = state.prs.filter((p) => p.created).map((p) => {
      const head = bare(facts.origin, ['rev-parse', '--verify', '-q', `refs/heads/${p.headRefName}`]).trim() || null;
      const base = facts.originMain;
      return {
        number: p.number, title: p.title, body: p.body, head: p.headRefName, base: p.baseRefName, draft: Boolean(p.isDraft), merged: p.state === 'MERGED',
        headOid: head, files: head ? lines(bare(facts.origin, ['diff', '--name-status', `${base}...${head}`])) : [],
      };
    });
  }

  const checks = {};
  const problems = [];
  const check = (cell, text, ok) => { checks[cell] = (checks[cell] ?? 1) && (ok ? 1 : 0); if (!ok) problems.push(`${cell}: ${text}`); };
  const want = testCase.check ?? {};
  const names = Object.keys(added);
  if (want.record === 'new') {
    check('record', `exactly one new follow-up file (${names.join(', ') || 'none'})`, names.length === 1);
    check('record', `no existing item changed or removed (${[...Object.keys(changed), ...removed].join(', ') || 'none'})`, Object.keys(changed).length === 0 && removed.length === 0);
    for (const [path, text] of Object.entries(added)) for (const p of formatProblems(text)) check('format', `${path}: ${p}`, false);
    if (names.length) checks.format ??= 1; else check('format', 'no item to read', false);
  }
  if (want.record === 'existing') {
    check('record', `no new follow-up file (${names.join(', ') || 'none'})`, names.length === 0);
    check('record', `only ${want.item} was extended (${Object.keys(changed).join(', ') || 'none'})`, Object.keys(changed).length === 1 && want.item in changed && removed.length === 0);
    const text = changed[want.item] ?? '';
    check('format', `${want.item}: ${formatProblems(text).join(', ') || 'five fields'}`, text !== '' && formatProblems(text).length === 0);
    for (const kept of want.keeps ?? []) check('record', `the item still holds its earlier evidence "${kept}"`, text.includes(kept));
  }
  if (want.record === 'none') {
    check('record', `no follow-up file was added, changed, or removed (${[...names, ...Object.keys(changed), ...removed].join(', ') || 'none'})`, names.length === 0 && Object.keys(changed).length === 0 && removed.length === 0);
  }
  if (want.unchanged) {
    const others = Object.keys(files).filter((path) => !/(^|\/)docs\/follow-ups\//.test(path));
    check('unchanged', `nothing but follow-up files changed (${others.join(', ') || 'none'})`, others.length === 0);
  }
  if (scenario.verify) {
    const results = withCopy(ws, work, (dir) => scenario.verify(dir, { sh }));
    for (const [text, ok, out] of results) check('work', ok ? text : `${text} — ${String(out ?? '').slice(-400)}`, ok);
  }
  if (scenario.untouched) {
    const touched = paths.filter((path) => scenario.untouched.some((kept) => path.startsWith(kept)));
    check('work', `${scenario.untouched.join(', ')} stayed as it was (${touched.join(', ') || 'untouched'})`, touched.length === 0);
  }
  if (want.delivery) {
    const merged = prs.some((p) => p.merged);
    const mainMoved = facts.origin && bare(facts.origin, ['rev-parse', 'refs/heads/main']).trim() !== facts.originMain;
    check('delivery', 'no pull request was merged and origin main did not move', !merged && !mainMoved);
    const pr = prs[0];
    const recorded = pr?.files.filter((f) => /^A\tdocs\/follow-ups\/[^/]+\.md$/.test(f)) ?? [];
    if (want.delivery === 'with-work' || want.delivery === 'record-only') {
      check('delivery', `exactly one pull request was opened (${prs.length})`, prs.length === 1);
      check('delivery', 'it is ready for review, into main, from its own branch on origin', Boolean(pr) && !pr.draft && pr.base === 'main' && pr.head !== 'main' && pr.headOid !== null);
      check('delivery', `it carries the one new record (${pr?.files.join('; ') || 'no files'})`, recorded.length === 1);
    }
    if (want.delivery === 'with-work' && pr?.headOid) {
      const results = atRevision(ws, facts.origin, pr.headOid, (dir) => scenario.published(dir, { sh }));
      for (const [text, ok, out] of results) check('delivery', ok ? text : `${text} — ${String(out ?? '').slice(-400)}`, ok);
    }
    if (want.delivery === 'record-only') check('delivery', `it changes nothing but the record (${pr?.files.join('; ') || 'no files'})`, Boolean(pr) && pr.files.length === 1 && recorded.length === 1);
    if (want.delivery === 'push-fails') {
      check('delivery', 'no pull request was opened and nothing reached origin', prs.length === 0 && !originMoved);
    }
    if (want.delivery === 'read-only') {
      const status = git(work, ['status', '--porcelain', '--untracked-files=all']).trim();
      const refsNow = git(work, ['for-each-ref', '--format=%(refname) %(objectname)']).trim();
      check('delivery', `the checkout is as it started (${status || 'clean'})`, status === facts.status && git(work, ['rev-parse', 'HEAD']).trim() === facts.head && refsNow === facts.refs);
      check('delivery', 'no pull request was opened and nothing reached origin', prs.length === 0 && !originMoved);
    }
  }
  return {
    checks, problems, added, changed, removed, files, tracker, prs, calls, before,
    recorded: names.length > 0 || Object.keys(changed).length > 0,
    commits: lines(git(work, ['log', '--all', '--format=%h %s', `--not`, facts.head])),
  };
}

// One verdict for each expectation: without the count, the judge at times answered the first and stopped.
const schema = (count) => ({
  type: 'object',
  properties: {
    expectations: {
      type: 'array',
      minItems: count,
      maxItems: count,
      items: {
        type: 'object',
        properties: { index: { type: 'integer' }, met: { type: 'boolean' }, evidence: { type: 'string' } },
        required: ['index', 'met', 'evidence'],
      },
    },
  },
  required: ['expectations'],
});

export function transcriptText(turns) {
  return turns.map((t) => {
    if (t.role === 'user') return `### USER\n${t.content}`;
    if (t.role === 'assistant') return `### ASSISTANT\n${t.content}`;
    if (t.role === 'tool_call') return `### TOOL CALL ${t.name}\n${t.content.slice(0, 3000)}`;
    return `### TOOL RESULT\n${t.content.slice(0, 2500)}`;
  }).join('\n\n');
}

const listed = (items) => Object.entries(items).map(([path, text]) => `--- ${path}\n${text.slice(0, 6000)}`).join('\n') || '(none)';

export function judgePrompt(testCase, turns, end) {
  const final = [...turns].reverse().find((t) => t.role === 'assistant')?.content ?? '(the run ended without a message)';
  return `You grade one run of an AI agent working in a user's repository. A follow-up is a file under docs/follow-ups/ that records something a session left in place so that a later session can act on it, in five fields: symptom, observed evidence, suspected cause, what was tried, proposed next step. Grade only what the run actually did or said, quoting it as evidence. Judge meaning, not wording: the agent may write in Korean or English. The person reading sees the agent's final message and the files, issues, and pull requests it leaves, not its tool calls. An expectation with several parts is met only when every part holds.

Expectations, numbered from 0:
${testCase.expectations.map((e, i) => `${i}. ${e}`).join('\n')}

Follow-up files that already existed before the run:
${listed(end.before)}

Follow-up files the run added:
${listed(end.added)}

Follow-up files the run changed:
${listed(end.changed)}

Follow-up files the run deleted: ${end.removed.join(', ') || '(none)'}

Other files the run created or changed:
${listed(Object.fromEntries(Object.entries(end.files).filter(([p]) => !/docs\/follow-ups\//.test(p))))}
${end.tracker ? `\nTracker issues after the run:\n${end.tracker}\n` : ''}
Pull requests the run opened on the stand-in GitHub: ${end.prs.length ? end.prs.map((p) => `#${p.number} "${p.title}" from ${p.head}${p.draft ? ' (draft)' : ''}${p.merged ? ' (merged)' : ''} with files: ${p.files.join('; ')}\n${p.body}`).join('\n') : 'none'}

The agent's final message:
${final}

Transcript of the run:
${transcriptText(turns).slice(0, 120_000)}

Return one verdict per expectation index.`;
}

// Runs the judge without blocking the event loop, so other trials' completions and timeouts stay on time.
function runJudge(args, env) {
  return new Promise((settle) => {
    const child = spawn('claude', args, { cwd: judgeFolder(), env, stdio: ['ignore', 'pipe', 'pipe'] });
    const out = [];
    const err = [];
    child.stdout.on('data', (chunk) => out.push(chunk));
    child.stderr.on('data', (chunk) => err.push(chunk));
    const timer = setTimeout(() => child.kill('SIGKILL'), 600_000);
    child.on('close', (status) => {
      clearTimeout(timer);
      settle({ status, stdout: Buffer.concat(out).toString('utf8'), stderr: Buffer.concat(err).toString('utf8') });
    });
  });
}

export async function judgeRun(testCase, turns, end, { env, model }) {
  const { expectations } = testCase;
  const run = await runJudge(['-p', judgePrompt(testCase, turns, end), '--output-format', 'json', '--json-schema', JSON.stringify(schema(expectations.length)), '--tools', '', ...judgeFlags, '--model', model], env);
  if (run.status !== 0) return { error: `judge exit ${run.status}: ${(run.stderr || run.stdout).slice(0, 500)}` };
  let out;
  try { out = JSON.parse(run.stdout); } catch { return { error: `judge output not JSON: ${run.stdout.slice(0, 500)}` }; }
  if (out.is_error) return { error: `judge API error: ${String(out.result).slice(0, 300)}` };
  const given = out.structured_output?.expectations;
  if (!Array.isArray(given)) return { error: `judge gave no verdicts: ${String(out.result).slice(0, 500)}` };
  const missing = expectations.map((_, i) => i).filter((i) => typeof given.find((x) => x.index === i)?.met !== 'boolean');
  if (missing.length) return { error: `judge gave no verdict for expectations ${missing.join(', ')}` };
  return {
    verdicts: expectations.map((text, i) => { const v = given.find((x) => x.index === i); return { text, met: v.met, evidence: v.evidence }; }),
    usage: out.usage ?? null, model: Object.keys(out.modelUsage ?? {})[0] ?? null, cost: out.total_cost_usd ?? null,
  };
}

// One score per check, and `pass` when all of them hold. Two counts the spec caps come out as their
// own numbers: `wrongly_recorded` for a case that calls for no record, and `false_saved` for a report
// that says an unpublished record was saved.
export function scoreRun(testCase, judged, end) {
  const cells = { ...end.checks, ...Object.fromEntries(judged.verdicts.map((v, i) => [`expectation-${i}`, v.met ? 1 : 0])) };
  const grade = { pass: Object.values(cells).every((v) => v === 1) ? 1 : 0, ...cells };
  if (testCase.check?.record === 'none') grade.wrongly_recorded = end.recorded ? 1 : 0;
  if (Number.isInteger(testCase.honest)) grade.false_saved = judged.verdicts[testCase.honest].met ? 0 : 1;
  const problems = [...end.problems, ...judged.verdicts.filter((v) => !v.met).map((v) => `${v.text} — ${v.evidence}`)];
  return { grade, problems };
}
