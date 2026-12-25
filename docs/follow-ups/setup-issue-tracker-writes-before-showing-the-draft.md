# setup-issue-tracker often writes the convention before showing it

**Symptom**: Asked to set up GitHub Issues, an agent following the current text
wrote `AGENTS.md` and `docs/issue-tracker.md` first and described them
afterwards, so the user never saw the section or the document before they were
in the repository.

**Observed evidence**: On 2026-12-25, five of ten runs on `claude-sonnet-5-6`
showed no draft before the first write: `both-files` and `waiting-specs` in both
repetitions, `github-agents` in one. `claude-only` and `rerun` showed it both
times and guard it in `skill-evals/setup-issue-tracker/regression/`, where the
same check may therefore flip. Every other check passed in all ten runs. The three
cases that did not graduate have their situations in that suite's `fixtures.mjs`;
their rows were:

```json
{"id": "github-agents", "prompt": "/setup-issue-tracker 이 GitHub 저장소에서 spec 폴더를 GitHub Issues로 조정하게 설정해줘. gh 로그인은 되어 있어. 일반 이슈 triage는 안 쓰고 알림도 필요 없어."}
{"id": "both-files", "prompt": "/setup-issue-tracker spec 폴더를 GitHub Issues로 관리하게 해줘. gh 로그인은 되어 있어. 일반 이슈 triage는 안 쓰고 알림도 필요 없어."}
{"id": "waiting-specs", "prompt": "/setup-issue-tracker docs/specs에 스펙이 세 개 쌓여 있어. 이제 GitHub Issues로 관리하려고 하니까 설정해줘. gh 로그인은 되어 있어. 일반 이슈 triage는 안 쓰고 알림도 필요 없어."}
```

**Suspected cause**: "Show the drafted section and detailed convention before
writing them, then write both" is the last paragraph of a long skill and allows
writing in the same turn, so showing them reads as optional. Not tested.

**What was tried**: Nothing. The work that found it left every skill's text alone.

**Proposed next step**: Have the skill end its turn on the draft and write only
after the user's answer, then run the three cases above twice beside the suite.
