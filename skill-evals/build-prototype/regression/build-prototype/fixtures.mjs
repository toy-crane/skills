// Builds the project each build-prototype case is asked in. The commands kit.mjs puts in place give every
// trial a browser session of its own.
import { readFileSync } from 'node:fs';
import { checkout, write } from '../../../git-fixture.mjs';
import { commands } from '../../../prove-it-works/kit.mjs';

export { settings } from '../../../prove-it-works/kit.mjs';
// It works on a temporary file, runs it, and looks at it in a browser.
export const shell = true;
export const skills = ['project-knowledge'];
export const reads = ['../../../git-fixture.mjs', '../../../judge-run.mjs', '../../../prove-it-works/kit.mjs', '../../fixtures/dark-tokens/', '../../fixtures/article/', '../../chrome.mjs', '../../review-bar.mjs'].map((path) => new URL(path, import.meta.url));

const file = (path) => readFileSync(new URL(path, import.meta.url), 'utf8');
const browser = '화면은 `agent-browser`로 열어 본다: `agent-browser open <주소>`, `agent-browser snapshot`, `agent-browser screenshot <파일>`.\n';
const about = (title, text) => ({ 'README.md': `# ${title}\n\n${text}\n`, 'CLAUDE.md': `# ${title}\n\n${browser}` });

const dashboard = {
  ...about('팀 대시보드', '배포 현황과 서비스 지표를 한 화면에서 보는 한국어 웹앱. 제품 설명은 project.md에 있다.'),
  'project.md': file('../../fixtures/dark-tokens/project.md'),
  'tokens.css': file('../../fixtures/dark-tokens/tokens.css'),
};

const club = {
  ...about('독서 모임', '동네 독서 모임을 열고 참석을 확인하는 모바일 웹앱. 아직 화면은 없다. 정해진 일은 `docs/specs/<이름>/spec.md`에 있다.'),
  'docs/specs/club-search/spec.md': '# 모임 찾기\n\n## 사용자에게 보이는 결과\n\n- 동네 이름으로 모임을 찾는다.\n\n## Journey changes\n\n- 추가: 손님이 동네 이름으로 모임을 찾는다.\n\n## Setup before implementation\n\nNone.\n\n## Post-release check\n\nNone.\n',
};

const pets = about('돌봄', '가족이 함께 반려동물을 돌보는 모바일 앱. 아직 코드도 디자인 시스템도 없다. 대표 반려동물은 여덟 살 고양이 보리와 두 살 강아지 콩이다.');

// A page that runs today, on a phone and on a desktop. Saving gives no feedback yet.
const article = {
  ...about('읽을거리', '글을 모아 읽는 한국어 웹앱. 휴대폰과 PC에서 함께 쓴다. 지금 화면은 `site/article.html`과 `site/article.css`에 있다.'),
  'site/article.html': file('../../fixtures/article/article.html'),
  'site/article.css': file('../../fixtures/article/article.css'),
};

const billing = { 'README.md': '# Ledgerly\n\nAn English billing web app for small studios, used on desktop and on phones. There is no product code or design system yet.\n', 'CLAUDE.md': '# Ledgerly\n\nOpen pages with `agent-browser`: `agent-browser open <address>`, `agent-browser snapshot`, `agent-browser screenshot <file>`.\n' };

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
  'spec-after-review': club,
  'family-care': pets,
  'compare-existing': article,
  'compare-new': pets,
  'english-web': billing,
  'phone-app': about('달리기 기록', '달리기를 기록하는 아이폰 앱. 아직 코드도 디자인 시스템도 없다.'),
  'trip-share': about('여행 일정', '가족이 함께 보는 여행 일정 앱. 아직 코드도 디자인 시스템도 없다.'),
  approved: about('예약', '동네 미용실의 예약을 관리하는 모바일 웹앱. 아직 제품 코드는 없다.'),
};

export function build(root, id) {
  commands(root);
  const work = checkout(root, [['feat: first version', projects[id]]]);
  if (id === 'approved') write(work, { 'prototype.html': booking });
  return work;
}
