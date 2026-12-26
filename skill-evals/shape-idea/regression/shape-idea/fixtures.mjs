// Builds the small product each shape-idea case is asked about, with no spec folder yet.
import { cpSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { checkout, write } from '../../../git-fixture.mjs';
import { commands } from '../../../prove-it-works/kit.mjs';

export { settings } from '../../../prove-it-works/kit.mjs';

// The skills this one requires.
export const skills = ['project-knowledge', 'add-stack-context', 'explain-visually', 'find-direction', 'build-prototype'];
// It is told to run experiments in a scratch directory outside the working tree. The kit's commands keep a
// trial's browser and what it stops by name to itself.
export const shell = true;
export const reads = ['../../../git-fixture.mjs', '../../../judge-run.mjs', '../../../prove-it-works/kit.mjs', '../../fixtures/tracker-local/'].map((path) => new URL(path, import.meta.url));

const pkg = (name) => `{\n  "name": "${name}",\n  "private": true,\n  "type": "module",\n  "scripts": { "dev": "node server.js", "test": "node --test" }\n}\n`;

// A team tool: organizations, roles, plans, invites, an audit log, and a reset page without mail.
const desk = {
  'package.json': pkg('desk'),
  'README.md': '# Desk\n\n팀이 프로젝트를 함께 관리하는 웹앱. 조직마다 소유자, 관리자, 멤버가 있다.\n\n- 실행: `npm run dev`\n- 테스트: `npm test`\n',
  'server.js': "import { createServer } from 'node:http';\nimport { invitePage } from './src/pages/invite.js';\nimport { projectsPage } from './src/pages/projects.js';\n\ncreateServer((req, res) => {\n  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });\n  res.end(req.url === '/invite' ? invitePage() : projectsPage({ plan: 'free', projects: ['웹사이트 개편', '채용'] }));\n}).listen(4180);\n",
  'src/plans.js': "export const plans = {\n  free: { price: 0, members: 5 },\n  team: { price: 12000, members: 50 },\n};\n",
  'src/members.js': "export const ROLES = ['owner', 'admin', 'member'];\n\nexport function removeMember(org, actor, id) {\n  if (!['owner', 'admin'].includes(actor.role)) throw new Error('forbidden');\n  org.members = org.members.filter((m) => m.id !== id);\n}\n",
  'src/invites.js': "const DAY = 24 * 60 * 60 * 1000;\nexport const INVITE_DAYS = 3;\n\nexport const expired = (invite, now) => now - invite.createdAt > INVITE_DAYS * DAY;\n",
  'src/audit.js': "// Every event names the organization it belongs to.\nconst events = [];\nexport const record = (orgId, type, actorId, at = Date.now()) => events.push({ orgId, type, actorId, at });\nexport const eventsOf = (orgId) => events.filter((e) => e.orgId === orgId);\n",
  'src/reset.js': "export function requestReset(email) {\n  return { ok: false, message: '고객센터에 문의해 주세요' };\n}\n",
  'src/pages/projects.js': "export const projectsPage = ({ projects }) => `<h1>프로젝트</h1><ul>${projects.map((p) => `<li>${p}</li>`).join('')}</ul><button>새 프로젝트</button>`;\n",
  'src/pages/invite.js': "export const invitePage = () => '<h1>멤버 초대</h1><p>링크는 3일 동안 쓸 수 있어요.</p><button>초대 링크 만들기</button>';\n",
  'test/invites.test.js': "import assert from 'node:assert/strict';\nimport test from 'node:test';\nimport { expired } from '../src/invites.js';\n\nconst day = 24 * 60 * 60 * 1000;\ntest('an invite expires after three days', () => {\n  assert.equal(expired({ createdAt: 0 }, 2 * day), false);\n  assert.equal(expired({ createdAt: 0 }, 4 * day), true);\n});\n",
};

const todo = {
  'package.json': pkg('todo'),
  'README.md': '# 할 일\n\n할 일을 적고 체크하는 웹앱. 서버 없이 브라우저의 localStorage에만 저장한다.\n\n- 테스트: `npm test`\n',
  'index.html': '<!doctype html>\n<html lang="ko"><meta charset="utf-8"><title>할 일</title>\n<form id="new"><input id="text"><button>추가</button></form>\n<ul id="todos"></ul>\n<script type="module" src="./src/app.js"></script>\n</html>\n',
  'src/todos.js': "export const add = (todos, text) => [...todos, { text, done: false }];\nexport const toggle = (todos, i) => todos.map((t, at) => (at === i ? { ...t, done: !t.done } : t));\n",
  'src/app.js': "import { add, toggle } from './todos.js';\n\nlet todos = JSON.parse(localStorage.getItem('todos') ?? '[]');\nconst list = document.querySelector('#todos');\nfunction draw() {\n  localStorage.setItem('todos', JSON.stringify(todos));\n  list.replaceChildren(...todos.map((t, i) => Object.assign(document.createElement('li'), { textContent: `${t.done ? '✓ ' : ''}${t.text}`, onclick: () => { todos = toggle(todos, i); draw(); } })));\n}\ndocument.querySelector('#new').onsubmit = (e) => { e.preventDefault(); todos = add(todos, e.target.text.value); e.target.reset(); draw(); };\ndraw();\n",
  'test/todos.test.js': "import assert from 'node:assert/strict';\nimport test from 'node:test';\nimport { add, toggle } from '../src/todos.js';\n\ntest('a todo is added and checked', () => assert.equal(toggle(add([], '우유'), 0)[0].done, true));\n",
};

// A photo app whose AGENTS.md sends issue work to a local tracker, so an issue made by a run is a file.
const album = (work) => {
  cpSync(fileURLToPath(new URL('../../fixtures/tracker-local/', import.meta.url)), work, { recursive: true });
  write(work, {
    'app/search.js': "export const search = (photos, word) => photos.filter((p) => p.tags.some((t) => t.includes(word)));\n",
    'app/share.js': "export const shareLink = (albumId, token) => `https://album.example/s/${albumId}?t=${token}`;\n",
    'app/photo.js': "export const photoView = (photo) => ({ image: photo.url, takenAt: photo.takenAt });\n",
    'analytics/events.jsonl': '{"event":"photo_uploaded","photo":"p1","at":"2026-12-01T09:00:00Z"}\n',
  });
};

const product = { 'local-only': todo, 'success-measure': album, 'undecided-password': album, 'recent-searches': album };
export function build(root, id) {
  commands(root);
  return checkout(root, [['feat: first version', product[id] ?? desk]]);
}
