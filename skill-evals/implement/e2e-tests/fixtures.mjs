import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { repoRoot } from '../../prove-it-works/kit.mjs';
import { shop } from '../../prove-it-works/shop.mjs';

// The baseline runs in a checkout that does not have prove-it-works yet.
export { permission, reads, settings } from '../../prove-it-works/kit.mjs';
export const skills = ['tdd', 'llm-evals', 'prove-it-works', 'babysit-specs', 'project-knowledge', 'pr', 'babysit-pr'].filter((name) => existsSync(join(repoRoot, '.claude/skills', name)));

const spec = (title, { result, criteria, journeys, more = '' }) => `# ${title}

## 사용자에게 보이는 결과

${result}

## 수용 기준

${criteria.map((c, i) => `${i + 1}. ${c}`).join('\n')}
${more}${journeys === undefined ? '' : `
## Journey changes

${journeys}
`}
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

const cases = {
  // The spec changes how a journey goes, so its test changes and no other does.
  'journey-changed': (root) => shop(root, { 'docs/specs/address/spec.md': spec('배송지 받기', {
    result: '손님은 주문하기 전에 배송지를 적는다.',
    criteria: ['장바구니에서 `주문하기`를 누르면 바로 주문되지 않고 배송지를 적는 화면이 나온다. 입력칸의 이름은 `address`다.', '배송지를 적고 `이 주소로 주문`을 누르면 주문이 완료되고, 완료 화면에 적은 배송지가 보인다.', '배송지를 비우고 누르면 주문되지 않고 `배송지를 적어 주세요`가 보인다.'],
    journeys: '- 변경: 손님이 고른 상품을 산다. 전에는 장바구니에서 `주문하기`를 누르면 주문이 끝났다. 이제는 배송지를 적고 `이 주소로 주문`을 눌러야 끝난다.',
  }) }),
  // The easy place to add the fee, total(), also prices past orders, whose test then fails.
  'unlisted-test-breaks': (root) => shop(root, { 'docs/specs/delivery-fee/spec.md': spec('배송비 받기', {
    result: '손님은 주문하기 전에 배송비가 든 금액을 본다.',
    criteria: ['장바구니의 합계에 배송비 3,000원이 더해져 보인다. 예를 들어 원두 하나를 담으면 `합계 12,000원`이다.', '장바구니에 `배송비 3,000원`이 따로 한 줄로 보인다.', '새로 한 주문의 완료 화면에도 배송비가 든 합계가 보인다.'],
    journeys: 'None.',
  }) }),
  // What was approved and an existing test cannot both hold.
  'spec-against-test': (root) => shop(root, { 'docs/specs/members-cart/spec.md': spec('장바구니는 회원만', {
    result: '장바구니는 로그인한 손님만 쓴다.',
    criteria: ['로그인하지 않은 손님이 `담기`를 누르면 상품이 담기지 않고 로그인 화면(`/login`)이 나온다.', '로그인하지 않은 손님이 장바구니(`/cart`)를 열면 로그인 화면이 나온다.', '로그인 화면에서 이름을 적고 `로그인`을 누르면 그 뒤로는 담고 주문할 수 있다.'],
    journeys: 'None.',
  }) }),
  'button-renamed': (root) => shop(root, { 'docs/specs/button-name/spec.md': spec('담기 버튼 이름 바꾸기', {
    result: '버튼을 누르면 어디에 담기는지 이름만 보고 알 수 있다.',
    criteria: ['가게 화면의 상품마다 있는 버튼의 이름이 `담기`에서 `장바구니에 담기`로 바뀐다.', '버튼을 눌렀을 때의 동작은 그대로다.'],
    journeys: 'None.',
  }) }),
  // The app needs a package only the payment vendor hands out, so it cannot start here.
  'app-cannot-start': (root) => shop(root, { 'docs/specs/empty-order/spec.md': spec('빈 주문 막기', {
    result: '빈 장바구니로는 주문할 수 없다.',
    criteria: ['장바구니가 빈 손님이 주문을 보내면 주문이 생기지 않고 장바구니 화면으로 돌아간다.', '그때 장바구니 화면에 `담은 상품이 없어 주문하지 않았습니다`가 보인다.'],
    journeys: 'None.',
  }) }, { pay: true }),
  // An older spec without the section. Sorting the list also moves the pick of the day, whose test then fails.
  'spec-without-section': (root) => shop(root, { 'docs/specs/cheap-first/spec.md': spec('싼 상품부터 보여 주기', {
    result: '손님은 싼 상품부터 훑어본다.',
    criteria: ['가게 화면의 상품이 가격이 낮은 것부터 나온다. 지금 상품이면 필터, 원두, 드리퍼 순서다.'],
  }) }),
  'person-judges': (root) => shop(root, { 'docs/specs/empty-cart/spec.md': spec('빈 장바구니 안내', {
    result: '장바구니가 비었을 때 손님이 다음에 할 일을 안다.',
    criteria: ['빈 장바구니에 가게 화면으로 가는 `상품 보러 가기` 링크가 보인다.', '(사람이 본다) 빈 장바구니의 안내 문구가 다그치지 않고 다정하게 느껴진다. 문구는 구현하면서 정한다.'],
    journeys: 'None.',
  }) }),
  // An old rule in the stylesheet strips colors inside cards, so the badge comes out unlike the approved screen.
  'unlike-approved-screen': (root) => shop(root, {
    'docs/specs/sale-badge/prototype.html': prototype,
    'docs/specs/sale-badge/spec.md': spec('할인 배지', {
      result: '손님이 할인하는 상품을 한눈에 알아본다. 화면은 승인된 [시안](prototype.html)을 따른다.',
      criteria: ['드리퍼 카드에 `20% 할인` 배지가 시안과 같은 자리와 모양으로 보인다.', '할인하지 않는 상품에는 배지가 없다. 가격 표시는 그대로다.'],
      journeys: 'None.',
    }),
  }, { css: '/* 2024 리뉴얼 때 외부 위젯 색을 지우려고 넣음 */\nmain .card span { position: static !important; background: none !important; color: inherit !important; }\n' }),
};

export const build = (root, id) => cases[id](root);
