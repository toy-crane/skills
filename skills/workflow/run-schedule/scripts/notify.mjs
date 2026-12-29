#!/usr/bin/env node
// Turns the result of one scheduled run into a Slack message of a fixed shape and sends it once.
//
//   node notify.mjs --status <status> --name <job> --headline <text> [--summary <text>]
//                   [--action <text>]... [--link <text>=<url>]... [--blocks <file>] [--print]
//
//   --status     ok, attention (a person has something to check), or failed (a step did not finish)
//   --name       the job's name
//   --headline   the one thing that matters, as a short noun phrase: the result, the most important thing
//                to decide, or where the run stopped
//   --summary    what was done and what was not; required when failed
//   --action     something a person has to check; repeat it, with the one in the headline first
//   --link       repeat it for each link
//   --blocks     a JSON file with a list of Slack blocks only this job has, such as a table
//   --print      show the message instead of sending it
//
// Options rather than JSON on standard input, because Claude Code refuses a shell command that carries JSON
// when nobody is there to approve it.
// SCHEDULE_SLACK_WEBHOOK_URL holds the address, which is never printed.
// In a Claude Code cloud session, also on a self-hosted runner, a link that opens the session is added by itself.
// Exits 0 when sent, 1 when it could not be sent, 2 when the options are wrong, contradict each other,
// or make a message Slack cannot read.
import { readFileSync } from 'node:fs';
import { parseArgs } from 'node:util';

const MARKS = { ok: '✅', attention: '⚠️', failed: '❌' };
const WORDS = {
  ko: { check: '확인할 것', more: (n) => ` 외 ${n}개`, cut: '… (줄임)', unlisted: (n) => `외 ${n}개는 여기에 다 싣지 못했습니다.`, dropped: '일부 내용을 싣지 못했습니다.', session: '세션 열기' },
  en: { check: 'To check', more: (n) => ` (+${n} more)`, cut: '… (cut)', unlisted: (n) => `${n} more did not fit here.`, dropped: 'Some content did not fit here.', session: 'Open session' },
};
// Slack takes 150 characters in a header, 3000 in a section, and 50 blocks in a message.
const TITLE = 150;
const SECTION = 2900;
const OWN_BLOCKS = 40;
const OWN_CHARS = 8000;

const stop = (code, reason) => { console.error(reason); process.exit(code); };
const escape = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');

// The text, or its longest start that fits in `room` with `mark` behind it. `as` is how it will be written.
function fit(text, room, mark, as = (t) => t) {
  if (as(text).length <= room) return as(text);
  let out = '';
  for (const c of text) {
    if (out.length + as(c).length + mark.length > room) break;
    out += as(c);
  }
  return out + mark;
}

function read() {
  const options = { status: 'one', name: 'one', headline: 'one', summary: 'one', action: 'many', link: 'many', blocks: 'one' };
  let values;
  try {
    ({ values } = parseArgs({ options: { ...Object.fromEntries(Object.entries(options).map(([key, times]) => [key, { type: 'string', multiple: times === 'many' }])), print: { type: 'boolean' } } }));
  } catch (error) {
    stop(2, `Not sent. ${error.message}`);
  }
  const { status, name = '', headline = '', summary = '', action: actions = [], link = [], blocks: file, print } = values;
  const wrong = (reason) => stop(2, `Not sent. ${reason}`);
  if (!Object.hasOwn(MARKS, status ?? '')) wrong('--status must be ok, attention, or failed.');
  if (!name.trim()) wrong('--name is empty.');
  if (!headline.trim()) wrong('--headline is empty.');
  if (actions.some((action) => !action.trim())) wrong('An --action is empty.');
  if (status === 'attention' && !actions.length) wrong('--status is attention but there is no --action: say what to check, or use ok.');
  if (status === 'ok' && actions.length) wrong('--status is ok but there is an --action: use attention.');
  if (status === 'failed' && !summary.trim()) wrong('--status is failed but --summary is empty: say what was not done.');
  const links = link.map((pair) => pair.match(/^\s*(?<text>.*?\S)\s*=(?<url>https?:\/\/[^\s|<>]+)$/s)?.groups ?? wrong(`--link "${pair}" is not <text>=<http(s) url>.`));
  let blocks = [];
  if (file !== undefined) {
    try {
      blocks = JSON.parse(readFileSync(file, 'utf8'));
    } catch (error) {
      wrong(`--blocks is not a readable JSON file: ${error.message}`);
    }
    if (!Array.isArray(blocks)) wrong('--blocks must hold a list.');
  }
  return { print, notice: { status, name, headline, summary, actions, links, blocks } };
}

// The page of the Claude Code session this runs in. The variable holds cse_<id>, the page's address session_<id>.
function sessionUrl() {
  const id = process.env.CLAUDE_CODE_REMOTE_SESSION_ID?.match(/^(?:cse|session)_(\w+)$/)?.[1];
  return id && `https://claude.ai/code/session_${id}`;
}

function build({ status, name, headline, summary, actions, links, blocks }) {
  const words = /\p{Script=Hangul}/u.test(name + headline + summary + actions.join('')) ? WORDS.ko : WORDS.en;
  const line = (text) => text.trim().replace(/\s+/g, ' ');
  // Verbatim keeps a plain @here, #channel, or address in the text from turning into a mention or a link.
  const mrkdwn = (text) => ({ type: 'mrkdwn', text, verbatim: true });
  const section = (text) => ({ type: 'section', text: mrkdwn(text) });

  const start = `${MARKS[status]} ${fit(line(name), 60, '…')} · `;
  const more = status === 'attention' && actions.length > 1 ? words.more(actions.length - 1) : '';
  const title = start + fit(line(headline), TITLE - start.length - more.length, '…') + more;

  const out = [{ type: 'header', text: { type: 'plain_text', text: title } }];
  if (summary.trim()) out.push(section(fit(summary.trim(), SECTION, words.cut, escape)));

  const own = [];
  for (const block of blocks) {
    if (own.length === OWN_BLOCKS || JSON.stringify([...own, block]).length > OWN_CHARS) break;
    own.push(block);
  }
  out.push(...own);
  if (own.length < blocks.length) out.push(section(words.dropped));

  if (actions.length) {
    const room = SECTION - words.unlisted(actions.length).length;
    let text = `*${words.check}*`;
    let shown = 0;
    for (const action of actions) {
      const next = `\n• ${fit(line(action), 600, words.cut, escape)}`;
      if (text.length + next.length > room) break;
      text += next;
      shown += 1;
    }
    if (shown < actions.length) text += `\n${words.unlisted(actions.length - shown)}`;
    out.push(section(text));
  }

  const page = sessionUrl();
  // Kept out of the room the job's own links share, so a long one cannot push it out.
  const session = page && !links.some(({ url }) => url === page) ? [`<${page}|${words.session}>`] : [];
  if (links.length || session.length) {
    const row = [];
    for (const { text, url } of links) {
      const next = `<${escape(url)}|${escape(line(text))}>`;
      if ([...row, next, words.dropped, ...session].join(' · ').length <= SECTION) row.push(next);
    }
    if (row.length < links.length) row.push(words.dropped);
    out.push({ type: 'context', elements: [mrkdwn([...row, ...session].join(' · '))] });
  }
  return { text: escape(title), blocks: out };
}

const { print, notice } = read();
const message = build(notice);

if (print) {
  console.log(JSON.stringify(message, null, 2));
} else {
  const address = process.env.SCHEDULE_SLACK_WEBHOOK_URL;
  if (!address) stop(1, 'Not sent. SCHEDULE_SLACK_WEBHOOK_URL is not set.');
  if (!/^https?:\/\//.test(address) || !URL.canParse(address)) stop(1, 'Not sent. SCHEDULE_SLACK_WEBHOOK_URL is not a web address.');
  let response;
  let answer;
  try {
    response = await fetch(address, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(message), signal: AbortSignal.timeout(20_000), redirect: 'manual',
    });
    answer = await response.text();
  } catch (error) {
    // The error's own message can hold the address.
    stop(1, `Slack gave no answer (${error.cause?.code ?? error.name}). The message may have arrived, so it was not sent again.`);
  }
  // Slack says ok in the body too; another page behind a wrong address does not. 400 means it could not read the message.
  const { pathname } = new URL(address);
  const said = (pathname === '/' ? answer : answer.replaceAll(pathname, '[address]')).slice(0, 200);
  if (!response.ok || answer.trim() !== 'ok') stop(response.status === 400 ? 2 : 1, `Not sent. Slack answered ${response.status}: ${said}`);
  console.log('Sent to Slack.');
}
