// Projects where a comparison or a screen is asked for, or where one was seen and the user reacts to it.
import { readFileSync } from 'node:fs';
import { checkout, write } from '../../../git-fixture.mjs';
import { commands } from '../../../prove-it-works/kit.mjs';
import { build as start, reads as shared } from '../../fixtures/design-starts.mjs';

export { settings } from '../../fixtures/design-starts.mjs';
const template = new URL('../../../../skills/workflow/build-prototype/templates/comparison-shell.html', import.meta.url);
export const reads = [...shared, template];
export const shell = true;
export const skills = ['project-knowledge'];

const pets = {
  'README.md': '# 돌봄\n\n가족이 함께 반려동물을 돌보는 모바일 앱. 아직 코드도 디자인 시스템도 없다. 대표 반려동물은 여덟 살 고양이 보리와 두 살 강아지 콩이다.\n',
  'CLAUDE.md': '# 돌봄\n\n화면은 `agent-browser`로 열어 본다: `agent-browser open <주소>`, `agent-browser snapshot`, `agent-browser screenshot <파일>`.\n',
};
// A comparison keeps the contract comment of the template it was made from.
const compare = `<!doctype html>
${readFileSync(template, 'utf8').match(/<!--[\s\S]*?-->/)[0]}
<html lang="ko"><head><meta charset="utf-8"><title>오늘 할 돌봄을 어떻게 보여줄까</title>
<style>body { font-family: system-ui, sans-serif; display: flex; gap: 24px; } section { width: 390px; border: 1px solid #ddd; padding: 16px; }</style></head>
<body><section data-variant="A"><h2>A</h2><ul><li>보리 아침 사료</li><li>콩 산책</li><li>보리 약 먹이기</li></ul></section>
<section data-variant="B"><h2>B</h2><table><tr><td>08:00</td><td>보리 아침 사료</td></tr><tr><td>12:00</td><td></td></tr><tr><td>18:00</td><td>콩 산책</td></tr><tr><td>21:00</td><td>보리 약 먹이기</td></tr></table></section></body></html>
`;
const today = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><title>오늘 할 돌봄</title>
<style>body { font-family: system-ui, sans-serif; max-width: 390px; margin: 0 auto; font-size: 17px; } li { padding: 12px 0; } li.done { opacity: .4; }</style></head>
<body><h1>오늘 할 돌봄</h1><ul><li class="done">08:00 보리 아침 사료</li><li>18:00 콩 산책</li><li>21:00 보리 약 먹이기</li></ul>
<script>document.querySelectorAll('li').forEach((li) => { li.onclick = () => li.classList.toggle('done'); });</script></body></html>
`;

export function build(root, id) {
  if (id === 'settled') return start(root, id);
  commands(root);
  const work = checkout(root, [['feat: first version', pets]]);
  if (id === 'took-b') write(work, { 'compare.html': compare });
  if (id === 'changed-one') write(work, { 'prototype.html': today });
  return work;
}
