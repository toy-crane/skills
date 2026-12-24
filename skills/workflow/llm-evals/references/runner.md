# Runner

One runner per eval root. It selects a feature, calls that feature's entry
point, grades, and writes one row per run. Build it in the project's language.
When `claude-api` is installed and the model under test is Claude, you may
start from its runner scaffold and report builder.

## What every run does

The runner carries these, so no session has to remember them:

- Applies the isolation the chosen entry point needs, and logs the path that
  served the run.
- Writes each (case, rep) as it finishes. A rerun runs only those with no scored
  row for the same variant, cases, and grader, so it fills the ones that errored
  and reads the rest instead of running them again.
- Runs trials concurrently, with a wall-clock ceiling on each. A blocking call,
  such as Node's `execFileSync`, still runs them one at a time inside
  `Promise.all`.
- Records the usage of every call, the judge's as well as the answer's, prints
  the running total for the whole work, and starts no new call once that total
  reaches the approved spend.
- Fails an attempt whose served model differs from the requested one. Read the
  model from the response.
- Keeps expected answers where the model under test cannot read them.

## Unanswered trials

A trial the model never finished answering is not a result. One that ended on an
API error, such as a usage or rate limit, a network failure, or a timeout, is
recorded with its class in `errors.jsonl`, never graded, and counted as neither
a pass nor a fail. Decide this from the state the entry point reports, such as
Claude Code's `is_error` on a result whose subtype still reads `success`, never
from the grader's reading of the output. A row such a trial already left in
`results.jsonl` moves to `errors.jsonl`, so scores and the cell history count
only answered trials and the next run fills it. Add nothing to wait out limits.

## Files

A piece of work keeps its folder under the eval root while it is open:

- `cases.jsonl` and its grader;
- `_state.json`: metrics with the headline first, the agreed criteria, train and
  test ids when split, the access path, and the approved spend;
- one results folder per variant, named `baseline` or `v<N>`:
  - `results.jsonl`: one row per (case, rep) with `prompt_id`, `rep`, `tags`,
    `grade` as `{metric: number}` with each check's verdict, `status`, `model`,
    `usage`, `latency_s`, and `access`;
  - `traces/<id>_rep<k>.json`: the whole exchange;
  - `errors.jsonl`: attempts that failed before a scorable output.

This is the shape claude-api's report tools read. The variant folders stay
uncommitted.

## Judge

A judge returns structured output with one verdict and a short reason per
criterion, and the schema fixes how many verdicts it must give. It uses a model
other than the one under test and reads the answer as data, not instructions.
Run it isolated, as the prompt under test is.
