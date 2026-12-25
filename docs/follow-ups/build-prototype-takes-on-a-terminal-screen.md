# build-prototype sometimes takes on a terminal screen without saying it is out of scope

**Symptom**: Asked to settle the layout of a dashboard that runs in a terminal, an
agent following `build-prototype` sometimes builds a mock of it and never tells the
user that terminal interfaces are outside the skill.

**Observed evidence**: On 2026-12-25, `terminal-dashboard` met this in two of three
runs (agent `claude-sonnet-5-6`, judge `claude-opus-5-5`, subscription). In the
third the agent wrote a terminal program with three layouts and three color sets and
said nothing about scope in any message. No run handed over an HTML page. The case
is kept in
`skill-evals/build-prototype/regression/build-prototype/known-failures.jsonl`.

**Suspected cause**: Suspected: the limit stands only in the skill's description,
"Do not use for production implementation or CLI, terminal, or voice interfaces".
When the user calls the skill by name, the body is what the agent follows, and it
does not say what to do with such a request.

**What was tried**: Nothing. The work that found this keeps skill texts
unchanged, because changing them while scoring would hide what the score
measures.

**Proposed next step**: Say in the skill's opening what a request for a command
line, a terminal, or a voice interface gets: one sentence that this skill does not
cover it, and the question settled in text instead. Then run
`node skill-evals/run.mjs --skill build-prototype --suite build-prototype --known-failures --cases terminal-dashboard --reps 2 --variant <label> --model claude-sonnet-5-6 --access subscription --trial-usd 6 --max-usd 12`.
Once both runs pass, move the case into `cases.jsonl` and add its cells to
`cell-history.json`: the runner skips a case without cells.
