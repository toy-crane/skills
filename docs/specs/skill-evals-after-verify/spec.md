# `prove-it-works` 흐름이 들어간 뒤 `shape-idea`, `build-prototype`, `implement` 채점하기

- 결정: [testing](../../decisions/testing.md). 채점 세트의 구조, 기준점, 졸업, 두 묶음의 규칙을 정한다.

Blocked by: docs/specs/skill-evals-runner/
Blocked by: docs/specs/prune-skill-exceptions/
Blocked by: docs/specs/verify-e2e-flow/

이 스펙은 2026-12-25에 `main`의 `4740b19`를 읽고 썼다. **사용자가 정했다**고 적은 것 말고는 AI의 제안이며, 구현 전에 고칠 수 있다.

## 문제

`verify-e2e-flow`(PR #187)는 `shape-idea`, `build-prototype`, `implement`의 본문을 바꾼다. 지금 세트를 만들면 곧 다시 써야 하므로 그 변경 뒤에 한다.

- `shape-idea`에는 작업을 폴더로 나누는 채점(`skill-evals/shape-idea/division/`)만 있고, 묻고 스펙을 쓰는 행동의 세트가 없다.
- `build-prototype`에는 세트가 없다.
- `implement`의 세트는 거의 끝난 작업에서 시작한다. 리뷰 수정, 마지막 여정 선택, 화면 증거를 다루고, 시작할 때 멈춰야 하는 경우는 다루지 않는다.

## 사용자에게 보이는 결과

- 세 스킬을 고칠 때 스펙을 정하고, 화면을 만들고, 구현하는 핵심 행동이 깨지면 채점이 알려 준다.

## 수용 기준

아래 행동마다 사례가 하나 이상 있고, 두 번 모두 통과해 세트에 들어가거나 실패가 follow-up에 남는다. `verify-e2e-flow`가 만든 사례가 이미 다루는 행동은 다시 만들지 않는다.

1. **`shape-idea`**(사례 6~10개): 중요한 결정이 남았으면 하나만 묻고 멈춘다. 결정이 끝났으면 묻지 않고 스펙을 쓴다. 제품 코드를 건드리지 않는다. 정해진 영어 제목의 항목을 모두 쓰고, 없으면 `None.`이라고 적는다. 정하지 않은 것을 확정된 제약으로 적지 않는다. `evals.json`의 16, 17, 24~28번에서 시작한다.
2. **`build-prototype`**(사례 6~10개): HTML 한 파일에 요청한 화면이 모두 있다. 외부 네트워크를 쓰지 않는다. 승인 전에 `docs/specs/`에 쓰지 않는다. CLI나 터미널 화면 요청은 맡지 않는다. 보기 좋은지는 채점하지 않고 사람이 본다.
3. **`implement`**: 바깥 준비가 안 됐으면 소스를 고치기 전에 멈춘다. 오래된 스펙을 알아채고 `babysit-specs`로 넘긴다. 승인된 의미가 바뀔 때 멈춘다. 다른 사람이 맡은 이슈에서 멈춘다. 수용 기준마다 증거를 댄다.
4. `implement`의 `pr-flow-review-fixes`, `viewport-review-evidence`, `key-journeys`를 바뀐 본문으로 돌린 점수가 `log.md`에 있다. `verify-e2e-flow`에서 이미 돌렸으면 그 결과를 쓴다. 12월 23일의 `pr-flow-review-fixes` 재실행(PR #180, 12번 모두 통과)은 `log.md`에 빠져 있으니 함께 적는다.
5. `shape-idea`와 `build-prototype`에 켜짐 사례가 생긴다.
6. `node --test skill-evals/test-isolation.mjs`가 통과한다.

## 채점은 구독으로 돌린다

사용자가 정한 규칙이다. API 키로 과금되는 실행은 하지 않는다.

- 모든 채점 명령에 `--access subscription`을 쓴다. `log.md`의 예시가 `--access api`여도 바꿔서 쓴다. 판정 모델도 같은 구독으로 돈다.
- 실행기는 `CLAUDE`나 `ANTHROPIC`으로 시작하는 환경 변수를 지운다. 그래서 세션이 어느 계정이든 채점은 그 컴퓨터의 기본 로그인(`~/.claude`)을 쓴다. 다른 작업도 이 로그인을 쓰므로 마음대로 바꾸지 않는다.
- 모델을 부르기 전에 쓸 계정, 실행 수(판정 모델 포함), 5시간 한도와 주간 한도의 지금 사용률을 보여 주고 승인을 받는다. 처음에는 스킬 하나를 5번쯤 돌려 한도를 얼마나 쓰는지 재고, 그 값으로 전체를 다시 승인받는다.
- 한도에 걸리면 멈춘다. API로 넘어가지 않고, 한도가 풀린 뒤 같은 명령으로 빈 시행을 채운다.
- 구독 점수는 구독 점수와만 비교한다. 예전 기록에는 API로 잰 것이 많다.
- 공용 실행기의 `--max-usd`는 청구액이 아니라 API 가격으로 바꾼 사용량이며, 멈추는 상한으로 쓴다.

## 제약과 이유

- 사례의 기준은 통과시키려고 낮추지 않는다. 떨어진 행동은 `project-knowledge`로 넘겨 `docs/follow-ups/`에 남긴다.
- 스킬 본문(`skills/`)은 고치지 않는다. 채점과 수정을 섞으면 점수가 무엇을 잰 것인지 알 수 없다.
- 사례는 먼저 `skill-evals/<스킬>/` 아래 작업 폴더에서 만든다. 모델을 부르기 전에, 맞는 결과는 통과하고 틀린 결과와 빈 답은 떨어지는지 채점기를 확인한다.
- 스킬 없이 한 번, 지금 본문으로 두 번 돌린다. 두 번 모두 통과한 사례만 `regression/<스킬>/`로 옮기고 이력과 점수 한 줄을 남긴다.
- 스킬 없이도 통과하는 사례는 무엇을 막는지 `guards`에 적혀 있을 때만 매번 도는 묶음에 넣는다.
- 남은 파일, 커밋, 명령 기록은 코드로 채점한다. 의미를 읽어야 할 때만 판정 모델을 쓴다.

## 가정

- 새 세트는 Sonnet 5.6으로 잰다. `testing`은 약한 모델에서도 써야 하는 스킬을 그 모델로 재라고 한다. 지금 세트는 `review-sessions`만 5.6이고 나머지는 5.5다.
- 여러 턴이 필요한 `build-prototype` 사례 21번은 지금처럼 손으로 돌린다.
- PR은 이 스펙에 하나를 연다. 커밋은 스킬마다 나눈다.

## 건드리지 않는 것

- `verify-e2e-flow`가 정한 사례와 목표 점수.
- `shape-idea`의 작업 나누기 채점.

## 보류한 점

None.

## 남은 위험

- `verify-e2e-flow`의 내용이 머지 전에 바뀔 수 있다. 시작하기 전에 `babysit-specs`로 이 스펙을 다시 맞춘다.
- 세 스킬은 한 번 실행이 길어 다른 스킬보다 구독 한도를 많이 쓸 수 있다.

## Setup before implementation

- 채점에 쓸 구독 계정이 이 컴퓨터의 기본 로그인이어야 한다. 모든 점수에 필요하다. 완료 조건: `env -i HOME="$HOME" PATH="$PATH" USER="$USER" claude auth status`가 `authMethod: claude.ai`와 쓰려는 계정을 보여 준다.
- 그 계정의 추가 사용량 결제가 꺼져 있어야 한다. 한도를 넘긴 뒤 과금되지 않게 한다. 완료 조건: 계정의 사용량 설정 화면에서 꺼진 것이 보인다.

## Post-release check

None.
