# update-project-skills does not load when only a custom agent is named

**Symptom**: A request to update one installed custom agent loads no skill, although
the description names updating the custom agents installed in a project.

**Observed evidence**: On 2026-12-25, `scripts/run-claude-trigger-evals.sh --access
subscription 2 4 update-project-skills add-project-skills` on `claude-sonnet-5-6`
passed 9 of 10 cases. "우리 프로젝트에 깔린 expo-smoke-runner 에이전트가 예전 버전인
것 같아. 새 버전으로 올려줘." loaded nothing in both runs. The trial project is
empty, so the agent the request names was not there to be found.

**Suspected cause**: The request does not say where the agent came from, and the
description's first words are about skills. Not tested against a reworded
description, nor in a project that holds the agent.

**What was tried**: Nothing. The work that found it left every skill's text alone.

**Proposed next step**: Put updating an installed custom agent into the
description's first sentence and rerun the case at 6 repeats against the current
wording.
