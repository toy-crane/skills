---
name: llm-evals
description: Judge and improve LLM output with evals. Use when the user asks whether an AI feature, prompt, classifier, extractor, summarizer, chatbot, agent, or skill is good enough, how accurate it is, which of two prompts is better, or to raise its quality score toward a target, and when work adds or changes a model call, a prompt, or a skill's or agent's instructions, whether `implement` hands it over or the user asks. Also use to check that a skill triggers on the right requests, and to audit a regression suite when the user asks which eval cells still earn their run, why a regression run costs so much, or to slim, prune, or demote the suite. Not for deterministic code, which `tdd` covers.
---

# LLM Evals

Let a person decide from real answers whether an AI result is good enough to
ship, whether a change made it better, and whether it still works later.

An eval is finished when all three hold:

- a person has seen real answers and agreed to the criteria they are judged by;
- the result meets those criteria, or each remaining failure is named and
  accepted or left open by that person;
- the cases that passed are kept where the next change will find and rerun them.

Choose the lightest eval that settles the question. How many cases, which
grader, and how careful to be are yours to judge from what a failure would cost.
These five hold whatever you choose:

1. **Cost before runs.** Show the access path, the number of runs, and the
   expected cost, and wait for a yes, before the first run that draws money or
   plan usage.
2. **The real entry point.** Run what the product runs. Never rebuild the model
   call from a prompt you found.
3. **Nothing personal in the run.** The model sees only what the product or the
   skill under test would give it, not the machine's own instructions.
4. **The bar stays put.** Reach a pass by changing the behavior. Changing cases,
   criteria, or a grader after they were agreed needs agreement again.
5. **Unseen cases decide "better".** Cases read while fixing show what to fix;
   they never prove the improvement alone.

Read `GLOSSARY.md` and `docs/decisions/README.md` when the project has them, and
load only the decisions that govern the behavior under evaluation. Surface a
conflict between code, spec, and a decision instead of choosing silently.

## Choose the question

| Question | When | Do |
|---|---|---|
| Is it good enough? | A first version, or a behavior nothing has evaluated yet | [First version](#first-version) below |
| Did it get better? | A known failure to fix, a score to raise, models or prompts to compare | [climb](references/climb.md) |
| Does it still work? | A change touches behavior an existing suite guards | [regression](references/regression.md) |
| Does the suite still earn its cost? | The user asks to check over a regression suite itself, or to make it cheaper or smaller | [audit](references/audit.md) |

An audit follows its own file instead of the rest of this one: it reads recorded
results and runs nothing.

Start with the first version unless there is a measured reason to climb: a
failure seen in real use, a handed target the current behavior misses, or a
comparison whose answer depends on a number. When the project already holds an
eval for the same behavior, extend it instead of building another.

A criterion handed over with a metric and target uses them as the bar. One
handed over without them starts at the first version, where the user agrees to
the bar after seeing answers; you propose it and the user sets it. Code whose
right answer an assertion can decide, such as sorting or a date format, goes to
an ordinary test, and this skill builds nothing for it.

## Choose what runs

Read the one that fits. Each says what to run, what to compare against, and what
to grade, with an example.

- An app feature that calls a model: [app feature](references/app-feature.md)
- A skill or an agent's instructions: [skill](references/skill.md)
- A prompt with no app around it: [prompt](references/prompt.md)

## Show the cost

Check what exists without printing a secret: an API key in the environment or in
the env file the product reads, a logged-in `claude` or `codex` CLI, and a plan
sign-in the project already wires into its evals. Then ask once, in one message:

- **Path.** API key: the real request, billed per use. Some Claude plans include
  [monthly API credits](https://platform.claude.com/docs/en/about-claude/api-credits-for-subscribers)
  the user must claim. Subscription: drawn from the plan's limits, shared with
  the user's own work. Say what this path leaves out, from the file you read
  above.
- **Size.** Inputs × repetitions × versions compared, and the model. Count the
  judge's calls too, priced at the judge's own model: a judge often costs many
  times the model it grades.
- **Expected cost.** Dollars on a key, or the likely share of the limit on a
  subscription with the API-equivalent dollars beside it. Before anything has
  run, estimate from prompt length and list price and call it an estimate; after
  the first runs, use their recorded usage. When that puts the rest above what
  the user approved, give the new figure and ask before going on.

Recommend the subscription for repeated rounds when it reaches the same model,
and the API for the last check before release and for any claim about speed or
cost. Compare scores only within one path. Without a key, offer the subscription
instead of stopping. With neither, stop and name both setups, a key placed where
the product reads it or a CLI login, and never take a key in chat.

Run trials concurrently on either path: one at a time draws the same usage and
only takes longer. When a limit or the approved spend is reached, stop and say
so. A trial the limit cut off is not a fail: it stays out of the score, and a
later run fills it. Move to the other path only when the user says to.
Afterwards record the path that actually served the runs with their usage. A
stream event metered against a plan window such as `five_hour` means the
subscription served it, even when the key was set.

## First version

The user does not know the bar yet, so find it from answers.

1. **Collect about ten realistic inputs.** Take them from real use, then bug
   reports, then examples the user gives, then ones you write, labelled as
   yours. Cover the ordinary request, the opposite situation where the feature
   should hold back or do nothing, and the one whose failure would hurt most.
   A case follows what a user would really send, not a failure you imagined.
2. **Run each once and show the answers.** Read [runner](references/runner.md)
   before writing the code that runs them. Write each input and its whole answer
   into your reply itself. The user does not see what a command printed, so
   "the output above" shows them nothing; give a file instead only when the
   answers are too long for one reply. Open the reply with the answers, and
   leave whether the feature is good enough to the user.
3. **Ask which are bad and why.** Then write each reason as one criterion that a
   reader could pass or fail without asking what it means: the principle, not
   the wording of that case. Name separately what must never happen, and any
   ceiling on speed or cost that matters to the product. What the user or the
   spec already ruled, such as "answer only from this guide", is a criterion
   from the start: name it with the plan, before any answer exists, and ask only
   about what the answers revealed.
4. **Build the grader.** Use code for whatever code can decide, and a judge
   model, other than the one under test, for meaning. Check it against the
   user's own good and bad marks and against an empty answer. Where it
   disagrees with the user, fix the criterion's wording and show the change.
5. **Fix and rerun.** Change the behavior for the failures, then run the whole
   set twice. After two such fixes, stop and show what still fails. Once the set
   passes, run about five inputs you did not fix against, once, to see whether
   the fix holds beyond the set. Report a failure there; do not start another
   round on it yourself. Ship when nothing that must never happen happened and
   the user has accepted any other failure by name.
6. **Keep what passed.** Read [regression](references/regression.md), then move
   only the cases that passed both times, with their grader, and start the log
   and the cell history it describes. Failing cases and answers do not go in.

A first version that already passes is ready to ship. Say so and keep its cases;
harder cases are worth finding only when real use produces them. When failures
survive the two fixes, or the harm of a miss is high, offer the user a
[climb](references/climb.md) with these cases as its start.

After release, answers from real use that fail become new cases, added to the
suite once the fix passes them.

## Put it in one place

Keep one eval root per app, in the repository that holds the behavior, so a
prompt and its cases change together. Use the root the project's agent
instructions name, else the folder its existing evals sit in, else `eval/`
beside the code that calls the model. Never put it inside a folder that ships to
users, such as a skill's own folder.

```
<eval root>/
  README.md             features covered, how to run, access path
  <runner>              one runner; each feature is a target it can select
  regression/
    <feature>/          cases.jsonl, the grader, and what the grader reads
    log.md              one line each time cases enter or leave
    cell-history.json   per-cell results of regression runs
  <work name>/          one improvement in progress, deleted when it ends
  samples/              anonymized material several features share
```

Name a regression folder for the feature, prompt, or skill it guards, not for
the spec or task that created it, because those end and the feature stays. A
second piece of work on the same feature adds to its folder. It holds only cases
that passed: until then, inputs, answers, and the grader being built live in the
work's own folder. Add a feature to
the existing runner rather than copying the runner; [runner](references/runner.md)
says what it must do and record. Record the root in
`AGENTS.md`, and in `CLAUDE.md` too when that does not load `AGENTS.md`.

Commit cases, graders, the runner, and everything under `regression/`. Leave
model answers, traces, and variant folders uncommitted. Anonymize cases taken
from real users, and keep them only in a private repository.

## Hand back

- the answer to the question: ship, better, or still working, and what was seen;
- the criteria, who agreed to them, and the failures left open;
- the behavior change, with before and after scores when there was a baseline;
- the path that served the runs and what they drew, judge calls included;
- where the cases live and the command that reruns them.

Reached without a user to ask, such as in an unattended run, use the approved
spec's criteria and spend, build nothing beyond them, and report any criterion
the spec does not settle as waiting for the user.
