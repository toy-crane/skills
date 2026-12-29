// The rules of skills/workflow/run-schedule/scripts/notify.mjs, against a local server that stands in for Slack.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath } from 'node:url';

const script = fileURLToPath(new URL('../../skills/workflow/run-schedule/scripts/notify.mjs', import.meta.url));

const folder = mkdtempSync(join(tmpdir(), 'notify-'));
after(() => rmSync(folder, { recursive: true, force: true }));
let files = 0;
function toArgs({ actions = [], links = [], blocks, ...plain }) {
  const args = Object.entries(plain).flatMap(([key, value]) => [`--${key}`, value]);
  for (const action of actions) args.push('--action', action);
  for (const link of links) args.push('--link', link);
  if (blocks) {
    const file = join(folder, `${files += 1}.json`);
    writeFileSync(file, typeof blocks === 'string' ? blocks : JSON.stringify(blocks));
    args.push('--blocks', file);
  }
  return args;
}

async function notify(notice, { args = [], url, session, reply = [200, 'ok'] } = {}) {
  const sent = [];
  const server = createServer((req, res) => {
    let body = '';
    req.on('data', (chunk) => { body += chunk; });
    req.on('end', () => {
      sent.push(JSON.parse(body));
      if (reply === 'hang up') return req.socket.destroy();
      res.writeHead(reply[0], reply[2]).end(reply[1]);
    });
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  const address = url === undefined ? `http://127.0.0.1:${server.address().port}/services/T0/B0/hidden-token` : url;
  const env = { ...process.env, SCHEDULE_SLACK_WEBHOOK_URL: address };
  if (address === null) delete env.SCHEDULE_SLACK_WEBHOOK_URL;
  // These tests may themselves run in a cloud session.
  delete env.CLAUDE_CODE_REMOTE_SESSION_ID;
  if (session !== undefined) env.CLAUDE_CODE_REMOTE_SESSION_ID = session;
  const child = spawn(process.execPath, [script, ...toArgs(notice), ...args], { env });
  let output = '';
  child.stdout.on('data', (chunk) => { output += chunk; });
  child.stderr.on('data', (chunk) => { output += chunk; });
  const code = await new Promise((done) => child.on('close', done));
  server.close();
  return { code, output, sent };
}
const title = (message) => message.blocks[0].text.text;
const texts = (message) => message.blocks.slice(1).flatMap((b) => [b.text?.text, ...(b.elements ?? []).map((e) => e.text)]).filter(Boolean);

const quiet = { status: 'ok', name: '스킬 업데이트', headline: '바뀐 것 없음' };
const attention = {
  status: 'attention', name: '스킬 업데이트', headline: '새 스킬 설치 여부',
  summary: '18개를 갱신하고 1개를 새로 설치해 머지했습니다.',
  actions: ['새로 나온 외부 스킬을 설치할지 정해 주세요.', 'PR 12를 머지할지 봐 주세요.'],
  links: ['PR 11=https://example.com/pull/11', '실행 기록=https://example.com/run?a=1&b=2'],
};
const failed = { status: 'failed', name: '문서 최신화', headline: '링크 검사에서 멈춤', summary: '링크 검사와 머지는 하지 못했습니다.' };

test('a day with nothing changed is one line, also in the push notification', async () => {
  const { code, sent } = await notify(quiet);
  assert.equal(code, 0);
  assert.equal(sent.length, 1);
  assert.equal(title(sent[0]), '✅ 스킬 업데이트 · 바뀐 것 없음');
  assert.equal(sent[0].text, '✅ 스킬 업데이트 · 바뀐 것 없음');
  assert.equal(sent[0].blocks.length, 1);
});

test('a run with things to check names the first and counts the rest', async () => {
  const { sent } = await notify(attention);
  assert.equal(title(sent[0]), '⚠️ 스킬 업데이트 · 새 스킬 설치 여부 외 1개');
  assert.deepEqual(texts(sent[0]), [
    '18개를 갱신하고 1개를 새로 설치해 머지했습니다.',
    '*확인할 것*\n• 새로 나온 외부 스킬을 설치할지 정해 주세요.\n• PR 12를 머지할지 봐 주세요.',
    '<https://example.com/pull/11|PR 11> · <https://example.com/run?a=1&amp;b=2|실행 기록>',
  ]);
  const one = await notify({ ...attention, actions: attention.actions.slice(0, 1) });
  assert.equal(title(one.sent[0]), '⚠️ 스킬 업데이트 · 새 스킬 설치 여부');
});

test('a failed run says where it stopped and what was not done', async () => {
  const { sent } = await notify({ ...failed, actions: ['로그인을 다시 해 주세요.', '다시 돌려 주세요.'] });
  assert.equal(title(sent[0]), '❌ 문서 최신화 · 링크 검사에서 멈춤');
  assert.match(texts(sent[0]).join('\n'), /하지 못했습니다[^]*로그인을 다시/);
});

test('fixed words follow the language of the notice', async () => {
  const { sent } = await notify({ status: 'attention', name: 'Skill update', headline: 'Install the new skill?', actions: ['Decide on the new skill.', 'Review PR 12.'] });
  assert.equal(title(sent[0]), '⚠️ Skill update · Install the new skill? (+1 more)');
  assert.match(texts(sent[0])[0], /^\*To check\*\n/);
});

for (const [why, notice, says] of [
  ['attention without anything to check', { ...attention, actions: [] }, /--action/],
  ['ok with something to check', { ...quiet, actions: ['정해 주세요.'] }, /--action/],
  ['failed without the step it stopped at', { ...failed, headline: ' ' }, /headline/],
  ['failed without what was not done', { ...failed, summary: '' }, /summary/],
  ['no name', { ...quiet, name: '' }, /name/],
  ['an unknown status', { ...quiet, status: 'done' }, /status/],
  ['an option it does not know', { ...quiet, detail: '정해 주세요.' }, /detail/],
  ['a link without an address', { ...quiet, links: ['PR 1'] }, /--link/],
  ['a file of blocks that is not JSON', { ...quiet, blocks: '[{' }, /--blocks/],
]) {
  test(`${why} is not sent, and the reason is given`, async () => {
    const { code, output, sent } = await notify(notice);
    assert.equal(code, 2);
    assert.match(output, says);
    assert.equal(sent.length, 0);
  });
}

test('blocks of the job sit between the summary and what to check', async () => {
  const own = { type: 'table', rows: [[{ type: 'raw_text', text: 'A' }]] };
  const { sent } = await notify({ ...attention, blocks: [own] });
  assert.deepEqual(sent[0].blocks[2], own);
  assert.equal(title(sent[0]), '⚠️ 스킬 업데이트 · 새 스킬 설치 여부 외 1개');
  assert.match(sent[0].blocks[3].text.text, /^\*확인할 것\*/);
});

test('text never turns into a mention or a link', async () => {
  const { sent } = await notify({ ...attention, summary: '<!channel> A & B', actions: ['<@U123> <https://evil.example|열기>'] });
  assert.equal(texts(sent[0])[0], '&lt;!channel&gt; A &amp; B');
  assert.match(texts(sent[0])[1], /&lt;@U123&gt; &lt;https:\/\/evil\.example\|열기&gt;/);
  // Slack reads a plain @here or #general as one too, unless the text is verbatim.
  const written = sent[0].blocks.slice(1).flatMap((b) => [b.text, ...(b.elements ?? [])]).filter(Boolean);
  assert.ok(written.every((t) => t.verbatim === true));
});

test('text over what Slack takes is cut and marked, and no item to check goes missing silently', async () => {
  const actions = Array.from({ length: 60 }, (_, i) => `${i + 1}번 ${'&'.repeat(400)}`);
  const blocks = Array.from({ length: 70 }, () => ({ type: 'divider' }));
  const { code, sent } = await notify({ ...attention, headline: '가'.repeat(300), summary: '나'.repeat(9000), actions, blocks });
  assert.equal(code, 0);
  const [message] = sent;
  assert.ok(message.blocks.length <= 50, `${message.blocks.length} blocks`);
  assert.ok(title(message).length <= 150, `${title(message).length} characters in the title`);
  assert.match(title(message), /… 외 59개$/);
  for (const b of message.blocks) assert.ok((b.text?.text.length ?? 0) <= 3000, `${b.text?.text.length} characters in a block`);
  assert.match(texts(message)[0], /… \(줄임\)$/);
  const all = texts(message).join('\n');
  const shown = all.match(/^• \d+번/gm).length;
  assert.ok(shown > 0);
  assert.match(all, new RegExp(`외 ${60 - shown}개는 여기에 다 싣지 못했습니다`));
  assert.match(all, /일부 내용을 싣지 못했습니다/);
});

test('--print shows the message and sends nothing, with or without an address', async () => {
  const { code, output, sent } = await notify(attention, { args: ['--print'], url: null });
  assert.equal(code, 0);
  assert.equal(title(JSON.parse(output)), '⚠️ 스킬 업데이트 · 새 스킬 설치 여부 외 1개');
  assert.equal(sent.length, 0);
});

test('without an address it fails and names the variable', async () => {
  const { code, output } = await notify(quiet, { url: null });
  assert.equal(code, 1);
  assert.match(output, /SCHEDULE_SLACK_WEBHOOK_URL/);
});

test('a refusal fails with Slack\'s reason, once, without the address', async () => {
  const { code, output, sent } = await notify(quiet, { reply: [404, 'no_service'] });
  assert.equal(code, 1);
  assert.match(output, /404[^]*no_service/);
  assert.doesNotMatch(output, /hidden-token|127\.0\.0\.1/);
  assert.equal(sent.length, 1);
});

test('a dropped connection fails, says it may have arrived, and is not sent again', async () => {
  const { code, output, sent } = await notify(quiet, { reply: 'hang up' });
  assert.equal(code, 1);
  assert.match(output, /may have arrived/);
  assert.doesNotMatch(output, /hidden-token|127\.0\.0\.1/);
  assert.equal(sent.length, 1);
});

test('a broken address is not printed', async () => {
  const { code, output } = await notify(quiet, { url: 'hooks.slack.com/services/hidden-token' });
  assert.equal(code, 1);
  assert.doesNotMatch(output, /hidden-token/);
});

test('an address that is not a webhook does not count as sent', async () => {
  for (const reply of [[200, '<html>'], [302, '', { Location: 'https://example.com/' }]]) {
    const { code, output } = await notify(quiet, { reply });
    assert.equal(code, 1);
    assert.doesNotMatch(output, /Sent to Slack/);
  }
});

test('a message Slack cannot read asks for a correction', async () => {
  const { code, output } = await notify({ ...quiet, blocks: [null] }, { reply: [400, 'invalid_blocks'] });
  assert.equal(code, 2);
  assert.match(output, /invalid_blocks/);
});

test('a link too long for Slack is left out with a mark, and the others stay', async () => {
  const { sent } = await notify({ ...quiet, links: [`log=https://example.com/${'a'.repeat(3000)}`, 'PR 1=https://example.com/1'] });
  assert.deepEqual(texts(sent[0]), ['<https://example.com/1|PR 1> · 일부 내용을 싣지 못했습니다.']);
  const only = await notify({ ...quiet, links: [`log=https://example.com/${'a'.repeat(3000)}`] });
  assert.deepEqual(texts(only.sent[0]), ['일부 내용을 싣지 못했습니다.']);
});

test('an answer that repeats the path of the address does not reveal it', async () => {
  const { output } = await notify(quiet, { reply: [404, `${'x'.repeat(170)} Cannot POST /services/T0/B0/hidden-token`] });
  assert.doesNotMatch(output, /services\/T0|hidden/);
});

test('a run in a Claude Code cloud session ends with a link that opens it', async () => {
  const { sent } = await notify(attention, { session: 'cse_01AbC' });
  assert.equal(texts(sent[0]).at(-1), '<https://example.com/pull/11|PR 11> · <https://example.com/run?a=1&amp;b=2|실행 기록> · <https://claude.ai/code/session_01AbC|세션 열기>');
  const alone = await notify({ status: 'ok', name: 'Skill update', headline: 'Nothing changed' }, { session: 'cse_01AbC' });
  assert.deepEqual(texts(alone.sent[0]), ['<https://claude.ai/code/session_01AbC|Open session>']);
});

test('links of the job that fill the row leave room for the session link', async () => {
  const { sent } = await notify({ ...quiet, links: [`log=https://example.com/${'a'.repeat(2840)}`, 'PR 1=https://example.com/1'] }, { session: 'cse_01AbC' });
  const [row] = texts(sent[0]);
  assert.ok(row.length <= 2900, `${row.length} characters`);
  assert.equal(row, '<https://example.com/1|PR 1> · 일부 내용을 싣지 못했습니다. · <https://claude.ai/code/session_01AbC|세션 열기>');
});

test('a session link the job already gave is not repeated', async () => {
  const { sent } = await notify({ ...quiet, links: ['실행 기록=https://claude.ai/code/session_01AbC'] }, { session: 'cse_01AbC' });
  assert.deepEqual(texts(sent[0]), ['<https://claude.ai/code/session_01AbC|실행 기록>']);
});

test('without a session id it can use, there is no session link', async () => {
  for (const session of [undefined, '', 'cse_', 'cse_01/../x', '01AbC']) {
    const { code, sent } = await notify(quiet, { session });
    assert.equal(code, 0);
    assert.equal(sent[0].blocks.length, 1);
  }
});
