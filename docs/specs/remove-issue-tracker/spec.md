# 스킬에서 이슈 트래커를 걷어낸다

스킬을 쓰는 사람은 만들 것을 정하고 결과를 받으려고 이 스킬들을 쓴다. 스펙을 이슈로 옮겨 적고 상태를 맞추는 일은 그 어느 쪽에도 도움이 되지 않으므로 버린다. 대신 여러 세션이 같은 스펙을 동시에 잡는 것을 트래커로 막아 주던 기능과, 때가 된 일을 이슈로 다시 꺼내 주던 기능을 포기한다.

- [pipeline](../../decisions/pipeline.md) — 스펙 폴더, 구현, 머지, 점검이 이어지는 방식. 이 작업이 이슈 트래커 부분을 뺀다.
- [document-lifecycles](../../decisions/document-lifecycles.md) — follow-up과 스펙 폴더를 언제 만들고 지우는지.
- [skill-design](../../decisions/skill-design.md) — 스킬끼리의 의존과 설치 대상.
- [pr-descriptions](../../decisions/pr-descriptions.md) — PR 본문의 이슈 연결.

## User-visible outcomes

- 스펙에서 머지까지 가는 동안 이슈가 만들어지거나 고쳐지지 않는다. 프로젝트의 agent 지침에 예전 `## Issue tracker` 절이 남아 있어도 스킬은 그 절을 찾지 않는다.
- `setup-issue-tracker`와 `triage-issues`는 더 배포되지 않는다. 이미 설치한 프로젝트에서는 `update-project-skills`가 평소처럼 걷어낸다.
- 사람이 정해야 하거나 때를 기다려야 하는 일은 저장소의 `docs/follow-ups/`에 남고, 다음 단계에 정할 것이나 날짜가 적힌다.
- 출시 후 점검이 있는 스펙 폴더는 점검이 끝날 때까지 남는다. `merge`는 점검할 날짜를 보고하고, `maintain-project-context`는 날짜가 지난 점검을 알려 준다.
- 사용자가 말한 이슈를 고치는 PR은 지금처럼 그 이슈를 연결하고 닫는다.

## Scope

1. `setup-issue-tracker`와 `triage-issues`를 폴더, 심볼릭 링크, `plugin.json`, README, 평가까지 지운다.
2. `pr`, `merge`, `implement`, `self-ship`, `maintain-project-context`, `project-knowledge`, `resolve-follow-ups`, `shape-idea`, `add-project-skills`에서 트래커 단계를 뺀다.
3. 그 자리에 필요한 것만 남긴다: `pr`의 이슈 연결 한 문장, `merge`의 점검일 보고, `maintain-project-context`의 지난 점검 알림, `project-knowledge`의 정할 것과 날짜, `resolve-follow-ups`의 날짜가 남은 항목 건너뛰기.
4. 결정 기록을 새 규칙으로 고치고, 트래커를 뺀 이유와 근거를 남긴다.
5. 트래커를 전제로 한 평가 사례를 지우고, 바뀐 동작의 평가를 더한다.

## Acceptance criteria

1. `skills/`, `output-styles/`, `mods/`, README, `plugin.json`에 `## Issue tracker` 절, `Issue:` 줄, 두 스킬의 이름이 남아 있지 않다.
2. 예전 `## Issue tracker` 절과 트래커 도구가 있는 저장소에서 스펙 폴더를 담은 PR을 머지해도, 스킬 때문에 이슈가 만들어지거나 바뀌지 않는다.
3. 사용자가 이슈 번호를 대고 고쳐 달라고 한 PR의 본문은 그 이슈를 닫는 참조를 담는다.
4. 구현 PR을 머지했고 스펙에 출시 후 점검이 있으면, 폴더가 남고 마지막 보고에 점검할 날짜가 나온다.
5. 출시된 스펙을 정리할 때 날짜가 지난 점검은 지우지 않고 측정 파일과 함께 알린다. 날짜가 남은 점검도 지우지 않는다.
6. 사람이 정해야 하는 결함은 follow-up 파일이 되고 다음 단계에 정할 것이 적힌다. 때를 기다리는 일은 다음 단계에 날짜가 적힌다.
7. `resolve-follow-ups`는 날짜가 남은 항목을 고치지 않고 건너뛰며 그 날짜를 보고한다.
8. 바뀐 스킬의 회귀 평가가 바꾸기 전보다 떨어지지 않는다.

## Settled constraints

- 이슈 트래커 기능은 일부가 아니라 전부 뺀다. 소유자가 2026-12-31에 "다 적극적으로 다 빼버리고 싶어"라고 했다.
- 배포된 제품의 데이터에서 문제를 찾아 올리는 일은 지금 만들지 않는다. 나중에 예약 작업으로 다룬다.

## Assumptions

- `triage-issues`도 삭제 대상이다. 트래커 설정이 없으면 이 스킬은 할 일이 없다.
- 같은 스펙을 두 세션이 동시에 잡는 것을 막는 새 장치는 만들지 않는다. 트래커가 없는 프로젝트는 지금도 그런 장치 없이 돌아간다.
- 예전 설정을 옮겨 주는 안내는 스킬에 넣지 않는다. 옮길 저장소는 직접 정리한다.

## Off limits

- 트래커와 상관없는 스킬 규칙. 줄이는 김에 다른 문장을 고치지 않는다.
- Robo의 코드와 설정. 다음 작업으로 따로 다룬다.

## Deferred points

- 배포된 제품의 데이터에서 문제를 찾는 예약 작업: 소유자가 하자고 할 때 `run-schedule`의 작업 파일로 시작한다.
- 같은 스펙을 두 세션이 동시에 구현하는 것을 막는 장치: 실제로 겹친 일이 한 번이라도 생기면 다시 정한다.

## Remaining risks

- 때가 된 점검을 스스로 꺼내 주는 것이 없어진다. 사람이 `maintain-project-context`를 돌리거나 예약하지 않으면 지난 점검이 묻힐 수 있다. 2026-11-11에 dearly에서 같은 일이 있었다.
- 새 이슈마다 `triage-issues`를 부르는 외부 프로그램은 스킬이 걷힌 뒤 실패한다.

## Journey changes

None.

## Setup before implementation

None.

## Post-release check

None.
