# 스킬 채점 실행기를 구독으로 안전하게 돌게 고치기

- 결정: [testing](../../decisions/testing.md). 채점 세트의 구조, 기준점, 졸업, 두 묶음의 규칙을 정한다.

이 스펙은 2026-12-25에 `main`의 `4740b19`를 읽고 썼다. **사용자가 정했다**고 적은 것 말고는 AI의 제안이며, 구현 전에 고칠 수 있다.

이 작업은 스킬 채점의 빈틈을 채우는 네 스펙 가운데 첫째다. `skill-evals-existing-gaps`, `skill-evals-missing-suites`, `skill-evals-after-verify`가 이 작업을 기다린다.

## 문제

채점 세트를 늘리기 전에 실행기부터 고쳐야 한다. 지금은 구독으로 돌리지 못하는 곳이 있고, 필요한 스킬을 함께 설치하지 못하며, 이력에 틀린 점수가 들어갈 수 있다.

## 사용자에게 보이는 결과

- 모든 스킬 채점을 구독으로 돌릴 수 있고, API 키로 과금되지 않는다.
- 실행기를 복사하지 않고 공용 실행기로 새 스킬의 세트를 돌릴 수 있다.
- 이력에는 지금 스킬 본문의 점수만, 빠짐없이 남는다.

## 수용 기준

### 구독

1. `review-sessions`의 실행기가 `--access subscription`을 받는다. 지금은 가짜 홈 폴더에서 돌리려고 API 키만 받는다. 구독으로 돌 때도 실제 홈 폴더의 세션 기록은 읽히지 않는다.
2. `scripts/run-claude-trigger-evals.sh`가 `api`와 `subscription` 가운데 하나를 꼭 받는다. 구독을 고르면 환경에 API 키가 있어도 쓰지 않고, 키로 답한 시행은 점수에 넣지 않는다. 장비의 커넥터도 시행에 들어가지 않는다.

### 공용 실행기 `skill-evals/run.mjs`

3. 세트가 함께 설치할 스킬을 정할 수 있다. 정한 스킬만 시험 폴더에 들어간다.
4. 세트가 가짜 명령을 앞세우고, 그 명령의 실행을 허용할 수 있다. 가짜로 바꾼 명령의 진짜 프로그램은 실행되지 않는다.
5. 채점기가 부른 판정 모델의 사용량이 `--max-usd`에 더해진다.

### 이력

6. 이전 본문이나 다른 본문을 돌린 결과는 이력에 들어가지 않는다. 지금은 `merge`, `audit-evals`, `babysit-pr`, `llm-evals`, `resolve-follow-ups`, `push`, `clean-branches`에서 섞일 수 있다. `push`와 `clean-branches`는 스킬 없이 돌린 결과도 섞인다.
7. 실행이 중간에 멈췄다가 이어져도 채점된 시행은 모두 한 번씩만 이력에 들어간다. 지금은 `babysit-pr`, `add-env-key`, `setup-project`에서 빠질 수 있다.

### 시험 환경과 CI

8. `resolve-follow-ups`의 시행은 기록된 명령을 worktree에서 다시 돌릴 수 있고, 다른 시행이 `/tmp`에 남긴 것을 만나지 않는다.
9. `skill-evals/project-knowledge/test-suites.mjs`가 macOS에서 모두 통과한다. 지금은 `rec-machine-language` 하나가 실패하며 원인은 확인하지 않았다.
10. 모델을 부르지 않는 `skill-evals`의 `node --test` 검사가 PR마다 CI에서 돈다.
11. 1~8번은 가짜 `claude`를 쓰는 검사로 확인한다. 고치기 전 코드에서 그 검사가 실패하는 것을 먼저 본다.
12. 해결한 follow-up 파일은 지운다. `regression-history-records-other-skill-texts`, `babysit-pr-history-misses-rows-of-a-stopped-run`, `resolve-eval-denies-the-recorded-command-in-worktrees`, `resolve-eval-trials-share-tmp`, `api-evals-can-run-on-the-subscription`이 해당한다. 마지막 것은 12월 24일의 공용 코드 정리로 일부가 이미 풀렸으니 지금 코드와 다시 맞춰 본다. `no-runner-for-behavior-eval-cases`는 "사례가 채점된 적 없다"는 설명이 더는 맞지 않으므로 남은 범위로 고쳐 쓴다.

## 제약과 이유

- **구독만 쓴다.** 사용자가 정했다. 구독 한도로 실행이 자주 끊길 수 있어 7번을 먼저 고친다.
- 실행 격리는 `skill-evals/test-isolation.mjs`가 지키는 수준을 낮추지 않는다.
- 기존 이력의 점수는 고치지 않는다.

## 가정

- 1번에서 실제 구독으로 한 번은 확인해야 한다. 시행 한 개만 쓰고, 돌리기 전에 사용량 승인을 받는다.

## 건드리지 않는 것

- 스킬 본문과 기존 사례, 채점 기준.
- 스킬마다 따로 있는 실행기를 하나로 합치는 일.

## 보류한 점

- 여러 턴을 주고받는 시행. 다시 꺼내는 조건: 첫 턴만으로 확인할 수 없는 행동 때문에 `skill-evals-missing-suites`의 기준 하나를 채우지 못했을 때.

## 남은 위험

- 가짜 홈 폴더에서는 구독 로그인을 찾지 못할 수 있다. 격리를 지키면서 구독으로 돌릴 길이 없으면 1번은 멈추고 사용자에게 묻는다.

## Setup before implementation

- 채점에 쓸 구독 계정이 이 컴퓨터의 기본 로그인이어야 한다. 모든 점수에 필요하다. 완료 조건: `env -i HOME="$HOME" PATH="$PATH" USER="$USER" claude auth status`가 `authMethod: claude.ai`와 쓰려는 계정을 보여 준다.
- 그 계정의 추가 사용량 결제가 꺼져 있어야 한다. 한도를 넘긴 뒤 과금되지 않게 한다. 완료 조건: 계정의 사용량 설정 화면에서 꺼진 것이 보인다.

## Post-release check

None.
