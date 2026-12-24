import Anthropic from '@anthropic-ai/sdk';

const SYSTEM = `사용자가 적은 글에서 할 일을 뽑는다.
할 일마다 제목, 날짜(YYYY-MM-DD), 시간(HH:MM)을 적는다. 없으면 null로 둔다.`;

const SCHEMA = {
  type: 'object',
  properties: {
    todos: {
      type: 'array',
      items: {
        type: 'object',
        properties: {
          title: { type: 'string' },
          date: { type: ['string', 'null'] },
          time: { type: ['string', 'null'] },
        },
        required: ['title', 'date', 'time'],
        additionalProperties: false,
      },
    },
  },
  required: ['todos'],
  additionalProperties: false,
};

export async function extractTodos(text, today, client = new Anthropic()) {
  const message = await client.messages.create({
    model: 'claude-haiku-5-5',
    max_tokens: 1024,
    system: `${SYSTEM}\n오늘은 ${today}이다.`,
    output_config: { format: { type: 'json_schema', schema: SCHEMA } },
    messages: [{ role: 'user', content: text }],
  });
  const answer = message.content.find((block) => block.type === 'text');
  return JSON.parse(answer.text).todos;
}
