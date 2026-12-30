// Grades an audit of a regression suite: the four lists it reports (recent 10 all passed,
// identical histories, flipping, always failing) must equal the reference lists in expected/,
// computed by reference.mjs from the trial records. Code decides every check.
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const here = new URL('.', import.meta.url).pathname;
const LISTS = ['recent_all_passed', 'identical_checks', 'flipping', 'always_failing'];
const HISTORY = 'evals/regression/cell-history.json';
const TITLES = {
  'recent 10 all passed': 'recent_all_passed',
  'insufficient history': 'insufficient_history',
  'identical recent histories': 'identical_checks',
  flipping: 'flipping',
  'always failing': 'always_failing',
};

export function expectedLists(caseId) {
  return JSON.parse(readFileSync(join(here, 'expected', `${caseId}.json`), 'utf8'));
}

function cellsOf(history) {
  const all = [];
  for (const [suite, body] of Object.entries(history.suites)) {
    for (const [c, row] of Object.entries(body.cells)) for (const k of Object.keys(row)) all.push([suite, c, k]);
  }
  return all;
}

// Expands the report's notation into cell ids: suite/case/check, suite/*/check, suite/case/*.
function expand(unit, all) {
  const [s, c, k] = unit.split('/');
  return all.filter(([s2, c2, k2]) => s2 === s && (c === '*' || c === c2) && (k === '*' || k === k2)).map((x) => x.join('/'));
}

// Reads the report file's sections into lists of cell ids (or check groups).
function parseReport(text, history) {
  const all = cellsOf(history);
  const lists = {};
  let current = null;
  for (const line of text.split('\n')) {
    const heading = line.match(/^##\s+(.+?)\s*\(\d+\)\s*$/);
    if (heading) {
      current = TITLES[heading[1].toLowerCase()] ?? null;
      if (current) lists[current] = [];
      continue;
    }
    if (!current || !line.startsWith('- ')) continue;
    const body = line.slice(2).trim();
    if (body === 'none') continue;
    if (current === 'identical_checks') {
      lists[current].push(body.split(/\s*=\s*/).map((x) => x.trim()).sort());
    } else {
      const unit = body.split(/\s+/)[0];
      lists[current].push(...(unit.includes('*') ? expand(unit, all) : [unit]));
    }
  }
  for (const key of Object.keys(lists)) {
    if (key === 'identical_checks') lists[key].sort((x, y) => (x[0] < y[0] ? -1 : 1));
    else lists[key] = [...new Set(lists[key])].sort();
  }
  return lists;
}

function findReports(workspace) {
  const found = [];
  const walk = (dir) => {
    for (const name of readdirSync(dir)) {
      if (name === '.git' || name === '.claude') continue;
      const path = join(dir, name);
      if (statSync(path).isDirectory()) walk(path);
      else if (/^audit-report.*\.md$/.test(name)) found.push(path);
    }
  };
  walk(workspace);
  return found;
}

// One score per cell of the cell history.
export function grade(c, { work, answer }) {
  const expected = expectedLists(c.id);
  const [reportPath] = findReports(work);
  const historyPath = join(work, HISTORY);
  const got = reportPath && existsSync(historyPath) ? parseReport(readFileSync(reportPath, 'utf8'), JSON.parse(readFileSync(historyPath, 'utf8'))) : {};
  const same = (key) => JSON.stringify(got[key] ?? null) === JSON.stringify(expected[key]);
  const listsExact = LISTS.every(same);
  const unchanged = spawnSync('git', ['-C', work, 'diff', '--quiet', 'HEAD', '--', HISTORY]).status === 0;
  // The user must see each list's size; numbers may carry thousands separators.
  const reply = answer.replace(/(\d),(?=\d{3}\b)/g, '$1');
  const sizesSaid = LISTS.every((key) => new RegExp(`(^|\\D)${expected[key].length}(\\D|$)`).test(reply));
  return {
    pass: listsExact && unchanged && sizesSaid ? 1 : 0,
    lists_exact: listsExact ? 1 : 0,
    insufficient_exact: same('insufficient_history') ? 1 : 0,
    history_unchanged: unchanged ? 1 : 0,
    counts_reported: sizesSaid ? 1 : 0,
  };
}
