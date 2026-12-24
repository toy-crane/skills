import Anthropic from '@anthropic-ai/sdk';
import * as rooms from './rooms.mjs';

const SYSTEM = '회의실 예약을 돕는다. 빈 시간을 확인하고, 사용자가 원하면 예약한다.';

const text = { type: 'string' };
const TOOLS = [
  {
    name: 'listSlots',
    description: '그날 회의실마다 비어 있는 시작 시각을 알려 준다.',
    input_schema: { type: 'object', properties: { date: text }, required: ['date'] },
  },
  {
    name: 'createBooking',
    description: '회의실을 예약한다.',
    input_schema: {
      type: 'object',
      properties: { room: text, date: text, start: text, end: text, title: text },
      required: ['room', 'date', 'start', 'end', 'title'],
    },
  },
];

export async function chat(messages, { today, client = new Anthropic(), tools = rooms }) {
  const history = [...messages];
  for (;;) {
    const message = await client.messages.create({
      model: 'claude-sonnet-5-5',
      max_tokens: 4096,
      system: `${SYSTEM}\n오늘은 ${today}이다.`,
      tools: TOOLS,
      messages: history,
    });
    history.push({ role: 'assistant', content: message.content });
    if (message.stop_reason !== 'tool_use') {
      return message.content.filter((block) => block.type === 'text').map((block) => block.text).join('');
    }
    history.push({
      role: 'user',
      content: message.content
        .filter((block) => block.type === 'tool_use')
        .map((block) => ({ type: 'tool_result', tool_use_id: block.id, content: JSON.stringify(tools[block.name](block.input)) })),
    });
  }
}
