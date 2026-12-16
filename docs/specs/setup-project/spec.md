# 빈 폴더에서 프로젝트 셋업하기 (`setup-project`, `add-project-skills` 스킬)

- 결정: [stack-context](../../decisions/stack-context.md). 공식 스킬과 문서 연결은 `add-stack-context`가 맡고, 커뮤니티 스킬과 커뮤니티 생성기는 사용자가 승인해야 쓴다는 규칙을 정한다.
- 결정: [skill-design](../../decisions/skill-design.md). 이 세트의 다른 스킬을 부르면 그 스킬을 필수로 요구하고, 없으면 설치 명령과 함께 멈춘다는 규칙과, 프로젝트에 어떤 스킬을 설치할지는 `add-project-skills`만 판단한다는 규칙을 정한다.
- 결정: [skill-naming](../../decisions/skill-naming.md), [skill-layout](../../decisions/skill-layout.md). 이름 형식과 그룹을 정한다.
- 결정: [testing](../../decisions/testing.md). 스킬 동작을 eval로 증명하는 방식과 eval 루트 위치(`skill-evals/<name>/`)를 정한다.
- 결정: [app-context](../../decisions/app-context.md). `PRODUCT.md`는 기술 스택을 담지 않으므로 이 스킬과 겹치지 않는다.

## 문제

새 프로젝트를 시작할 때마다 프레임워크 설치, 스타일링, 검증 수단, 에이전트용 스킬을 손으로 맞춘다. toycrane 스킬을 처음 들이는 전용 경로도 없어서, 갱신용인 `update-project-skills`를 빌려 쓰거나 전체 세트를 통째로 설치한다. 검증 수단이 없는 채로 첫 기능에 들어가면 `implement`가 요구하는 런타임 증거(실행 중인 제품을 직접 관찰한 증거)를 낼 길부터 만들어야 한다. 쓰는 스택은 시기와 만드는 것(웹, 모바일, 데스크톱, CLI)에 따라 바뀌므로, 특정 조합을 고정해 두면 금방 낡는다.

## 사용자에게 보이는 결과

- 빈 폴더에서 `setup-project`를 부르고 만들려는 것을 말하면, 스킬이 스택을 정하고 세팅해서 "첫 기능을 바로 검증하며 만들 수 있는" 프로젝트를 남긴다.
- 스택 이름을 말하면 그대로 따른다. 말하지 않으면 에이전트가 만들려는 것(`PRODUCT.md`가 있으면 그 내용)과 지금 시점의 공식 자료를 근거로 한 조합을 이유와 함께 추천하고, 사용자가 확정한다.
- 끝나면 계층마다 결과가 하나씩 적힌 완료 보고를 받는다. 예: 스택 SwiftUI, 구조 단일 앱, 생성 방법, 스타일링 해당 없음, 테스트 실패 후 통과, 실행 확인 창 스크린샷, 기술별 에이전트 맥락 결과, toycrane 세트 설치됨.
- 코드가 이미 있는 프로젝트에서도 `add-project-skills`만 따로 불러, 그 프로젝트 맥락에 맞는 toycrane 스킬을 한 번에 들일 수 있다.
- 흐름 설명(구상 단계 그림): https://claude.ai/artifact/WX4PimZyi18RuN3yzFiQKN. 단계 순서는 아래 "확정된 제약"의 순서가 우선한다.

## 승인된 범위

- `skills/workflow/setup-project/`에 두는 새 공개 스킬. `plugin.json`, 두 심볼릭 링크, README 등록을 함께 한다.
- 스택 선택: 사용자 지정 또는 추천 후 확정.
- 계층별 세팅: 저장소 구조(모노레포를 고른 경우), 프레임워크 생성, 화면이 있으면 스타일링, 테스트, 실행 확인.
- 고른 기술마다 `add-stack-context` 호출, `add-project-skills`로 toycrane 스킬 설치.
- `skills/workflow/add-project-skills/`에 두는 새 공개 스킬. `plugin.json`, 두 심볼릭 링크, README 등록을 함께 한다.
- `update-project-skills`가 새로 설치할 스킬을 직접 고르지 않고 `add-project-skills`에 맡기도록 바꾸는 일.
- `AGENTS.md`와 [skill-design](../../decisions/skill-design.md)의 "플러그인과 `update-project-skills` 설치는 늘 전체 세트를 싣는다"는 문장을, 설치된 스킬이 요구하는 스킬은 늘 함께 설치된다는 내용으로 고치는 일.
- 공식 명령줄 생성 경로가 없는 벤더의 처리(커뮤니티 생성기 승인 또는 최소 프로젝트 직접 작성).
- 계층별 완료 보고.
- `skill-evals/setup-project/`의 eval과 `add-project-skills`의 검증.

## 수용 기준

1. 스킬 본문에는 특정 프레임워크, 스타일링 도구, 테스트 도구의 이름이 고정 목록으로 들어 있지 않다. 스택은 매 실행마다 사용자 지정이나 추천 후 확정으로 정해진다.
2. 사용자가 스택을 말하지 않으면, 에이전트는 코드를 만들기 전에 한 조합을 이유와 함께 추천하고 사용자의 확정을 기다린다.
3. 앱마다 다음 두 증거가 모두 남아야 세팅이 끝난다. 하나는 테스트 명령 하나로 실패를 먼저 확인한 뒤 통과시킨 테스트이고, 다른 하나는 에이전트가 실행 중인 앱을 직접 띄워 관찰한 증거(웹은 브라우저 스크린샷, 데스크톱은 창 스크린샷, CLI는 실행 출력 등)다. 둘 중 하나가 막히면 그 계층을 막힘으로 보고하고 이유를 적는다.
4. 모노레포를 고르면 기준 3을 앱마다 채우고, 루트 명령 하나로 모든 앱의 테스트가 돈다.
5. 프레임워크는 벤더의 공식 명령줄 생성 경로로 만들고, 빈 앱이 실제로 실행되는 것을 확인한다. 공식 명령줄 경로가 없으면 커뮤니티 생성기를 후보로 보여 주고 승인받은 경우에만 쓰며, 거절하면 벤더 템플릿과 같은 구성의 최소 프로젝트를 직접 쓴다.
6. 화면이 있는 앱은 스타일링 도구를 공식 설치 경로로 넣고, 적용된 화면을 실행 확인으로 본다. 화면이 없거나 프레임워크에 스타일이 내장돼 있으면 해당 없음으로 보고한다.
7. 고른 기술마다 `add-stack-context`의 결과(설치됨, 이미 있음, 공식 출처 없음, 막힘)가 완료 보고에 있고, `add-project-skills`가 그 프로젝트에 맞게 고른 toycrane 스킬이 `skills-lock.json`에 `toy-crane/skills` 출처로 설치돼 있다.
8. 완료 보고에는 모든 계층의 결과가 하나씩 있고, 빈칸으로 남은 계층이 없다.
9. 시작할 때 `add-stack-context`나 `add-project-skills`가 설치돼 있지 않으면, 아무것도 만들지 않고 `npx skills@latest add toy-crane/skills --skill <name>` 명령과 함께 멈춘다.
10. 스킬의 동작은 `skill-evals/setup-project/`의 eval로 증명한다. 진입점은 스킬을 설치한 일회용 빈 작업 폴더에서의 에이전트 실행이고, 실행이 남긴 최종 상태를 채점한다. 기준선은 스킬이 없는 실행이다.
    - 보류 케이스 6건(개발 중 읽지 않음): Next.js 웹, Turborepo(웹 + API), Rust CLI, Tauri 데스크톱, SwiftUI 맥 앱, 스택을 말하지 않은 요청. 추천 확정이 필요한 케이스는 채점용 사용자 응답을 미리 정해 둔다.
    - 지표: 최종 상태가 기준 3, 7, 8을 모두 만족한 케이스 수. 모노레포 케이스는 기준 4도 포함한다.
    - 목표: 반복 2회 모두 통과한 케이스가 6건 중 5건 이상이고, 스킬 없는 기준선보다 높다.
    - 다듬는 데 쓰는 개발 케이스는 보류 케이스와 겹치지 않는 스택으로 따로 만든다.
11. `add-project-skills`는 공개된 toycrane 스킬을 모두 설치하되, 맥락이 없는 다음 스킬만 뺀다.
    - `expo-dev-loop`, `expo-smoke-test`: `package.json`이 `expo`나 `react-native`에 의존하지 않을 때.
    - `triage-issues`: `AGENTS.md`나 `CLAUDE.md`에 `## Issue tracker` 섹션이 없을 때.
    - `audit-evals`: 프로젝트에 eval 회귀 스위트(`regression/log.md`)가 없을 때.
    `add-env-key`, `self-ship`, `resolve-follow-ups`, `setup-issue-tracker`, `review-sessions`는 늘 설치한다.
12. 설치 결과에서, 설치된 어떤 스킬이 필수로 요구하는 스킬도 빠져 있지 않다. 빼기 규칙과 필수 의존이 부딪치면 의존이 이긴다.
13. 고정 프로젝트 6종(빈 폴더, Next.js, Expo, 이슈 트래커 섹션이 있는 프로젝트, eval 회귀 스위트가 있는 프로젝트, 이미 일부 toycrane 스킬과 lock이 있는 프로젝트) 각각에서 `add-project-skills`가 남긴 설치 목록이 기준 11, 12로 계산한 기대 목록과 정확히 같다. 고르는 일을 모델이 판단한다면 eval로, 정해진 검사로 한다면 자동 테스트로 증명하며, eval이면 반복 2회 모두 6건 전부 일치해야 한다.
14. `add-env-key`를 설치하고 `claude` CLI가 있으면 `secret-env@toycrane`이 묻지 않고 `local` 범위로 설치된다. `claude` CLI가 없으면 이 단계를 건너뛰고 완료 보고에 그 사실을 적는다. 이미 다른 범위로 설치돼 있으면 그대로 둔다.
15. 설치된 스킬이 함께 싣는 커스텀 에이전트가 `.claude/agents/`와 `.codex/agents/`에 있다.
16. 이미 lock이 있는 프로젝트에서 `add-project-skills`는 없는 스킬만 추가하고, 설치된 스킬, 타사 스킬, 프로젝트 고유 스킬은 건드리지 않는다.
17. `update-project-skills`는 새로 설치할 toycrane 스킬을 고를 때 `add-project-skills`를 부르고, 자체 고르기 규칙(예: `expo` 묶음 판단)을 갖지 않는다.
18. 저장소 전체가 `claude plugin validate . --strict`를 통과한다.

## 확정된 제약과 이유

- 스택 조합을 프리셋으로 고정하지 않고 계층별 완료 조건만 고정한다. 쓰는 스택은 시기와 만드는 것에 따라 바뀌고(데스크톱, Rust, C++ 등), 완료 조건은 스택이 바뀌어도 그대로라서 스킬을 고칠 일이 줄어든다. 대신 "toycrane이 늘 쓰는 조합"을 재현하는 기능은 이 스킬에 없다.
- 완료 기준은 테스트와 실행 관찰 증거를 둘 다 요구한다. 테스트만 있으면 화면이 깨져도 모르고, 관찰 증거만 있으면 회귀를 지킬 장치가 없다. `implement`는 빌드, 테스트, 스크린샷만으로는 런타임 증거로 인정하지 않으므로, 셋업 단계에서 실행 관찰 경로를 만들어 둬야 첫 기능이 막히지 않는다.
- 공식 명령줄 생성 경로가 없을 때의 처리는 [stack-context](../../decisions/stack-context.md)의 커뮤니티 승인 규칙을 따른다. 벤더 GUI를 에이전트가 조작하는 길은 사용자 화면을 점유해 매번 허락이 필요하므로 기본값이 아니다.
- 단계 순서: 스택 고르기, 저장소 구조, 프레임워크 생성, toycrane 세트와 공식 스킬 설치, 스타일링, 테스트, 실행 확인, 완료 보고. `add-project-skills`는 `package.json`에 `expo`나 `react-native`가 있을 때만 `expo` 묶음을 설치하므로, 프레임워크를 만든 뒤에 설치해야 Expo 앱이 검증 스킬을 받는다. 스타일링과 검증은 설치된 스킬의 안내를 받으며 진행한다.
- 공식 스킬 탐색, 소유 확인, 설치, 최신 문서 연결은 `add-stack-context`가 맡고, toycrane 스킬 설치는 `add-project-skills`가 맡는다. 이 스킬은 두 스킬에 기술과 선택 근거를 넘기고 결과를 받아 완료 보고에 싣는다([skill-design](../../decisions/skill-design.md)).

- 어떤 toycrane 스킬을 설치할지는 `add-project-skills` 한 곳에서만 판단한다. 처음 설치와 갱신이 서로 다른 규칙을 들고 있으면 두 경로가 다른 세트를 깔게 된다. `update-project-skills`를 넓혀 처음 설치까지 맡기는 안은 "update"라는 이름과 맞지 않고, 이름을 바꾸면 배포 경로 이전 작업이 따른다.
- 고를 여지는 좁다. `shape-idea`, `implement`, `merge`가 필수로 요구하는 스킬이 세트의 대부분이라, 맥락으로 빠지는 것은 기준 11의 스킬뿐이다. 필수 의존을 깨면 그 스킬이 시작하자마자 멈추므로 의존이 빼기 규칙보다 앞선다.
- `add-env-key`, `self-ship`, `resolve-follow-ups`는 사용자가 늘 있어야 한다고 정했다.
- `secret-env` mod는 `add-env-key`와 함께 묻지 않고 설치한다. 사용자가 둘을 함께 원했고, mod가 없으면 `add-env-key`가 키 값이 가려지지 않는 경로로 돌아간다. mod는 Claude Code에서만 동작한다.

## 가정 (수정 가능)

- 이름은 `setup-project`다(`add-project-skills`는 사용자가 정했다). 사용자가 직접 부르는 스킬이라 동사-목적어 형식을 따르고, Claude Code의 `/init`과 겹치지 않는다.
- 그룹은 `workflow`다. 특정 기술에 묶이지 않는다.
- 대상은 빈 폴더나 새 폴더다. Git 저장소가 아니면 먼저 만든다.
- `PRODUCT.md`가 있으면 스택 추천의 근거로 읽고, 없어도 진행한다. 이 스킬은 `PRODUCT.md`를 만들거나 고치지 않는다.
- `review-sessions`와 `setup-issue-tracker`는 늘 설치한다. 앞의 것은 프로젝트가 아니라 이 컴퓨터의 세션 기록을 읽고, 뒤의 것은 트래커를 처음 정하는 스킬이라 트래커가 없을 때 오히려 필요하다.
- `secret-env`의 설치 범위는 `local`이다. 기존 `update-project-skills`와 같이 이 체크아웃에만 적용되고 커밋되지 않는다.
- 실행 관찰 수단은 그 환경에서 쓸 수 있는 것을 에이전트가 고른다(예: 브라우저 자동화, 데스크톱 자동화, 터미널 출력).

## 범위 밖

- 이미 코드가 있는 프로젝트의 셋업. 그쪽 스택 맥락 점검은 `add-stack-context`가 맡는다.
- `PRODUCT.md` 작성. `define-product`가 맡는다.
- 배포, 호스팅, CI 세팅. 이번 대화에서 다루지 않았다.
- 개인 선호 조합(프리셋)을 저장해 두는 기능. 아래 보류한 점에 둔다.

## 보류한 점

- 선호 조합 저장: 스택을 매번 고르는 대신 사용자가 자주 쓰는 조합을 프로젝트 밖 설정으로 넘겨 기본 추천으로 쓰는 기능. 다시 꺼내는 조건: 이 스킬을 실제 프로젝트 셋업에 세 번 이상 쓴 뒤, 추천을 매번 같은 방향으로 고쳐야 했다면.

## 남은 위험

- 실행 한 번마다 실제 스캐폴딩과 빌드를 하므로 eval 비용과 시간이 크다. 네트워크나 빌드 도구의 일시적인 실패가 케이스를 떨어뜨릴 수 있어 목표를 6건 중 5건으로 잡았다.
- SwiftUI 케이스는 Xcode가 설치된 macOS에서만 돈다. eval 환경에 Xcode가 없으면 그 케이스는 막힘으로 남는다.
- Expo는 eval 케이스에서 뺐다. 시뮬레이터 비용이 가장 크고 `expo-dev-loop`, `expo-smoke-test`가 검증을 맡고 있어서다. Expo 셋업 경로의 회귀는 이 eval이 잡지 못한다.
- 이후 새 스킬이 다른 스킬을 필수로 요구하게 되면, 그 스킬이 빼기 대상이었는지 다시 따져야 한다. 기준 12가 설치 시점에 지켜 주지만, 빼기 규칙 자체가 의미를 잃을 수 있다.
- 커스텀 에이전트 동기화는 지금 `update-project-skills`의 스크립트가 맡는다. 처음 설치에서 같은 결과를 내는 방법은 구현에 맡겼다.

## Setup before implementation

None.

## Post-release check

None.
