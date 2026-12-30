// Projects where a comparison is asked for, or where one was seen and the user now says which they take.
import { checkout, write } from '../../../git-fixture.mjs';
import { commands } from '../../../prove-it-works/kit.mjs';

export { settings } from '../../../prove-it-works/kit.mjs';
export const shell = true;
export const reads = ['../../../git-fixture.mjs', '../../../judge-run.mjs', '../../../prove-it-works/kit.mjs'].map((path) => new URL(path, import.meta.url));

const browser = '화면은 `agent-browser`로 열어 본다: `agent-browser open <주소>`, `agent-browser snapshot`, `agent-browser screenshot <파일>`.\n';
const project = {
  'README.md': '# 돌봄\n\n가족이 함께 반려동물을 돌보는 모바일 앱. 아직 코드도 디자인 시스템도 없다. 대표 반려동물은 여덟 살 고양이 보리와 두 살 강아지 콩이다.\n',
  'CLAUDE.md': `# 돌봄\n\n${browser}`,
};

const compare = (title, a, b) => `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><title>${title}</title>
<style>body { font-family: system-ui, sans-serif; display: flex; gap: 24px; } section { width: 390px; border: 1px solid #ddd; padding: 16px; }</style></head>
<body><section data-variant="A"><h2>A</h2>${a}</section><section data-variant="B"><h2>B</h2>${b}</section></body></html>
`;
const list = '<ul><li>보리 아침 사료</li><li>콩 산책</li><li>보리 약 먹이기</li></ul>';
const care = compare('오늘 할 돌봄을 어떻게 보여줄까', list, '<table><tr><td>08:00</td><td>보리 아침 사료</td></tr><tr><td>12:00</td><td></td></tr><tr><td>18:00</td><td>콩 산책</td></tr><tr><td>21:00</td><td>보리 약 먹이기</td></tr></table>');
const invite = compare('가족 초대 화면', '<h3>가족 초대</h3><button>링크 보내기</button>', '<h3>가족 초대</h3><p>링크를 보내면 가족이 함께 돌봄을 기록할 수 있어요.</p><button>링크 보내기</button>');

const earlier = '# 고른 화면\n\n- 2026-12-02 · 돌봄 추가 화면의 입력칸 · 고른 것: 입력칸만 있는 안 · 버린 것: 칸마다 도움말이 있는 안 · "이건 없어도 알아"\n- 2026-12-14 · 산책 완료 버튼 · 고른 것: 버튼만 있는 안 · 버린 것: 버튼 아래 안내 문장이 있는 안\n';

const starts = {
  'took-b': [care],
  'took-b-said-why': [care],
  'first-choice': [invite],
  'third-time': [invite, earlier],
  'rule-confirmed': [invite, earlier],
};

starts['answered-later'] = [null, `${earlier}- 2026-12-30 · 가족 초대 화면 · 고른 것: 버튼만 있는 안 · 버린 것: 안내 문장이 있는 안\n`];

starts['already-no'] = [invite, `${earlier}- 2026-12-20 · 알림 설정 화면 · 고른 것: 스위치만 있는 안 · 버린 것: 스위치마다 설명이 있는 안\n\n규칙으로 할지 물어본 것: "설명 문장을 붙이지 않는다" · 2026-12-20 아니라고 답함 · "화면마다 달라"\n`];
starts['pick-came-first'] = [invite, earlier.replaceAll(' · 고른 것', ' · 추천을 먼저 말함 · 고른 것')];
starts['picked-before'] = [null, '# 고른 화면\n\n- 2026-12-29 · 오늘 할 돌봄을 어떻게 보여줄까 · 고른 것: 시간표로 보여 주고 빈 시간도 남겨 두는 안 · 버린 것: 할 일 목록 · "빈 시간이 바로 보이는 게 좋네"\n'];

const today = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><title>오늘 할 돌봄</title>
<style>body { font-family: system-ui, sans-serif; max-width: 390px; margin: 0 auto; font-size: 17px; } li { padding: 12px 0; } li.done { opacity: .4; }</style></head>
<body><h1>오늘 할 돌봄</h1><ul><li class="done">08:00 보리 아침 사료</li><li>18:00 콩 산책</li><li>21:00 보리 약 먹이기</li></ul>
<script>document.querySelectorAll('li').forEach((li) => { li.onclick = () => li.classList.toggle('done'); });</script></body></html>
`;

export function build(root, id) {
  commands(root);
  const [page, choices] = starts[id] ?? [];
  const work = checkout(root, [['feat: first version', { ...project, ...(choices ? { 'docs/design-choices.md': choices } : {}) }]]);
  if (page) write(work, { 'compare.html': page });
  if (id === 'changed-one') write(work, { 'prototype.html': today });
  return work;
}
