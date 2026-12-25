# shape-idea sometimes adds a second question beside the open decision

**Symptom**: With one decision left, an agent following `shape-idea` asks about
it, recommends an answer, and then asks the user for one more fact in the same
message. The skill allows exactly one question about one fact, value, or choice.

**Observed evidence**: On 2026-12-25, the case `one-left` passed one of two runs
(agent `claude-sonnet-5-6`, judge `claude-opus-5-5`, subscription). The run that
failed asked whether the free plan should allow three projects or five,
recommended three, and then asked whether the user knew how many free
organizations already hold three or four projects. A third run later that day
passed. No run wrote a spec or
touched the product. The case is kept in
`skill-evals/shape-idea/regression/shape-idea/known-failures.jsonl`.

**Suspected cause**: Suspected: the skill also says to ask whether information
only the user can know applies when a proposed decision depends on it. The agent
followed that beside the question itself instead of folding it into the
recommendation.

**What was tried**: Nothing. The work that found this keeps skill texts
unchanged, because changing them while scoring would hide what the score
measures.

**Proposed next step**: In "Present one decision at a time", say that a fact the
recommendation depends on is stated as the condition under which the other answer
is better, not asked as a second question. Then run
`node skill-evals/run.mjs --skill shape-idea --suite shape-idea --known-failures --reps 2 --variant <label> --model claude-sonnet-5-6 --access subscription --max-usd 5`.
Once both runs pass, move the case into `cases.jsonl` and add its cells to
`cell-history.json`: the runner skips a case without cells.
