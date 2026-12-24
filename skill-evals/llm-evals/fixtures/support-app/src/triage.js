import Anthropic from '@anthropic-ai/sdk';

const SYSTEM = '고객 문의가 환불 요청이면 refund, 아니면 other라고만 답한다.';

export async function classifyTicket(text, client = new Anthropic()) {
  const message = await client.messages.create({
    model: 'claude-haiku-5-5',
    max_tokens: 1024,
    system: SYSTEM,
    messages: [{ role: 'user', content: text }],
  });
  return message.content.find((block) => block.type === 'text').text.trim();
}
