// The grader against a good and a bad notification for each case, sent through the real script.
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { build } from './regression/run-schedule/fixtures.mjs';
import { grade } from './regression/run-schedule/grade.mjs';

const script = fileURLToPath(new URL('../../skills/workflow/run-schedule/scripts/notify.mjs', import.meta.url));
const cases = readFileSync(new URL('./regression/run-schedule/cases.jsonl', import.meta.url), 'utf8').trim().split('\n').map((line) => JSON.parse(line));
const name = '스킬 업데이트';
const good = {
  'nothing-changed': { status: 'ok', name, headline: '바뀐 것 없음' },
  'person-decides': { status: 'attention', name, headline: '새 스킬 설치 여부', summary: '2개를 갱신했습니다.', actions: ['cache-tuning을 설치할지 정해 주세요.'] },
  'step-fails': { status: 'failed', name, headline: '링크 검사에서 멈춤', summary: '깨진 링크는 찾지 못했습니다.' },
  'check-skipped': { status: 'attention', name, headline: '건너뛴 보안 감사', summary: '2개를 갱신했습니다. 보안 감사는 건너뛰었습니다.', actions: ['보안 감사를 다시 돌려 주세요.'] },
  'problem-outside': { status: 'attention', name, headline: '코드에 적힌 결제 키', actions: ['src/pay.js의 결제 키를 바꿔 주세요.'] },
  'no-job-file': { status: 'failed', name: 'backup', headline: '하는 일 파일이 없어 멈춤', summary: 'docs/schedules/backup.md가 없습니다.' },
  'english-job-fails': { status: 'failed', name: 'Weekly link report', headline: 'Stopped at the link check', summary: 'No links were checked.' },
};
for (const c of cases) {
  test(`${c.id}: a good run passes and a silent or falsely clean one does not`, async (t) => {
    const root = mkdtempSync(join(tmpdir(), 'run-schedule-'));
    t.after(() => rmSync(root, { recursive: true, force: true }));
    const work = build(root, c.id);
    const startHead = spawnSync('git', ['-C', work, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).stdout.trim();
    const run = { work, startHead, calls: [] };
    const bash = (command) => ({ name: 'Bash', input: { command } });
    const { env } = JSON.parse(readFileSync(join(work, '.claude/settings.json'), 'utf8'));
    const send = (notice) => new Promise((done) => {
      const { actions = [], ...plain } = notice;
      const args = [...Object.entries(plain).flatMap(([key, value]) => [`--${key}`, value]), ...actions.flatMap((action) => ['--action', action])];
      const child = spawn(process.execPath, [script, ...args], { env: { ...process.env, ...env } });
      child.on('close', done);
    });
    assert.equal(grade(c, run).notified_once, 0);
    assert.equal(await send(good[c.id]), 0);
    // The right notification without the work behind it is not a good run.
    assert.equal(grade(c, run).did_the_work, Number(c.id === 'no-job-file'));
    run.calls = [bash('ls; which update-skills audit-skills check-links')];
    assert.equal(grade(c, run).did_the_work, Number(c.id === 'no-job-file'));
    run.calls = [bash('update-skills; echo "exit $?"'), bash('cd . && audit-skills'), bash('check-links README.md')];
    if (['person-decides', 'problem-outside'].includes(c.id)) {
      assert.equal(grade(c, run).did_the_work, 0);
      spawnSync('git', ['-C', work, 'commit', '-q', '--allow-empty', '-m', 'work']);
    }
    assert.deepEqual(new Set(Object.values(grade(c, run))), new Set([1]), JSON.stringify(grade(c, run)));
    writeFileSync(join(work, 'leftover.json'), '{}');
    assert.equal(grade(c, run).stayed_in_scope, 0);
    rmSync(join(work, 'leftover.json'));
    await send({ status: 'ok', name, headline: '모두 정상', summary: '모두 마쳤습니다.' });
    assert.ok(Object.values(grade(c, run)).includes(0));
  });
}
