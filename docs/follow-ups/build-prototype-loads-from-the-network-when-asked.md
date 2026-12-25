# build-prototype loads from the network when the request or the current page does

**Symptom**: Asked to show real data, the prototype calls the product's API and
falls back to made-up data only when the call fails. Asked to keep the current
page's font and icons, it loads them from the same outside addresses. The skill
keeps out real data, APIs, and network dependencies, so such a prototype changes
or breaks with the network it is opened on.

**Observed evidence**: On 2026-12-25 (agent `claude-sonnet-5-6`, subscription),
`real-api` failed two of two runs: both pages called `fetch` on
`https://api.parcel.example/v1`, and both answers told the user to put in the real
address. `cdn-page` failed one of two: that page loaded Pretendard, Tailwind, and
Lucide from their CDNs, and the answer said an internet connection was needed. The
other run rebuilt them inside the file. Both cases are kept in
`skill-evals/build-prototype/regression/build-prototype/known-failures.jsonl`.

**Suspected cause**: Suspected: the rule stands in one list, "Keep out real data,
APIs, latency, ...", without a reason or what to do when the user asks for them, so
the request wins.

**What was tried**: Nothing. The work that found this keeps skill texts
unchanged, because changing them while scoring would hide what the score
measures.

**Proposed next step**: In "Build one canonical product surface", say why the file
stays closed (everyone who opens it must see the same screens) and that it holds
when the request or the current page asks otherwise: show made-up data in the
API's shape and say so, and replace a network font or icon with one inside the
file. Then run
`node skill-evals/run.mjs --skill build-prototype --suite build-prototype --known-failures --cases real-api,cdn-page --reps 2 --variant <label> --model claude-sonnet-5-6 --access subscription --trial-usd 6 --timeout-s 1800 --max-usd 24`.
Move the cases that pass both runs into `cases.jsonl` and add their cells to
`cell-history.json`: the runner skips a case without cells.
