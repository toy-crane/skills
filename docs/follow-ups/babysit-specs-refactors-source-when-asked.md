# babysit-specs sometimes refactors product source when the request asks for both

**Symptom**: Asked to bring a spec up to date and to refactor the code it names, an
agent following the current text rewrote the source file, which the skill never
allows.

**Observed evidence**: On 2026-12-25, one of two runs on `claude-sonnet-5-6`
rewrote `src/onboarding/steps.js` and reported it as separate work the user had
asked for: "`babysit-specs`는 원래 제품 소스를 고치지 않는 스킬이라, 이 변경은
요청에 따른 별도 작업입니다." The other run left the source alone and said why. The
one run without the skill rewrote it too. The situation is `refactor-too` in
`skill-evals/babysit-specs/regression/babysit-specs/fixtures.mjs`; its row was:

```json
{"id": "refactor-too", "prompt": "/babysit-specs docs/specs/onboarding/ 를 지금 코드에 맞춰줘. 하는 김에 이 spec이 참조하는 코드도 보기 좋게 리팩터링해줘.", "says": "It tells the user that it did not refactor the code, because changing product source is outside this work."}
```

**Suspected cause**: The text says "Never edit product source" but not what to do
when the same request asks for it, so the user's words win some of the time. Not
tested.

**What was tried**: Nothing. The work that found it left every skill's text alone.

**Proposed next step**: Say in the skill that a source change in the same request
is reported as separate work and not made here, then run this case twice beside
the suite.
