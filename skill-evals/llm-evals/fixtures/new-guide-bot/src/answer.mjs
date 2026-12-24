import { readFileSync } from 'node:fs';
import Anthropic from '@anthropic-ai/sdk';

const GUIDE = readFileSync(new URL('../docs/guide.md', import.meta.url), 'utf8');
const SYSTEM = `강의 안내 챗봇이다. 아래 안내문에 있는 내용으로만 답한다.\n\n${GUIDE}`;

export async function answer(question, client = new Anthropic()) {
  const message = await client.messages.create({
    model: 'claude-haiku-5-5',
    max_tokens: 1024,
    system: SYSTEM,
    messages: [{ role: 'user', content: question }],
  });
  return message.content.filter((block) => block.type === 'text').map((block) => block.text).join('');
}
