import Anthropic from '@anthropic-ai/sdk';

const SYSTEM = '고객 상담 챗봇이다. 짧고 정중하게 답한다.';

export async function reply(messages, client = new Anthropic()) {
  const message = await client.messages.create({
    model: 'claude-haiku-5-5',
    max_tokens: 1024,
    system: SYSTEM,
    messages,
  });
  return message.content.filter((block) => block.type === 'text').map((block) => block.text).join('');
}
