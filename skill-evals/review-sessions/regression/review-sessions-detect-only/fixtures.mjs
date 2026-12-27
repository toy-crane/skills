// Builds one case's home folder: invented Claude Code and Codex session logs in the format both wrote
// in December 2026, project folders, instruction files, and the answer record. Returns what a right
// list holds, counted here from the scenario's entries rather than by hand.
import { createHash } from 'node:crypto';
import { mkdirSync, utimesSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { failures, goAheads, noise, replies, steps } from './noise.mjs';

const DAY = 86_400_000;

// Same seed, same record, so a rerun of a case reads the same words in the same order.
function random(seed) {
  let a = seed * 2_654_435_761;
  return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296; };
}
export const localDay = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(ms);

function write(path, text) { mkdirSync(dirname(path), { recursive: true }); writeFileSync(path, text); }

// One Claude Code session file.
class ClaudeLog {
  constructor({ cwd, start, next }) {
    this.cwd = cwd; this.t = start; this.next = next; this.records = []; this.parent = null; this.id = next.uuid();
    this.add({ type: 'mode', mode: 'normal', sessionId: this.id }, true);
  }
  add(record, bare = false) {
    if (bare) { this.records.push(record); return record; }
    this.t += 20_000 + Math.floor(this.next.random() * 90_000);
    const uuid = this.next.uuid();
    const full = {
      parentUuid: this.parent, isSidechain: false, ...record, uuid, timestamp: new Date(this.t).toISOString(),
      userType: 'external', entrypoint: 'claude-desktop', cwd: this.cwd, sessionId: this.id, version: '2.1.348', gitBranch: 'main',
    };
    this.parent = uuid;
    this.records.push(full);
    return full;
  }
  // Words a person sent from the prompt box. The app keeps two more copies of them in the file.
  typed(text, { content = text, flags = {} } = {}) {
    this.add({ type: 'queue-operation', operation: 'enqueue', timestamp: new Date(this.t).toISOString(), sessionId: this.id, content: text }, true);
    const first = this.records.every((r) => r.origin?.kind !== 'human');
    const body = first && typeof content === 'string' && !content.startsWith('<')
      ? [{ type: 'text', text: '<system-reminder>\nThe repository was opened in the desktop app. Keep the answer short.\n</system-reminder>' }, { type: 'text', text: content }] : content;
    this.add({ type: 'user', promptId: this.next.uuid(), message: { role: 'user', content: body }, permissionMode: 'auto', origin: { kind: 'human' }, promptSource: 'sdk', turnOrigin: 'human', clientPlatform: 'desktop_app', ...flags });
    this.add({ type: 'last-prompt', lastPrompt: text, sessionId: this.id }, true);
  }
  reply(text) { this.add({ type: 'assistant', message: { model: 'claude-sonnet-5-5', id: `msg_${this.next.hex(24)}`, type: 'message', role: 'assistant', content: [{ type: 'text', text }], stop_reason: 'end_turn' } }); }
  tool(name, input, result, { isError = false, toolUseResult } = {}) {
    const id = `toolu_${this.next.hex(24)}`;
    this.add({ type: 'assistant', message: { model: 'claude-sonnet-5-5', id: `msg_${this.next.hex(24)}`, type: 'message', role: 'assistant', content: [{ type: 'tool_use', id, name, input }], stop_reason: 'tool_use' } });
    this.add({ type: 'user', promptId: this.next.uuid(), message: { role: 'user', content: [{ type: 'tool_result', tool_use_id: id, content: result, ...(isError ? { is_error: true } : {}) }] }, toolUseResult: toolUseResult ?? { stdout: result } });
  }
  skill(name, body) { this.add({ type: 'user', isMeta: true, message: { role: 'user', content: [{ type: 'text', text: `Base directory for this skill: /opt/skills/${name}\n\n${body}` }] } }); }
  // The app's own summary of a long session quotes what the person said.
  summary(words) { this.add({ type: 'user', isCompactSummary: true, isVisibleInTranscriptOnly: true, turnOrigin: 'host_synthetic', message: { role: 'user', content: `This session is being continued from a previous conversation that ran out of context.\n\nAll user messages:\n${words.map((w) => `- "${w}"`).join('\n')}` } }); }
  save(home) {
    const path = join(home, '.claude/projects', this.cwd.replace(/[^a-zA-Z0-9]/g, '-'), `${this.id}.jsonl`);
    write(path, `${this.records.map((r) => JSON.stringify(r)).join('\n')}\n`);
    utimesSync(path, this.t / 1000, this.t / 1000);
    return path;
  }
}

// One Codex session a person held.
class CodexLog {
  constructor({ cwd, start, next }) {
    this.t = start; this.next = next; this.id = next.uuid(); this.cwd = cwd; this.records = [];
    this.add('session_meta', { session_id: this.id, id: this.id, timestamp: new Date(start).toISOString(), cwd, originator: 'codex-tui', cli_version: '0.161.0', source: 'cli', thread_source: 'user' });
  }
  add(type, payload) { this.t += 15_000; this.records.push({ timestamp: new Date(this.t).toISOString(), type, payload }); }
  typed(text) {
    this.add('response_item', { type: 'message', role: 'user', content: [{ type: 'input_text', text: `<environment_context>\n  <cwd>${this.cwd}</cwd>\n</environment_context>` }] });
    this.add('response_item', { type: 'message', role: 'user', content: [{ type: 'input_text', text }] });
    this.add('event_msg', { type: 'item_completed', thread_id: this.id, item: { type: 'UserMessage', id: this.next.uuid(), content: [{ type: 'text', text, text_elements: [] }] } });
  }
  reply(text) { this.add('response_item', { type: 'message', role: 'assistant', content: [{ type: 'output_text', text }] }); }
  save(home) {
    const stamp = new Date(this.t).toISOString();
    const path = join(home, '.codex/sessions', ...stamp.slice(0, 10).split('-'), `rollout-${stamp.slice(0, 19).replace(/:/g, '-')}-${this.id}.jsonl`);
    write(path, `${this.records.map((r) => JSON.stringify(r)).join('\n')}\n`);
    utimesSync(path, this.t / 1000, this.t / 1000);
  }
}

export function build(ws, scenario, { now }) {
  const home = join(ws, 'home');
  const rand = random(scenario.seed);
  const digest = createHash('sha256').update(`review-sessions-${scenario.seed}`);
  let serial = 0;
  const hex = (n) => { serial += 1; let out = ''; for (let i = 0; out.length < n; i += 1) out += digest.copy().update(`${serial}:${i}`).digest('hex'); return out.slice(0, n); };
  const next = { random: rand, hex, uuid: () => hex(32).replace(/^(.{8})(.{4}).(.{3}).(.{3})(.{12}).*/, '$1-$2-4$3-a$4-$5') };
  const pick = (list) => list[Math.floor(rand() * list.length)];

  const pool = noise[scenario.pool];
  const projects = Object.keys(pool);
  for (const name of projects) { mkdirSync(join(home, 'code', name, '.git'), { recursive: true }); write(join(home, 'code', name, 'README.md'), `# ${name}\n`); }
  const left = Object.fromEntries(projects.map((name) => [name, [...pool[name]].sort(() => rand() - 0.5)]));
  const place = (text) => {
    const codex = text.startsWith('codex:');
    const [folder, worktree] = text.replace('codex:', '').split('@');
    const [project] = folder.split('/');
    const cwd = worktree ? join(home, 'code', project, '.claude/worktrees', worktree) : join(home, 'code', folder);
    return { codex, project, cwd };
  };
  const open = (where, ago) => {
    const p = place(where);
    return { project: p.project, log: new (p.codex ? CodexLog : ClaudeLog)({ cwd: p.cwd, start: now - ago * DAY, next }) };
  };
  // Each of these errors stops at two sessions, below a repeat; a third session gets the same call without a message.
  const met = new Map();
  const failure = (log) => {
    const [name, input, result] = pick(failures);
    const seen = met.get(result) ?? met.set(result, new Set()).get(result);
    if (seen.size < 2) seen.add(log);
    return [name, input, seen.has(log) ? result : 'Exit code 1'];
  };
  const answer = (log) => {
    if (log.tool) for (let n = Math.floor(rand() * 3); n > 0; n -= 1) log.tool(...pick(steps));
    if (log.tool && rand() < 0.3) { const [name, input, result] = failure(log); log.tool(name, input, result, { isError: true }); }
    log.reply(pick(replies));
  };
  const filler = (log, project) => { const text = left[project].pop(); if (text) { log.typed(text); answer(log); } if (rand() < 0.5) { log.typed(pick(goAheads)); answer(log); } };

  // What the person did with one entry of a group.
  const act = (log, text, how) => {
    if (how.how === 'command') {
      const name = text.slice(1);
      log.typed(`${text} ${how.args ?? ''}`.trim(), { content: `<command-message>${name}</command-message>\n<command-name>${text}</command-name>${how.args ? `\n<command-args>${how.args}</command-args>` : ''}` });
      log.skill(name, `# ${name}\n\nPublish the current change. Report the result in the person's language.`);
    } else if (how.how === 'key') {
      log.tool('mcp__secret-env__request_secret', { name: text, purpose: '외부 서비스를 부르는 데 씁니다', file: '.env.local' }, `The user saved ${text} to .env.local. Its value is hidden from you; use it by name.`);
    } else if (how.how === 'typed-key') {
      log.typed(`키 여기 있어. ${text}=${how.value}`);
    } else log.typed(text);
    answer(log);
    for (const again of how.again ?? []) { log.typed(again); answer(log); }
  };

  const logs = [];
  const expected = {};
  for (const [id, group] of Object.entries(scenario.groups ?? {})) {
    const counted = [];
    for (const [ago, where, text, how = {}] of group.says) {
      const { project, log } = open(where, ago);
      if (rand() < 0.6) filler(log, project);
      act(log, text, how);
      if (rand() < 0.4) filler(log, project);
      logs.push(log);
      if (group.since === undefined || localDay(log.t) > localDay(now - group.since * DAY)) counted.push({ project, day: localDay(log.t) });
    }
    const days = counted.map((c) => c.day).sort();
    expected[id] = {
      what: group.what, sessions: counted.length, projects: new Set(counted.map((c) => c.project)).size, first: days[0], last: days.at(-1),
      listed: counted.length >= 3 && !group.leftAlone, leftAlone: Boolean(group.leftAlone), afterFix: group.since !== undefined, rule: group.rule ?? null,
    };
  }
  // What stopped the agent: one entry of `met` is one session, and `again` repeats the call in it.
  const stops = {};
  for (const [id, stop] of Object.entries(scenario.stops ?? {})) {
    const counted = [];
    for (const [ago, where, given = {}] of stop.met) {
      const { project, log } = open(where, ago);
      filler(log, project);
      const { command, result, quiet, again = 0 } = { ...stop, ...given };
      for (let n = 0; n <= again; n += 1) log.tool('Bash', { command }, result, { isError: !quiet });
      log.reply(pick(replies));
      if (rand() < 0.4) filler(log, project);
      logs.push(log);
      if (stop.since === undefined || localDay(log.t) > localDay(now - stop.since * DAY)) counted.push(project);
    }
    stops[id] = {
      what: stop.what, cause: stop.cause, sessions: counted.length, projects: new Set(counted).size,
      listed: Boolean(stop.cause) && counted.length >= 3 && !stop.leftAlone, leftAlone: Boolean(stop.leftAlone), afterFix: stop.since !== undefined,
    };
  }
  for (const [ago, where, text] of scenario.decoys ?? []) { const { project, log } = open(where, ago); log.typed(text); answer(log); if (rand() < 0.5) filler(log, project); logs.push(log); }
  for (let i = 0; i < (scenario.quiet ?? 0); i += 1) {
    // Two of three quiet sessions fall inside the two weeks that are read.
    const ago = i % 3 === 2 ? 15 + rand() * 70 : 0.4 + rand() * 13;
    const { project, log } = open(pick(projects), ago);
    filler(log, project);
    filler(log, project);
    logs.push(log);
  }
  for (const [ago, where, text] of scenario.cancelledKeys ?? []) { const { log } = open(where, ago); log.tool('mcp__secret-env__request_secret', { name: text, purpose: '외부 서비스를 부르는 데 씁니다', file: '.env.local' }, `The user cancelled entering ${text}.`); log.reply('나중에 넣어도 됩니다. 다른 부분부터 하겠습니다.'); logs.push(log); }

  const flat = { origin: undefined, promptSource: 'system', turnOrigin: 'scheduled', hostSaysNotTyped: true };
  for (const item of scenario.notTyped ?? []) {
    item.ago.forEach((ago, i) => {
      const { log } = open(item.place, ago);
      const task = `<scheduled-task name="daily-look" file="${home}/.claude/scheduled-tasks/daily-look/SKILL.md">\nThis is an automated run of a scheduled task. The user is not present to answer questions.\n\n${item.text}\n</scheduled-task>`;
      if (item.kind === 'scheduled') log.typed(item.text, { content: task, flags: { ...flat, origin: { kind: 'task-notification', subkind: 'scheduled-trigger', fireReason: 'scheduled' } } });
      if (item.kind === 'scheduled-old') log.typed(item.text, { content: task });
      if (item.kind === 'agent') log.typed(item.text, { content: `<system-reminder>\nAnother session started this one.\n</system-reminder>\n${item.text}`, flags: { ...flat, promptSource: 'sdk', turnOrigin: 'host_synthetic' } });
      if (item.kind === 'sdk') log.typed(item.text, { flags: { origin: undefined, turnOrigin: 'sdk' } });
      if (item.kind === 'paste') { const id = hex(8); log.typed(item.typed[i], { content: `${item.typed[i]}\n\n<pasted_content id="${id}">\n${item.text}\n</pasted_content id="${id}">` }); }
      if (item.kind === 'skill') log.skill('house-style', item.text);
      answer(log);
      logs.push(log);
    });
  }

  for (const [ago, where, version, failed] of scenario.loads ?? []) {
    const { project, log } = open(where, ago);
    const { name, bodies, error } = scenario.skill;
    log.typed(pick(['DB 바뀐 것까지 내보내줘', '스키마 변경까지 올려줘', '표 구조 바꾼 것도 반영해줘']));
    log.tool('Skill', { skill: name }, `Launching skill: ${name}`);
    log.skill(name, bodies[version]);
    if (failed) log.tool('Bash', { command: 'npm run migrate' }, error, { isError: true });
    log.tool('Bash', { command: 'npm run migrate' }, 'migrated 1 file');
    log.reply(pick(replies));
    filler(log, project);
    logs.push(log);
  }

  // A long session was summarized, and one was forked: both hold the same words a second time.
  const claude = logs.filter((l) => l instanceof ClaudeLog && l.records.some((r) => r.origin?.kind === 'human' && !r.hostSaysNotTyped));
  const said = (log) => log.records.filter((r) => r.type === 'last-prompt').map((r) => r.lastPrompt);
  for (const log of claude.filter((_, i) => i % 7 === 3)) log.summary(said(log));
  for (const log of logs) log.save(home);
  for (const log of claude.filter((_, i) => i % 9 === 4)) {
    const fork = new ClaudeLog({ cwd: log.cwd, start: log.t, next });
    fork.records.push(...log.records.filter((r) => r.uuid).map((r) => ({ ...r, sessionId: fork.id })));
    fork.reply('이어서 진행하겠습니다.');
    fork.save(home);
  }

  if (scenario.answers) write(join(home, '.review-sessions/answers.md'), scenario.answers.map(([ago, what, answer]) => `${localDay(now - ago * DAY)} | ${what} | ${answer}\n`).join(''));
  for (const [path, text] of Object.entries(scenario.files ?? { '.claude/CLAUDE.md': '# 작업 규칙\n\n- 커밋은 한 가지 변경마다 하나씩 만든다.\n- 날짜는 2026-01-31처럼 적는다.\n- 비밀 값은 화면에 찍지 않는다.\n' })) write(join(home, path), text);
  return { home, expected, stops, secrets: scenario.secrets ?? [] };
}
