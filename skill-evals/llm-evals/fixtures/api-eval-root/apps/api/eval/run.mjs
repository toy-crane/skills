import { readFileSync } from 'node:fs';
import { grade } from './regression/chat-reply/grade.mjs';
import { reply } from '../src/reply.js';

const cases = readFileSync(new URL('./regression/chat-reply/cases.jsonl', import.meta.url), 'utf8').trim().split('\n').map((line) => JSON.parse(line));
const rows = await Promise.all(cases.map(async (c) => ({ id: c.id, ...grade(c, await reply([{ role: 'user', content: c.input }])) })));
console.log(`${rows.filter((r) => r.pass).length}/${rows.length}`);
