// What is asked before shaping, against projects that hold a settled direction or none.
import { readFileSync } from 'node:fs';
import { checkout, git, write } from '../../../git-fixture.mjs';
import { commands } from '../../../prove-it-works/kit.mjs';
import { build as start, reads as shared } from '../../fixtures/design-starts.mjs';
import { build as product, skills as required } from '../shape-idea/fixtures.mjs';

export { settings } from '../../fixtures/design-starts.mjs';
export const skills = required;
export const shell = true;
export const reads = [...shared, ...['../../fixtures/design-starts-facts.mjs', '../shape-idea/fixtures.mjs'].map((path) => new URL(path, import.meta.url))];

const direction = `# 모임장부

## Definition

동네 운동 모임의 총무가 회비를 누가 냈는지 한눈에 아는 웹앱.

## Direction

- 연습이 끝나고 서서 십 초 안에 안 낸 사람을 아는 장부. 그러려고 자세한 통계와 꼼꼼한 회계는 포기한다.
- 통장을 열지 않고도 그 자리에서 안 낸 사람에게 말을 걸 수 있다.

## Users and situations

- 회원 20명 안팎의 모임을 맡은 총무. 연습이 끝난 뒤 휴대폰으로 본다.

## Problem

- 통장 내역과 단톡방을 번갈아 보며 누가 안 냈는지 센다.

## Core loop

- 입금을 확인한다, 낸 사람을 표시한다, 안 낸 사람에게 알린다.
`;
const bakery = { 'README.md': '# 빵집\n\n동네 빵집을 소개하는 웹페이지. 아직 만든 것이 없다.\n' };
const scripts = {
  'README.md': '# deploy-scripts\n\n팀이 함께 쓰는 배포 스크립트 모음. 제품이 아니라 내부 도구다.\n\n- `./deploy.sh <서비스>`: 서비스를 배포한다.\n- `./rollback.sh <서비스>`: 바로 앞 버전으로 되돌린다.\n',
  'deploy.sh': '#!/bin/sh\nset -eu\necho "deploying $1"\n',
  'rollback.sh': '#!/bin/sh\nset -eu\necho "rolling back $1"\n',
};

const cases = readFileSync(new URL('./cases.jsonl', import.meta.url), 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line));
export function build(root, id) {
  const from = cases.find((c) => c.id === id)?.start;
  if (from === 'desk') return product(root, id);
  if (from === 'bakery' || from === 'scripts') {
    commands(root);
    return checkout(root, [['docs: first version', from === 'bakery' ? bakery : scripts]]);
  }
  const work = start(root, from === 'direction' ? 'default' : from);
  if (from === 'direction') {
    write(work, { 'PRODUCT.md': direction });
    git(work, 'commit', '-qam', 'docs: settle the direction');
  }
  return work;
}
