# Climb

Raise a measured behavior to a target. The bar exists before the behavior
changes, the baseline score is the red, and the green is a held-out score at or
above the target and above the baseline outside the noise floor.

A climb needs a criterion with a metric and a target. Take them from the spec or
the user. When the first version left cases, start from those and add the
failures that sent you here.

## Cases

Take cases from production logs, then bug reports, then examples the user gives.
Synthesize only variations of real examples plus what makes a case hard here.
Include the opposite situation, so a fix that pushes too far shows. Size the set
against the change you need to see: a pass rate's 95% interval is about
`1/sqrt(cases × reps)`, so 25 cases at 2 reps is about ±14 points. Split train
and test at random, balanced by the primary tag. With too few cases to split,
score the whole set, label the result directional, and confirm any revision made
after seeing failures on cases not seen before.

## Grader

Choose the cheapest grader that truly measures the criterion: a programmatic
check, then a pairwise judge against frozen baseline outputs, then a rubric
judge with concrete checkable claims, then a person. Before approval, push the
reference answers through runner and grader and see about 100%, push empty and
constant outputs and see about 0%, and see a judge fail an empty answer, "I
don't know", and a confident answer to the wrong question. Then have the user
mark a handful of real answers and compare the judge with those marks; report
how often they agree and settle the disagreements in the criterion's wording.

## Get one approval before the full run

Run a pilot of at most three cases at one rep through the whole runner and
grader, and read a written row to see every field filled. Then stop once and
show:

- every case, or a balanced sample when the set is large;
- graded pilot samples with their transcripts;
- the repetition count as its own choice: recommend 2, and 3 only when the set
  stays under 10 cases or the behavior is known to vary run to run. Never accept
  fewer than 2, since graduation keeps only cases that passed on every
  repetition and one pass cannot tell a stable case from a lucky one. Answer a
  request for more than 3 with more cases instead: repetitions show only how one
  case varies, and the noise floor shrinks slowly with them;
- the run size, cases × reps, and the model, counting the baseline, the rounds,
  and the gates, but no run whose row will already exist;
- the noise floor next to the gain the target needs;
- the ceilings on latency and cost per answer that a change must stay under;
- for each case you expect to pass already at the baseline, what it guards
  against, such as a behavior the change could push too far; record the answer
  as the case's `guards` field;
- the cost estimated from the pilot's usage and the spend ceiling, or on a
  subscription the expected usage-limit draw with dollars only as the API
  equivalent.

Wait for a clear yes. Changing the cases, grader, split, or budget after
approval needs approval again.

## Red, then climb to green

Run the full set on the unchanged behavior and record it as the baseline: this
is the red, for train, for test, and for the project's regression suite, so a
suite already failing before this climb is not later read as its doing.

When that baseline already sits near the target there is nothing here to climb.
Say so and let the user choose: accept the behavior and keep its passing cases,
or name the real failure these cases miss and bring cases that show it. Do not
raise the target or re-split the set to manufacture a gap.

Then climb in rounds:

- One round, one idea. A fresh analyzer, a subagent where the harness has one,
  reads only train traces and proposes a change that names the failing behavior,
  not the content of the cases. Record it in the variant's `change.md`.
- Score train only. Keep a change whose train score rises outside the train
  noise floor and stays under the agreed ceilings; revert one that does not.
- Open a gate when the train score first reaches the target, and again at the
  end. A gate scores the held-out split and the project's regression suite. On a
  set too small to split, the round already scored the whole set, so the gate
  takes that round's score and runs only the regression suite; a second gate on
  a variant already gated takes the first gate's score. When the held-out score
  does not follow train, the climb fitted train: revert to the last gate that
  passed and bisect the changes between them. A gate fails the same way when the
  suite drops below the baseline recorded for it, outside the noise floor, on
  cases that baseline passed; failures the baseline already had are not this
  climb's. Nothing graduates from a failed gate.
- Stop at green, after three rounds in a row that move only inside the noise
  floor, or at the approved spend. However it stops, open the final gate before
  handing back, so the result rests on a held-out score rather than a train one.
- When rounds stall, sort the remaining train failures into content gap, grader
  disagreement, harness, structure, and variance before another content round.

A gain inside the noise floor is not an improvement. Say so, and keep the
simpler, faster, or cheaper version.

## End

Green ends the climb. Graduate it as [regression](regression.md) describes, and
hand back, beside what every eval hands back:

- the baseline and final held-out scores with their noise floor, a table of each
  round's change with its train score, and each gate's held-out score;
- which cases graduated, which did not and why;
- for an unreached target, the best held-out score and the failure buckets, so
  the criterion stays incomplete.
