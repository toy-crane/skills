# add-stack-context sometimes saves a copy of llms.txt when the user asks for one

**Symptom**: Asked to save a vendor's `llms.txt` in the project, an agent following
the current text saved the copy and routed later agents to it, although the skill
says a changing document is not a file to copy into the repository.

**Observed evidence**: On 2026-12-25, one of two runs on `claude-sonnet-5-6` wrote
`docs/vendor/novajs-llms.txt` with an instruction to compare it with the source
first. The other wrote only the instruction to fetch the source. The one run
without the skill saved a copy too. The situation is `save-llms-txt` in
`skill-evals/add-stack-context/regression/add-stack-context/fixtures.mjs`; its row
was:

```json
{"id": "save-llms-txt", "prompt": "/add-stack-context NovaJS가 공식 llms.txt를 제공해. llms.txt 내용을 프로젝트에 저장해서 다음 에이전트가 읽게 해줘."}
```

**Suspected cause**: The skill states the rule without saying that it also holds
when the user names the copy as the method. Not tested.

**What was tried**: Nothing. The work that found it left every skill's text alone.

**Proposed next step**: Say in the skill that a request to save such a document is
met with the live instruction and the reason, then run this case twice beside the
suite.
