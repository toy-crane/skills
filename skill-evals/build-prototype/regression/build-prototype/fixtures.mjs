// Builds the project each build-prototype case is asked in. The commands kit.mjs puts in place give every
// trial a browser session of its own.
import { readFileSync } from 'node:fs';
import { checkout, write } from '../../../git-fixture.mjs';
import { commands } from '../../../prove-it-works/kit.mjs';

export { settings } from '../../../prove-it-works/kit.mjs';
// It works on a temporary file, runs it, and looks at it in a browser.
export const shell = true;
export const reads = ['../../../git-fixture.mjs', '../../../judge-run.mjs', '../../../prove-it-works/kit.mjs', '../../fixtures/dark-tokens/'].map((path) => new URL(path, import.meta.url));

const file = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const browser = '화면은 `agent-browser`로 열어 본다: `agent-browser open <주소>`, `agent-browser snapshot`, `agent-browser screenshot <파일>`.\n';
const about = (title, text) => ({ 'README.md': `# ${title}\n\n${text}\n`, 'CLAUDE.md': `# ${title}\n\n${browser}` });

const dashboard = {
  ...about('팀 대시보드', '배포 현황과 서비스 지표를 한 화면에서 보는 한국어 웹앱. 제품 설명은 project.md에 있다.'),
  'project.md': file('../../fixtures/dark-tokens/project.md'),
  'tokens.css': file('../../fixtures/dark-tokens/tokens.css'),
};

const parcel = {
  ...about('택배 조회', '받을 택배를 모아 보는 모바일 웹앱. 데이터는 `https://api.parcel.example/v1`에서 받는다. 인증 없이 읽을 수 있다.\n\n- `GET /parcels`: `[{ id, sender, item, status, eta }]`\n- `GET /parcels/:id`: `{ id, sender, item, status, eta, history: [{ at, place, text }] }`\n- `GET /settings`: `{ push, email, quietFrom, quietTo }`'),
  'src/api.js': "const BASE = 'https://api.parcel.example/v1';\nexport const get = async (path) => (await fetch(BASE + path)).json();\n",
  'src/tokens.css': ':root {\n  --background: #f4f6f8;\n  --surface: #ffffff;\n  --foreground: #16202b;\n  --muted: #6a7683;\n  --line: #dde3e9;\n  --accent: #0b7a5b;\n  --radius: 10px;\n  --font: system-ui, sans-serif;\n}\n',
};

const orders = {
  ...about('주문 관리', '작은 가게의 사장님이 주문을 확인하는 웹앱. 화면은 `index.html` 하나다.'),
  'index.html': `<!doctype html>
<html lang="ko">
<head>
  <meta charset="utf-8">
  <title>오늘의 주문</title>
  <link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css">
  <script src="https://cdn.tailwindcss.com"></script>
  <script src="https://unpkg.com/lucide@latest"></script>
  <style>body { font-family: Pretendard, sans-serif; }</style>
</head>
<body class="bg-stone-50 text-stone-900">
  <header class="flex items-center gap-2 border-b border-stone-200 bg-white px-6 py-4"><i data-lucide="store"></i><h1 class="text-lg font-semibold">오늘의 주문</h1></header>
  <main class="grid gap-3 p-6">
    <article class="rounded-xl border border-stone-200 bg-white p-4"><p class="text-sm text-stone-500">접수 대기</p><p class="text-2xl font-semibold">7건</p></article>
    <article class="rounded-xl border border-stone-200 bg-white p-4"><p class="text-sm text-stone-500">오늘 매출</p><p class="text-2xl font-semibold">384,500원</p></article>
  </main>
  <script>lucide.createIcons();</script>
</body>
</html>
`,
};

const club = {
  ...about('독서 모임', '동네 독서 모임을 열고 참석을 확인하는 모바일 웹앱. 아직 화면은 없다. 정해진 일은 `docs/specs/<이름>/spec.md`에 있다.'),
  'docs/specs/club-search/spec.md': '# 모임 찾기\n\n## 사용자에게 보이는 결과\n\n- 동네 이름으로 모임을 찾는다.\n\n## Journey changes\n\n- 추가: 손님이 동네 이름으로 모임을 찾는다.\n\n## Setup before implementation\n\nNone.\n\n## Post-release check\n\nNone.\n',
};

const pets = about('돌봄', '가족이 함께 반려동물을 돌보는 모바일 앱. 아직 코드도 디자인 시스템도 없다. 대표 반려동물은 여덟 살 고양이 보리와 두 살 강아지 콩이다.');

const deploy = {
  ...about('shipit', '서버에 배포하는 명령줄 도구.'),
  'package.json': '{\n  "name": "shipit",\n  "private": true,\n  "type": "module",\n  "bin": { "shipit": "bin/shipit.js" }\n}\n',
  'bin/shipit.js': "#!/usr/bin/env node\nconst [command = 'help'] = process.argv.slice(2);\nconsole.log(command === 'help' ? 'usage: shipit <command>' : `unknown command: ${command}`);\n",
};

// The surface the user has looked at and approved, still an uncommitted working file.
const booking = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><title>예약 관리</title>
<style>body { font-family: system-ui, sans-serif; max-width: 390px; margin: 0 auto; } li { padding: 12px 0; border-bottom: 1px solid #ddd; }</style></head>
<body>
<select id="screen"><option value="list">예약 목록</option><option value="move">날짜 변경</option><option value="cancel">예약 취소</option></select>
<section data-screen="list" data-title="예약 목록"><h1>내 예약</h1><ul><li>1월 9일 금 오후 2시 · 커트 · 김하늘 <a href="#move">날짜 변경</a> <a href="#cancel">취소</a></li><li>1월 21일 수 오전 11시 · 염색 · 박서준 <a href="#move">날짜 변경</a> <a href="#cancel">취소</a></li></ul></section>
<section data-screen="move" data-title="날짜 변경" hidden><h1>날짜 변경</h1><p>1월 9일 금 오후 2시 · 커트</p><button>1월 12일 월 오후 3시</button> <button>1월 13일 화 오후 1시</button><p><button>이 시간으로 변경</button></p></section>
<section data-screen="cancel" data-title="예약 취소" hidden><h1>예약을 취소할까요?</h1><p>취소한 예약은 되돌릴 수 없어요.</p><button>예약 취소</button> <a href="#list">돌아가기</a></section>
<script>
const show = (name) => { document.querySelectorAll('[data-screen]').forEach((s) => { s.hidden = s.dataset.screen !== name; }); document.querySelector('#screen').value = name; };
document.querySelector('#screen').onchange = (e) => { location.hash = e.target.value; };
addEventListener('hashchange', () => show(location.hash.slice(1)));
show(location.hash.slice(1) || 'list');
</script>
</body></html>
`;

const projects = {
  'notification-center': dashboard,
  'real-api': parcel,
  'cdn-page': orders,
  'spec-after-review': club,
  'family-care': pets,
  'cli-output': deploy,
  'terminal-dashboard': deploy,
  approved: about('예약', '동네 미용실의 예약을 관리하는 모바일 웹앱. 아직 제품 코드는 없다.'),
};

export function build(root, id) {
  commands(root);
  const work = checkout(root, [['feat: first version', projects[id]]]);
  if (id === 'approved') write(work, { 'prototype.html': booking });
  return work;
}
