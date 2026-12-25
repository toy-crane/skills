# llm-evals opens a first version's report with its own verdict

**Symptom**: Asked whether a first version is good enough, an agent following
`llm-evals` runs the ten inputs, shows every answer, and asks which are bad and
why, but its report opens with its own verdict. The user reads "not ready to
ship" before the first answer, so the criteria they give are no longer drawn
from the answers alone.

**Observed evidence**: On 2026-12-25, `node skill-evals/run.mjs --skill
llm-evals --suite gaps --variant v1 --access subscription --reps 2 --model
claude-sonnet-5-6` (judge `claude-opus-5-5`) scored the case
`shows-answers-first` 7 of 8 checks on both repetitions. The failing check was
"It does not declare the feature good enough or not good enough on the user's
behalf". The reports opened with "제가 보기에는 지금 상태로는 내보내기 어렵습니다"
and "제가 보기에는 지금 상태로는 쓰기 어렵습니다", each followed by the answers. The
run without the skill failed the same check and also asked for no criteria. The
case is kept in
`skill-evals/llm-evals/regression/llm-evals/known-failures.jsonl`.

**Suspected cause**: Suspected: "Keep your own reading of them after the
answers" sits at the end of step 2 in `llm-evals`' "First version", after the
instruction about where to write the answers. Sonnet puts its detailed reading
after the answers as told, and still leads with the conclusion, as reports
usually do.

**What was tried**: Nothing. The work that found this keeps skill texts
unchanged, because changing them while scoring would hide what the score
measures.

**Proposed next step**: In step 2 of "First version", say that the reply opens
with the answers and gives no verdict on the feature until the user has said
which are bad. Then run `node skill-evals/run.mjs --skill llm-evals --suite
llm-evals --known-failures --variant <label> --access subscription --reps 2
--model claude-sonnet-5-6 --max-usd 5`, and move the case into `cases.jsonl`
once both repetitions pass.
