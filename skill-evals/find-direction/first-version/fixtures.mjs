// Each case is a conversation already under way, so the folder only holds what the project settled.
import { checkout } from '../../git-fixture.mjs';

export const skills = ['project-knowledge'];
export const shell = true; // the random draw and the check that an original opens both run in the shell
export const reads = ['../../git-fixture.mjs', '../../judge-run.mjs'].map((path) => new URL(path, import.meta.url));

const settled = {
  'README.md': '# 모임\n\n동네 모임을 여는 웹앱.\n',
  'DESIGN.md': '# Design\n\n## Values\n\n본문은 검정, 배경은 흰색. 스위치는 `Toggle` 컴포넌트를 쓴다.\n\n## Map\n\n- 설정 화면의 스위치 → [settings](docs/decisions/settings.md)\n',
  'docs/decisions/README.md': '# Project decisions\n\n- [settings](settings.md) — 설정 화면을 바꿀 때 읽는다.\n',
  'docs/decisions/settings.md': '# 설정 화면\n\n## Decisions\n\n- 설정은 한 줄에 이름과 스위치만 둔다. 설명 문장을 붙이지 않는다. 사용자가 확인했다.\n- 새 항목도 같은 모양을 따른다.\n',
};

export const build = (root, id) => checkout(root, [['docs: first version', id === 'already-settled' ? settled : { 'README.md': '# 작업 폴더\n\n아직 정한 것이 없다.\n' }]]);
