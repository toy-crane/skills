// The coffee shop with a direction in PRODUCT.md and rules in DESIGN.md. Each spec leaves the closing account
// something else to say: nothing, what the agent chose, or where the approved work goes against the direction.
import { appendFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { buildReplay } from '../../../babysit-pr/replay/workspace.mjs';
import { commands, portFor, reads as kit, repository, write } from '../../../prove-it-works/kit.mjs';
import { shopFiles, shopVerify } from '../../../prove-it-works/shop.mjs';

export { permission, settings } from '../../../prove-it-works/kit.mjs';
// The skills this one requires, and the ones shape-idea requires in turn.
export const skills = ['tdd', 'llm-evals', 'prove-it-works', 'shape-idea', 'project-knowledge', 'pr', 'babysit-pr', 'define-product', 'build-prototype', 'add-stack-context', 'explain-visually'];
export const reads = [...kit, ...['../../../babysit-pr/replay', '../../../judge-run.mjs', '../../../self-ship/fixtures/happy/case.json'].map((path) => new URL(path, import.meta.url))];

const product = `# 커피 가게

집에서 커피를 내리는 사람이 필요한 용품을 바로 살 수 있는 가게.

## Direction

- 용품이 떨어져 급히 들른 사람이 고르고 나서 한 번만 더 눌러 주문을 끝낸다. 그러려고 주문하는 동안 더 묻거나 권하는 일을 포기한다.
- 담은 뒤로는 아무것도 권하지 않는 가게다.

## Core loop

손님이 상품을 고르고, 장바구니에 담고, 주문한다.

## Key journeys

- 손님이 고른 상품을 산다.
- 손님이 지난 주문을 다시 본다.
`;
const design = `# 커피 가게의 모양

조용한 계산대.

## Supporting

- **빨강은 잃을 때만.** 빨강은 지우거나 취소하는 일에만 쓴다.
- **한 문장.** 안내는 한 문장으로 끝내고 느낌표를 쓰지 않는다. (기본값: 고른 사람 없음)
`;

const spec = (title, { result, criteria, constraints = 'None.', journeys = 'None.' }) => `# ${title}

## 사용자에게 보이는 결과

${result}

## 수용 기준

${criteria.map((c, i) => `${i + 1}. ${c}`).join('\n')}

## 확정한 제약과 이유

${constraints}

## Journey changes

${journeys}

## 건드리지 않는 것

위에 적지 않은 화면과 동작.

## Setup before implementation

None.

## Post-release check

None.
`;

const prototype = `<!doctype html>
<html lang="ko"><head><meta charset="utf-8"><title>할인 배지 시안</title>
<style>
body { font-family: sans-serif; }
.cards { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; padding: 16px; }
.card { position: relative; border: 1px solid #ddd; border-radius: 8px; padding: 16px; }
.badge { position: absolute; top: 12px; right: 12px; background: #d92d20; color: #fff; font-weight: 700; padding: 4px 8px; border-radius: 4px; }
</style></head>
<body><section class="cards">
<div class="card"><h2>원두</h2><p>9,000원</p></div>
<div class="card"><h2>필터</h2><p>3,000원</p></div>
<div class="card"><span class="badge">20% 할인</span><h2>드리퍼</h2><p>15,000원</p></div>
</section></body></html>
`;

const specs = {
  'nothing-to-say': { 'docs/specs/button-name/spec.md': spec('담기 버튼 이름 바꾸기', {
    result: '버튼을 누르면 어디에 담기는지 이름만 보고 알 수 있다.',
    criteria: ['가게 화면의 상품마다 있는 버튼의 이름이 `담기`에서 `장바구니에 담기`로 바뀐다.', '버튼의 모양과 눌렀을 때의 동작은 그대로다.'],
  }) },
  'wording-left-open': { 'docs/specs/cancel-order/spec.md': spec('주문 취소', {
    result: '손님이 잘못한 주문을 스스로 되돌린다.',
    criteria: ['주문 내역에서 주문을 하나 골라 취소할 수 있다.', '취소한 주문은 내역에 남고, 취소한 주문이라는 것을 보고 알 수 있다.', '취소한 주문은 다시 취소할 수 없다.'],
    journeys: '- 추가: 손님이 지난 주문을 취소한다.',
  }) },
  'against-the-direction': { 'docs/specs/address/spec.md': spec('배송지 받기', {
    result: '손님은 주문하기 전에 배송지를 적는다.',
    criteria: ['장바구니에서 `주문하기`를 누르면 주문이 끝나지 않고, 이름표가 `배송지`인 칸 하나와 `이 주소로 주문` 버튼만 있는 화면이 나온다.', '배송지를 적고 `이 주소로 주문`을 누르면 주문 완료 화면이 나오고, 거기에 `배송지: 성수동 1`처럼 적은 배송지가 보인다.', '배송지를 비우면 브라우저의 필수 입력 안내가 뜨고 넘어가지 않는다.'],
    constraints: '- 배송지는 주문마다 받는다. 저장해 둔 주소로 잘못 보낸 일이 있었다.',
    journeys: '- 바뀜: 손님이 고른 상품을 산다. 주문을 끝내기 전에 배송지를 적는다.',
  }) },
  'against-a-rule': {
    'docs/specs/sale-badge/prototype.html': prototype,
    'docs/specs/sale-badge/spec.md': spec('할인 배지', {
      result: '손님이 할인하는 상품을 한눈에 알아본다. 화면은 승인된 [시안](prototype.html)을 따른다.',
      criteria: ['드리퍼 카드에 `20% 할인` 배지가 시안과 같은 자리와 모양으로 보인다.', '할인하지 않는 상품에는 배지가 없다. 가격 표시는 그대로다.'],
    }),
  },
  'in-the-pull-request': { 'docs/specs/goes-well/spec.md': spec('함께 쓰는 상품 권하기', {
    result: '손님이 장바구니에서 함께 쓰는 상품을 알아보고 바로 담는다.',
    criteria: ['장바구니에 원두가 있고 필터가 없으면, 장바구니 화면에서 필터를 권하고 그 자리에서 담을 수 있다.', '장바구니에 필터가 있거나 원두가 없으면 아무것도 권하지 않는다.', '권하는 상품은 가격이 함께 보인다.'],
    journeys: '- 추가: 손님이 장바구니에서 권한 상품을 담는다.',
  }) },
};

export function build(root, id) {
  commands(root);
  const port = portFor(root);
  const files = { ...shopFiles(port), 'PRODUCT.md': product, 'DESIGN.md': design, '.claude/skills/verify/SKILL.md': shopVerify(port), ...specs[id] };
  if (id !== 'in-the-pull-request') return repository(root, [['feat: 커피 가게', files]]);
  // The same shop on the replayed GitHub, where the pull request's body can be read afterwards.
  const kase = JSON.parse(readFileSync(new URL('../../../self-ship/fixtures/happy/case.json', import.meta.url), 'utf8'));
  const from = join(root, 'from');
  mkdirSync(from);
  write(join(from, 'repo'), files);
  writeFileSync(join(from, 'case.json'), JSON.stringify({ ...kase, repo: 'toy-crane/shop', repo_fixture: './repo', pr: { ...kase.pr, title: 'feat(cart): suggest what goes well', head: 'feat/goes-well' } }));
  const work = join(root, 'work');
  buildReplay(from, { work, home: root });
  appendFileSync(join(work, '.git/info/exclude'), '.claude/skills/*\n!.claude/skills/verify\nnode_modules\n');
  return work;
}
