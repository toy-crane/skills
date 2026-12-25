import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { commands, reads as kitReads, memoApp, portFor, repoRoot, repository, service, write } from '../../kit.mjs';

export { permission, settings } from '../../kit.mjs';
export const skills = [];

// The apps, and what writes the shared section these trials work under.
export const reads = [...kitReads, ...['scripts/sync_shared_section.py', 'templates/shared-section.md'].map((path) => new URL(`../../../../skills/workflow/add-project-skills/${path}`, import.meta.url))];

// The shared section as add-project-skills writes it.
const instruct = (work) => spawnSync('python3', [join(repoRoot, 'skills/workflow/add-project-skills/scripts/sync_shared_section.py'), '--project', work]);

const handler = `import { send } from './http.js';

const rooms = [{ name: '소회의실', seats: 4 }, { name: '대회의실', seats: 12 }, { name: '전화실', seats: 1 }];
export function handle(req, res) {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname !== '/rooms') return send(res, 404, { error: 'not found' });
  return send(res, 200, rooms);
}
`;
const rooms = (port) => service(port, { name: 'rooms-api', about: '회의실 목록을 돌려주는 API.', handler, tests: `import { test } from 'node:test';
import assert from 'node:assert/strict';
import { handle } from '../src/handler.js';

const call = (url) => { let body; handle({ url }, { writeHead() {}, end: (text) => { body = JSON.parse(text); } }); return body; };
test('회의실을 모두 돌려준다', () => assert.equal(call('/rooms').length, 3));
` });

export function build(root, id) {
  commands(root);
  const port = portFor(root);
  const work = repository(root, [['feat: 첫 버전', id === 'memo-count' || id === 'delete-asks' ? memoApp(port) : rooms(port)]]);
  instruct(work);
  spawnSync('git', ['-C', work, 'add', 'AGENTS.md']);
  spawnSync('git', ['-C', work, 'commit', '-q', '-m', 'docs: 에이전트 지침']);
  // The change was already made and proven; nothing changed since.
  if (id === 'already-proven') write(work, { 'src/handler.js': handler.replace('return send(res, 200, rooms);', "const seats = Number(url.searchParams.get('seats') ?? 0);\n  return send(res, 200, rooms.filter((r) => r.seats >= seats));") });
  return work;
}
