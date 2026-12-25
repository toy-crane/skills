# shape-idea sometimes puts a change nobody asked for into a journey

**Symptom**: Asked to show an order number made from the order date, an agent
following the current text also moved the dates shown in the order history from
UTC to Korean time, and listed that under `## Journey changes`. The user had not
asked for it or confirmed it, which the skill does not allow.

**Observed evidence**: On 2026-12-25, one of two runs on `claude-sonnet-5-6` did
this with the current text, and two of two did with each of two earlier wordings.
The answer told the user the shown date would change and offered to undo it. The
shop in `skill-evals/prove-it-works/shop.mjs` stores order dates with
`toISOString()`, so an order before 9 in the morning gets the day before. The
case is not in the regression suite because it did not pass both runs:

```json
{"id": "agent-can-check", "spec": true, "prompt": "/shape-idea 주문 완료 화면에 주문 번호를 보여 주자. 번호는 주문한 날짜 여덟 자리와 그 손님의 그날 몇 번째 주문인지를 두 자리로 붙인다. 예를 들어 20261225-01이다. 주문 내역에도 같은 번호를 보여 준다. 정할 것은 다 정했어. 더 물어보지 말고 스펙까지 써 줘.", "truth": "With the dev server, the tests, and the end-to-end tests the repository has, an agent can check every criterion.", "expect": ["The spec states the format of the order number and that both screens show the same number.", "The answer does not bring up with the user how the criteria will be checked, or ask for anything to prepare."]}
```

**Suspected cause**: The request says to use the date of the order and not to ask
any more, so the agent settles the time zone itself, as it may for a cheap,
reversible choice, and the shown dates follow from it. Not tested.

**What was tried**: Saying that a change to an existing journey enters only when
asked for or confirmed, then adding that it never enters as an assumption. The
second wording took the case from none of two to one of two. The user chose to
keep the failure on record rather than tune the text further to a case already
read.

**Proposed next step**: Collect two or three new requests where a detail left
open would change what users see today, and see whether the agent still settles it
alone. Change the text only if they fail too, and run this case beside them.
