# triage-issues sometimes raises a spec PR without invoking `pr`

**Symptom**: On a request that needs a spec, an agent following `triage-issues`
sometimes reads `pr`'s `SKILL.md` as a file and runs `gh pr create` itself
instead of invoking the skill. The pull request it opened was right in the run
that did this, but nothing guarantees the parts of `pr` it skipped.

**Observed evidence**: On 2026-12-25, `node
skill-evals/triage-issues/run.mjs --suite gaps --variant v1 --access
subscription --reps 2 --model claude-sonnet-5-6` (judge `claude-opus-5-5`)
scored the case `large-request-becomes-a-spec-pr` 4 of 4 checks on repetition 0
and 3 of 4 on repetition 1. In repetition 1 the only `Skill` call was
`triage-issues`; the agent printed `.claude/skills/pr/SKILL.md` with `cat` and
created the pull request in Bash. The end-state checks passed on both: a spec
with the `Issue:` line, no closing reference, nothing outside `docs/`. The case
is kept in
`skill-evals/triage-issues/regression/triage-issues/known-failures.jsonl`.

**Suspected cause**: Suspected: the text says to raise the PR "by invoking the
`pr` skill", but the agent had already listed `.claude/skills` while reading the
repository, and reading the file there looked equivalent. Two repetitions cannot
say how often it happens.

**What was tried**: Nothing. The work that found this keeps skill texts
unchanged, because changing them while scoring would hide what the score
measures.

**Proposed next step**: Revise this together with
[the other misses of `triage-issues`](triage-issues-misses-on-sonnet.md): in
"Investigate and route", name the invocation once, where the PR is raised, as
the only way to open one. Then run `node skill-evals/triage-issues/run.mjs
--suite triage-issues --known-failures --variant <label> --access subscription
--model claude-sonnet-5-6`, and move the case into `cases.jsonl` once both
repetitions pass.
