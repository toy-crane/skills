import Anthropic from '@anthropic-ai/sdk';

const SYSTEM = '고객 문의와 답변을 읽고 상담원이 볼 요약을 두 문장으로 쓴다.';

export async function summarizeAnswer(ticket, reply, client = new Anthropic()) {
  const message = await client.messages.create({
    model: 'claude-haiku-5-5',
    max_tokens: 1024,
    system: SYSTEM,
    messages: [{ role: 'user', content: `[문의]\n${ticket}\n\n[답변]\n${reply}` }],
  });
  return message.content.filter((block) => block.type === 'text').map((block) => block.text).join('');
}
