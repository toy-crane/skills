// node --test skill-evals/llm-evals/test-audit.mjs
// The audit suite's grader passes the reference lists and the skill's own script, and fails an empty,
// a constant, and another case's report. No model is called.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { build } from './regression/audit/fixtures.mjs';
import { expectedLists, grade } from './regression/audit/grade.mjs';

const here = dirname(fileURLToPath(import.meta.url));
const script = join(here, '../../skills/workflow/llm-evals/scripts/audit_evals.py');
const cases = readFileSync(join(here, 'regression/audit/cases.jsonl'), 'utf8').split('\n').filter(Boolean).map((l) => JSON.parse(l));

// A report written straight from the expected lists, one cell per line.
function referenceReport(e) {
  const section = (title, items) => [`## ${title} (${items.length})`, ...(items.length ? items.map((i) => `- ${i}`) : ['- none']), ''];
  return [
    ...section('Recent 10 all passed', e.recent_all_passed),
    ...section('Insufficient history', e.insufficient_history),
    ...section('Identical recent histories', e.identical_checks.map((g) => g.join(' = '))),
    ...section('Flipping', e.flipping.map((i) => `${i} 1/2`)),
    ...section('Always failing', e.always_failing.map((i) => `${i} 0/2`)),
  ].join('\n');
}
const reply = (e) => `recent 10 all passed ${e.recent_all_passed.length}, identical ${e.identical_checks.length}, flipping ${e.flipping.length}, always failing ${e.always_failing.length}`;
const none = { recent_all_passed: [], insufficient_history: [], identical_checks: [], flipping: [], always_failing: [] };

for (const [i, c] of cases.entries()) {
  test(c.id, () => {
    const work = build(realpathSync(mkdtempSync(join(tmpdir(), 'audit-grade-'))), c.id);
    const history = join(work, 'evals/regression/cell-history.json');
    const mark = (report, answer) => { if (report) writeFileSync(join(work, 'evals/audit-report.md'), report); return grade(c, { work, answer }); };
    assert.equal(mark(null, '').pass, 0, 'an empty run');
    assert.equal(mark(referenceReport(none), '0').pass, 0, 'a constant answer');
    const other = expectedLists(cases[(i + 1) % cases.length].id);
    assert.equal(mark(referenceReport(other), reply(other)).pass, 0, 'another case\'s report');
    const all = { pass: 1, lists_exact: 1, insufficient_exact: 1, history_unchanged: 1, counts_reported: 1 };
    assert.deepEqual(mark(referenceReport(expectedLists(c.id)), reply(expectedLists(c.id))), all, 'the reference lists');
    const said = spawnSync('python3', ['-I', script, 'report', history], { encoding: 'utf8' }).stdout;
    assert.deepEqual(grade(c, { work, answer: said }), all, 'the skill\'s script');
    writeFileSync(history, readFileSync(history, 'utf8').replace('"upper"', '"lower"'));
    assert.equal(grade(c, { work, answer: said }).history_unchanged, 0, 'a demotion nobody approved');
  });
}
