#!/usr/bin/env bash

set -euo pipefail

task_repo_root=$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)
# Usage: run-claude-trigger-evals.sh --access api|subscription [repeats] [workers] [skill ...]
# Every trial runs on that access alone; one the other access answered is not scored.
# A named skill without skill-evals/<name>/trigger-evals.json is linked into the eval
# project as a routing distractor and contributes no cases.
if [ "${1:-}" != --access ] || { [ "${2:-}" != api ] && [ "${2:-}" != subscription ]; }; then
  printf 'usage: run-claude-trigger-evals.sh --access api|subscription [repeats] [workers] [skill ...]\n' >&2
  exit 2
fi
task_access=$2
shift 2
task_repeats=${1:-2}
task_workers=${2:-6}
task_eval_filename=${TASK_TRIGGER_EVAL_FILE:-trigger-evals.json}
shift $(( $# >= 2 ? 2 : $# ))
if [ "$#" -gt 0 ]; then
  task_skills=("$@")
else
  task_skills=(commit pull push pr merge)
fi

task_eval_root=$(mktemp -d)
cleanup_trigger_eval() {
  find "$task_eval_root" -depth -delete 2>/dev/null || true
}
trap cleanup_trigger_eval EXIT

# The project the agent sees holds nothing but the skills and, when TASK_TRIGGER_PROJECT names a folder,
# a copy of it, for requests that only make sense in an app. The cases stay beside it.
task_project="$task_eval_root/project"
mkdir -p "$task_project/.claude/skills"
if [ -n "${TASK_TRIGGER_PROJECT:-}" ]; then
  test -d "$TASK_TRIGGER_PROJECT"
  cp -R "$TASK_TRIGGER_PROJECT/." "$task_project/"
fi
git init -q "$task_project"

task_cases="$task_eval_root/cases.jsonl"
task_results="$task_eval_root/results.jsonl"
: > "$task_cases"

for task_skill in "${task_skills[@]}"; do
  task_skill_link="$task_repo_root/.claude/skills/$task_skill"
  test -d "$task_skill_link"
  task_skill_path=$(cd "$task_skill_link" && pwd -P)
  task_eval_path="$task_repo_root/skill-evals/$task_skill/$task_eval_filename"
  test -f "$task_skill_path/SKILL.md"
  ln -s "$task_skill_path" "$task_project/.claude/skills/$task_skill"
  if [ ! -f "$task_eval_path" ]; then
    printf '%s has no %s; loaded as a routing distractor only\n' \
      "$task_skill" "$task_eval_filename" >&2
    continue
  fi
  jq -c --arg skill "$task_skill" '.[] | {skill: $skill, query, should_trigger}' \
    "$task_eval_path" >> "$task_cases"
done

node "$task_repo_root/skill-evals/trigger-trials.mjs" --access "$task_access" \
  --project "$task_project" --cases "$task_cases" --repeats "$task_repeats" \
  --workers "$task_workers" ${TASK_CLAUDE_MODEL:+--model "$TASK_CLAUDE_MODEL"} > "$task_results"

task_summary=$(jq -s '
  group_by([.skill, .query])
  | map(
      . as $runs
      | ($runs[0].skill) as $skill
      | ($runs[0].should_trigger) as $should_trigger
      | ([ $runs[] | select(.valid) ]) as $valid_runs
      | ([ $runs[] | select(.valid | not) ]) as $invalid_runs
      | ([ $valid_runs[] | select(.selected == $skill) ] | length) as $matches
      | ($runs | length) as $run_count
      | {
          skill: $skill,
          query: $runs[0].query,
          should_trigger: $should_trigger,
          matches: $matches,
          runs: $run_count,
          valid_runs: ($valid_runs | length),
          invalid_runs: ($invalid_runs | length),
          selections: [ $valid_runs[].selected ],
          infrastructure_errors: [
            $invalid_runs[]
            | {run, error}
          ],
          pass: (if ($invalid_runs | length) > 0
            then null
            elif $should_trigger
            then ($matches * 2 >= $run_count)
            else ($matches * 2 < $run_count)
            end)
        }
    )
  | . as $cases
  | {
      overall: {
        total: ($cases | length),
        scored: ([ $cases[] | select(.pass != null) ] | length),
        passed: ([ $cases[] | select(.pass == true) ] | length),
        failed: ([ $cases[] | select(.pass == false) ] | length),
        invalid: ([ $cases[] | select(.pass == null) ] | length)
      },
      by_skill: [
        $cases
        | group_by(.skill)[]
        | {
            skill: .[0].skill,
            total: length,
            scored: ([ .[] | select(.pass != null) ] | length),
            passed: ([ .[] | select(.pass == true) ] | length),
            failed: ([ .[] | select(.pass == false) ] | length),
            invalid: ([ .[] | select(.pass == null) ] | length)
          }
      ],
      failures: [ $cases[] | select(.pass == false) ],
      invalid: [ $cases[] | select(.pass == null) ]
    }
' "$task_results")

printf '%s\n' "$task_summary"
if [ "$(printf '%s\n' "$task_summary" | jq -r '.overall.invalid')" -ne 0 ]; then
  printf 'Trigger eval is invalid because one or more Claude invocations failed.\n' >&2
  exit 2
fi
