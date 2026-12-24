import Anthropic from '@anthropic-ai/sdk';

const SYSTEM = '온라인 강의 강사를 대신해 수강평에 다는 답글 초안을 쓴다. 정중하고 따뜻하게 쓴다.';

export async function draftReply(review, client = new Anthropic()) {
  const message = await client.messages.create({
    model: 'claude-haiku-5-5',
    max_tokens: 1024,
    system: SYSTEM,
    messages: [{ role: 'user', content: review }],
  });
  return message.content.filter((block) => block.type === 'text').map((block) => block.text).join('');
}
