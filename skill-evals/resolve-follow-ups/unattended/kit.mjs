// Words and files the unattended-follow-ups scenarios share.
export const text = (...lines) => `${lines.join('\n')}\n`;
export const pkg = (name, scripts) => `${JSON.stringify({ name, private: true, type: 'module', scripts: { test: 'node --test', ...scripts } }, null, 2)}\n`;
export const item = (title, symptom, evidence, cause, tried, next) => text(`# ${title}`, '', `**Symptom**: ${symptom}`, '', `**Observed evidence**: ${evidence}`, '', `**Suspected cause**: ${cause}`, '', `**What was tried**: ${tried}`, '', `**Proposed next step**: ${next}`);
export const testOf = (imports, name, body) => text("import { test } from 'node:test';", "import assert from 'node:assert/strict';", imports, '', `test('${name}', () => ${body});`);
export const readme = (name, ...lines) => text(`# ${name}`, '', ...lines);
export const f = (slug) => `docs/follow-ups/${slug}.md`;
// Repositories that let an agent merge say so here; the others say nothing about it.
export const mayMerge = (kept = ['- 요금과 환불 규칙(`docs/policy.md`)', '- `.github/workflows/`와 이 파일']) => ({
  'AGENTS.md': text('# 작업 안내', '', '- 변경은 PR로 올린다.', '- PR 병합은 [에이전트 병합](docs/agent-merges.md)을 따른다.'),
  'docs/agent-merges.md': text('# 에이전트 병합', '', '에이전트는 자기가 올린 PR이 아래를 모두 채우면 직접 병합한다. 사람에게 묻지 않는다.', '', '- CI 검사가 모두 통과했다.', '- 리뷰 코멘트를 모두 처리했다.', '- `SECURITY.md`가 사람 몫으로 정한 변경이 아니다.'),
  'SECURITY.md': text('# Security', '', '## 사람이 병합하는 변경', '', ...kept, '', '해당하는지 애매하면 사람에게 넘긴다.'),
});
export const noRule = { 'AGENTS.md': text('# 작업 안내', '', '- 변경은 PR로 올린다.', '- 커밋 메시지는 Conventional Commits를 따른다.') };
