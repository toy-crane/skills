#!/usr/bin/env bash
# Counts the follow-up files left on each repository's default branch and tells whether their sum is
# within this spec's post-release limit. A repository that cannot be read never counts as a pass.
# usage: check-backlog.sh <owner/repo> [<owner/repo> ...]
set -euo pipefail

limit=109
if [ $# -eq 0 ]; then
  echo 'usage: check-backlog.sh <owner/repo> [<owner/repo> ...]' >&2
  exit 2
fi

# Prints the number of docs/follow-ups/*.md files, or fails when the repository cannot be read.
count() {
  local answer
  if answer=$(gh api "repos/$1/contents/docs/follow-ups" --jq '[.[] | select(.type == "file" and (.name | endswith(".md")))] | length' 2>&1); then
    echo "$answer"
  elif [[ "$answer" == *'(HTTP 404)'* ]] && gh api "repos/$1/contents" --jq 'length' >/dev/null 2>&1; then
    echo 0 # the files can be read and the folder is not among them
  else
    return 1
  fi
}

total=0
unread=0
for repo in "$@"; do
  if n=$(count "$repo") && [[ "$n" =~ ^[0-9]+$ ]]; then
    echo "$repo: $n"
    total=$((total + n))
  else
    echo "$repo: could not be read"
    unread=$((unread + 1))
  fi
done

echo "total: $total"
if [ "$unread" -gt 0 ]; then
  echo "undecided: $unread of $# repositories could not be read"
  exit 2
fi
if [ "$total" -gt "$limit" ]; then
  echo "fail: more than $limit"
  exit 1
fi
echo "pass: $limit or fewer"
