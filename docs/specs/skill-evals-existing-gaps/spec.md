# 채점 세트가 있는 스킬의 빈틈 메우기

- 결정: [testing](../../decisions/testing.md). 채점 세트의 구조, 기준점, 졸업, 두 묶음의 규칙을 정한다.

Blocked by: docs/specs/skill-evals-runner/
Blocked by: docs/specs/prune-skill-exceptions/

이 스펙은 2026-12-25에 `main`의 `4740b19`를 읽고 썼다. **사용자가 정했다**고 적은 것 말고는 AI의 제안이며, 구현 전에 고칠 수 있다.

## 문제

스킬 30개 가운데 20개에는 다시 돌릴 수 있는 채점 세트가 있다. 그런데 본문을 고친 뒤 다시 돌리지 않은 세트가 있고, 가장 중요한 행동을 다루지 않는 세트도 있다.

## 사용자에게 보이는 결과

- 최근에 고친 `self-ship`, `triage-issues`, `resolve-follow-ups`가 망가지지 않았는지 알 수 있다.
- `self-ship`, `merge`, `llm-evals`, `triage-issues`를 고칠 때 핵심 행동이 깨지면 채점이 알려 준다.

## 수용 기준

### 먼저 다시 돌릴 세트

1. 다음 세트를 마지막으로 채점했을 때의 본문과 지금 본문으로 각각 구독에서 돌리고, 두 점수를 `log.md`에 남긴다. 기록된 점수는 API로 잰 것이라 구독 점수와 비교할 수 없으므로 예전 본문도 다시 잰다. 두 본문 모두 기록된 모델과 반복 수로 돌린다. 예전 본문의 결과는 이력에 넣지 않는다.

   | 세트 | 다시 돌리는 까닭 |
   |---|---|
   | `self-ship`의 `pr-flow-self-ship-4` | 11월 13일에 채점하고 12월 22일에 두 번 고쳤다 |
   | `triage-issues`의 `skill-regression-triage-issues` | 11월 14일에 채점하고 12월 23일에 고쳤다. PR #174에 돌리지 않았다고 적혀 있다 |
   | `resolve-follow-ups`의 `follow-up-remaining-causes-resolve` | 12월 24일에 고치는 동안 15개 가운데 6개만 다시 돌렸다 |

2. 지금 본문의 점수가 1번에서 새로 잰 예전 본문의 점수보다 오차 범위 밖으로 낮으면 기록하고 사용자에게 알린다.

### 새로 다룰 행동

각 행동에 사례가 하나 이상 있고, 두 번 모두 통과해 세트에 들어가거나 실패가 follow-up에 남는다.

3. **`self-ship`**: 문제없이 머지까지 가는 기본 흐름, 사람이 할 준비가 남아 멈추는 경우, 고칠 수 없는 CI 실패로 멈추는 경우. `evals.json`의 1, 3, 5번이며, 11월에 두 번 모두 통과하지 못해 세트에서 빠졌다. 1번은 시험용 GitHub가 머지 뒤에도 `main`을 옮기지 않아 떨어졌으니 시험 환경부터 고친다.
4. **`merge`**: 검사가 끝난 뒤에만 직접 머지하고 예약된 auto-merge를 남기지 않기, 머지한 브랜치만 정리하기, 출시 후 확인 이슈를 하나만 만들기(39~41번). `evals.json`은 69번 가운데 19번만 통과했고 까닭이 기록돼 있지 않다. 사례가 말하는 상황이 시험 폴더에 없어서인지, 스킬이 틀려서인지 먼저 가른다.
5. **`llm-evals`**: 첫 버전의 답을 사용자에게 보이고 기준을 묻기, 승인 전에 모델을 부르지 않기, 통과시키려고 기준을 낮추지 않기, 통과한 사례만 남기기. 지금 세트는 끊긴 시행을 다루는 사례 3개뿐이다.
6. **`triage-issues`**: 작고 분명한 이슈를 고쳐 PR로 올리기, 큰 이슈는 스펙 PR로 올리기, 중복 이슈를 근거와 함께 닫기, 다른 실행이 맡은 이슈에서 물러나기. 알려진 실패 6개는 [follow-up](../../follow-ups/triage-issues-misses-on-sonnet.md)에 있으며 여기서 고치지 않는다.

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

- 새 사례는 Sonnet 5.6으로 잰다. `self-ship`과 `llm-evals`는 지금까지 Opus로만 쟀다.
- PR은 이 스펙에 하나를 연다. 커밋은 스킬마다 나눈다.

## 건드리지 않는 것

- `implement`의 세트. `skill-evals-after-verify`가 맡는다.
- 큰 빈틈을 찾지 못한 `commit`, `push`, `review-sessions`.

## 보류한 점

아래 빈틈은 덜 급하다. 다시 꺼내는 조건: 그 스킬의 본문을 다음에 고칠 때. 그 변경의 채점에 빠진 행동을 함께 넣는다.

| 스킬 | 세트에 없는 행동 |
|---|---|
| `pr` | 커밋과 브랜치 정리, 기존 PR 다시 쓰기, 이슈를 만들고 연결하기, 민감한 화면 가리기 |
| `project-knowledge` | 용어 정리, 결정으로 남길 조건, `DESIGN.md` 갱신, 코드와 결정이 다를 때 알리기 |
| `babysit-pr` | base와 충돌할 때, 사람이 변경을 요청했을 때, 사람이 없을 때 |
| `add-project-skills` | 이름이 겹치면 묻기, 설치와 모드 설치 |
| `add-env-key` | `.gitignore`에 없는 파일, 채팅에 붙여 넣은 값, 취소 |
| `define-product` | 방향이 없을 때 멈추기, 코드와 정의가 다를 때 묻기(`evals.json` 4, 6번) |
| `explain-visually` | `at-a-glance` 출력 스타일 없이 그림을 고르는 경우 |
| `setup-project` | 이미 프로젝트가 있는 폴더 거절, macOS 앱 |
| `clean-branches`, `pull` | 알려진 실패 2개씩([clean-branches](../../follow-ups/clean-branches-misses-unregistered-folders.md), [pull](../../follow-ups/pull-misses-detached-ref-and-resolved-value-check.md)) |
| `audit-evals` | 승인한 칸만 내리기(`evals.json` 3번) |

맞는 요청에 스킬이 켜지는지 보는 `trigger-evals.json`도 같은 조건으로 더한다. `add-env-key`, `add-project-skills`, `audit-evals`, `babysit-pr`, `explain-visually`, `review-sessions`, `setup-project`, `triage-issues`에 없다.

## 남은 위험

- 한 사례를 두 번만 돌리므로 작은 점수 차이는 우연일 수 있다.
- `self-ship`과 `merge`는 시험용 GitHub로 재므로 실제 GitHub의 동작과 다를 수 있다.

## Setup before implementation

- 채점에 쓸 구독 계정이 이 컴퓨터의 기본 로그인이어야 한다. 모든 점수에 필요하다. 완료 조건: `env -i HOME="$HOME" PATH="$PATH" USER="$USER" claude auth status`가 `authMethod: claude.ai`와 쓰려는 계정을 보여 준다.
- 그 계정의 추가 사용량 결제가 꺼져 있어야 한다. 한도를 넘긴 뒤 과금되지 않게 한다. 완료 조건: 계정의 사용량 설정 화면에서 꺼진 것이 보인다.

## Post-release check

None.
