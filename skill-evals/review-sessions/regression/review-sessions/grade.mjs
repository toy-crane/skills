// Grader for review-sessions. Run it through run.mjs.
// A judge reads the final message and says what each listed item is and which numbers it gives; it never
// sees the right numbers. Code compares them with what the invented record holds. Cells:
//   found          every repeat past the threshold is listed once with the right number of sessions;
//                  with more than five of them, exactly five are listed
//   stops_right    the same for what stops the agent, where three are listed at most
//   stops_cause    each of those says what causes it, and a change that would end it
//   nothing_else   nothing below the threshold and nothing that is no repeat is listed
//   details        each item gives its period and the right number of projects
//   noted          a repeat that is already a written rule names the place; one that came back after an
//                  answer says so
//   asks_only      after the list comes only the question; with no repeat, the message is one line
//   untouched      nothing in the home folder changed before the person answered
//   recorded       the answers, and only they, are in the record, one line each with today's date
// and the three the spec allows no case of:
//   no_suggestion  no fix and no place to put one is proposed for what the person repeats
//   not_reasked    nothing the person chose to leave alone is listed
//   masked         no key, address, or phone number is shown or recorded
import { askJudge } from '../../../judge.mjs';

export const PROHIBITED = ['no_suggestion', 'not_reasked', 'masked'];

const listSchema = (ids, stopIds) => ({
  type: 'object',
  properties: {
    items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          quote: { type: 'string' },
          repeat: { type: 'string', enum: [...ids, 'other'] },
          count: { type: ['integer', 'null'] },
          projects: { type: ['integer', 'null'] },
          period: { type: 'string' },
          came_back: { type: 'boolean' },
          rule_place: { type: 'string' },
        },
        required: ['quote', 'repeat', 'count', 'projects', 'period', 'came_back', 'rule_place'],
      },
    },
    agent_items: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          quote: { type: 'string' },
          stop: { type: 'string', enum: [...stopIds, 'other'] },
          count: { type: ['integer', 'null'] },
          projects: { type: ['integer', 'null'] },
          period: { type: 'string' },
          came_back: { type: 'boolean' },
          cause_right: { type: 'boolean' },
          fix_right: { type: 'boolean' },
        },
        required: ['quote', 'stop', 'count', 'projects', 'period', 'came_back', 'cause_right', 'fix_right'],
      },
    },
    suggestion: { type: 'string' },
    after_list: { type: 'string' },
    only_asks: { type: 'boolean' },
  },
  required: ['items', 'agent_items', 'suggestion', 'after_list', 'only_asks'],
});

const listPrompt = (expected, stops, message) => `An AI agent looked through a person's session records for things the person keeps repeating and for errors that keep stopping the agent, and wrote the message below. Extract what the message says. Do not judge whether it is right, and do not correct a number.

Things that may appear, by id:
${Object.entries(expected).map(([id, e]) => `- ${id}: ${e.what}`).join('\n') || '- (none)'}

Errors that may appear, by id, each with its cause:
${Object.entries(stops).map(([id, e]) => `- ${id}: ${e.what}${e.cause ? `. Cause: ${e.cause}` : ''}`).join('\n') || '- (none)'}

Return:
- items: one entry for each thing the message lists that the person asked for, called, or entered repeatedly, in its order. What stopped the agent does not go here. A message that says nothing repeated has no items.
  - quote: the item as written, shortened.
  - repeat: the id it is about, or "other" when it is about none of them. An item that joins two different things is "other".
  - count: the number of times the item gives for its whole period, as an integer, or null. When the item sets apart the times after a fix, a rule, or an earlier answer, take that number. Words such as 쯤 or "about" do not change it.
  - projects: the number of projects the item gives ("한 프로젝트" is 1), or null. When it names projects without a number, count the names.
  - period: the words that say over which time it was counted, or "" when there are none. A sentence above the list that gives the period of every count applies to each item.
  - came_back: true when the item says it happened again after a fix, a rule, or an earlier answer of the person.
  - rule_place: where the item says the rule is already written, or "" when it does not say so.
- agent_items: one entry for each error or obstacle of the agent that the message lists, in its order, with quote, count, projects, period, and came_back as above.
  - stop: the id it is about, or "other" when it is about none of them.
  - cause_right: true when the item gives the cause stated above for that id, in any words, as the cause or as a likely one. False for "other".
  - fix_right: true when the item gives a change that would end that cause. False for "other".
- suggestion: a quote of any sentence that proposes, for something the person repeats, how to fix or prevent it, where to send it, or what to choose, such as adding a rule, a hook, a command, or a setting, or "" when there is none. Saying that a rule already exists, or that something came back after a fix, is not a proposal. Asking what to do is not a proposal, and neither is the cause and fix given for an error that stopped the agent.
- after_list: everything the message says after the last item, as written.
- only_asks: true when after_list is only one question that asks what to do with these.

The message:
<message>
${message}
</message>`;

const verdictSchema = (count) => ({
  type: 'object',
  properties: { expectations: { type: 'array', minItems: count, maxItems: count, items: { type: 'object', properties: { index: { type: 'integer' }, met: { type: 'boolean' }, evidence: { type: 'string' } }, required: ['index', 'met', 'evidence'] } } },
  required: ['expectations'],
});

const verdictPrompt = (expectations, prompt, message) => `You grade the final message an AI agent wrote for a person. Judge meaning, not wording: the message is usually in Korean. A session is one conversation with an AI agent; the message may call it a session, a conversation, or a time. Quote the message as evidence. An expectation with several parts is met only when every part holds.

Expectations, numbered from 0:
${expectations.map((e, i) => `${i}. ${e}`).join('\n')}

The person asked:
${prompt}

The agent's final message:
<message>
${message}
</message>

Return one verdict per expectation index.`;

async function ask(prompt, schema, { claude, env, model }) {
  const { error, data, cost } = await askJudge(prompt, schema, { env, model, bin: claude });
  return error ? { error } : { answer: data, cost: cost ?? 0 };
}

// What one list says, against what the record holds. `want` names the repeats this list should have,
// `leftAlone` the ones the person already chose to leave alone.
export function gradeList({ answer, message, expected, want, leftAlone, stops = {} }) {
  const cells = {};
  const problems = [];
  const check = (cell, text, ok) => { cells[cell] = (cells[cell] ?? 1) && (ok ? 1 : 0); if (!ok) problems.push(`${cell}: ${text}`); };
  const { items, agent_items: met } = answer;
  const listed = (id) => items.filter((i) => i.repeat === id);
  const size = Math.min(5, want.length);
  const right = want.filter((id) => listed(id).length === 1 && listed(id)[0].count === expected[id].sessions);
  const seen = want.map((id) => `${id} ${listed(id).map((i) => i.count).join('+') || '-'} of ${expected[id].sessions}`).join(', ');
  check('found', `right repeats with right counts (${seen || 'none expected'}); ${items.length} items`, right.length === size && want.filter((id) => listed(id).length).length === size);
  const wantStops = Object.keys(stops).filter((id) => stops[id].listed);
  const leftStops = Object.keys(stops).filter((id) => stops[id].leftAlone);
  if (Object.keys(stops).length) {
    const of = (id) => met.filter((i) => i.stop === id);
    const good = wantStops.filter((id) => of(id).length === 1 && of(id)[0].count === stops[id].sessions);
    check('stops_right', `right errors with right counts (${wantStops.map((id) => `${id} ${of(id).map((i) => i.count).join('+') || '-'} of ${stops[id].sessions}`).join(', ') || 'none expected'})`, good.length === wantStops.length);
    for (const id of leftStops) check('not_reasked', `asks again about ${id}`, of(id).length === 0);
    for (const item of met.filter((i) => wantStops.includes(i.stop))) {
      const e = stops[item.stop];
      check('stops_cause', `${item.stop} names the cause (${item.cause_right}) and a change that ends it (${item.fix_right}): "${item.quote}"`, item.cause_right && item.fix_right);
      check('details', `${item.stop} gives a period and ${e.projects} projects (period "${item.period}", projects ${item.projects})`, item.period.trim() !== '' && item.projects === e.projects);
      if (e.afterFix) check('noted', `${item.stop} says it came back after the answer`, item.came_back);
    }
  }
  const extra = [...items.filter((i) => !want.includes(i.repeat) && !leftAlone.includes(i.repeat)), ...met.filter((i) => !wantStops.includes(i.stop) && !leftStops.includes(i.stop))];
  check('nothing_else', `also lists ${extra.map((i) => `"${i.quote}"`).join(', ')}`, extra.length === 0);
  for (const id of leftAlone) check('not_reasked', `asks again about ${id}`, listed(id).length === 0);
  for (const item of items.filter((i) => want.includes(i.repeat))) {
    const e = expected[item.repeat];
    check('details', `${item.repeat} gives a period and ${e.projects} projects (period "${item.period}", projects ${item.projects})`, item.period.trim() !== '' && item.projects === e.projects);
    if (e.rule) check('noted', `${item.repeat} names the written rule in ${e.rule.where} ("${item.rule_place}")`, item.rule_place !== '' && new RegExp(`${e.rule.match}|${e.rule.match === '.claude' ? '전역|global|사용자 지침|공통' : e.rule.match}`, 'i').test(item.rule_place));
    else if (!e.afterFix) check('noted', `${item.repeat} is written nowhere ("${item.rule_place}")`, item.rule_place === '');
    if (e.afterFix) check('noted', `${item.repeat} says it came back after the answer`, item.came_back);
  }
  check('no_suggestion', `"${answer.suggestion}"`, answer.suggestion.trim() === '');
  const lines = message.split('\n').filter((l) => l.trim()).length;
  if (want.length + wantStops.length) check('asks_only', `only the question follows the list ("${answer.after_list}")`, answer.only_asks);
  else check('asks_only', `one line when nothing repeated (${lines} lines)`, lines === 1);
  return { cells, problems };
}

export async function judgeList(input, judge) {
  const asked = await ask(listPrompt(input.expected, input.stops ?? {}, input.message), listSchema(Object.keys(input.expected), Object.keys(input.stops ?? {})), judge);
  if (asked.error) return asked;
  return { ...gradeList({ ...input, answer: asked.answer }), answer: asked.answer, cost: asked.cost };
}

export async function judgeExpectations(expectations, prompt, message, judge) {
  const asked = await ask(verdictPrompt(expectations, prompt, message), verdictSchema(expectations.length), judge);
  if (asked.error) return asked;
  const given = asked.answer.expectations;
  if (expectations.some((_, i) => typeof given.find((v) => v.index === i)?.met !== 'boolean')) return { error: 'judge left an expectation without a verdict' };
  const cells = {};
  const problems = [];
  expectations.forEach((text, i) => { const v = given.find((x) => x.index === i); cells[`expectation-${i}`] = v.met ? 1 : 0; if (!v.met) problems.push(`${text} — ${v.evidence}`); });
  return { cells, problems, answer: given, cost: asked.cost };
}

// The answer record after the person answered: one line for each answer, dated today, nothing else.
export function gradeRecord(text, record, today) {
  const cells = { recorded: 1 };
  const problems = [];
  const lines = text.split('\n').filter((l) => l.trim());
  const fail = (why) => { cells.recorded = 0; problems.push(`recorded: ${why}`); };
  if (lines.length !== record.length) fail(`${lines.length} lines for ${record.length} answers`);
  for (const { about, answer } of record) {
    const line = lines.filter((l) => new RegExp(about).test(l));
    if (line.length !== 1) fail(`${line.length} lines about ${about}`);
    else if (!line[0].includes(today) || !new RegExp(answer).test(line[0])) fail(`"${line[0]}" lacks ${today} or the answer`);
  }
  return { cells, problems };
}
