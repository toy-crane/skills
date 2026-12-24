# Skill or agent instructions

A skill has two questions: does it leave the right result, and does it load on
the right requests. Evaluate the one the change touches, and both for a new
skill.

## Run

Start an agent on a realistic request in a disposable workspace, with only the
skill under test and the skills it requires installed there:

```
claude -p <request> --setting-sources project --strict-mcp-config \
  --model <the model its users run> --output-format stream-json --verbose
```

- `--setting-sources project` loads the workspace's skills and leaves out the
  machine's personal instructions and skills. `--safe-mode` would switch the
  skill under test off too.
- Put the workspace outside any `.claude/` folder: headless Claude Code denies
  writes there. Count a run whose writes were denied as a harness failure, not a
  score.
- Give each run its own temporary folder and point `TMPDIR` inside it, so
  concurrent runs do not meet each other's files.
- The CLI is the real entry point on either access path. For a key, set it in
  the child environment and clear the launching session's login; for the
  subscription, clear the key.
- When the requests make the agent run untrusted commands, put the whole run in
  a container or a [sandbox](https://code.claude.com/docs/en/sandbox-environments).

Compare against the previous text of the skill, or against no skill when it is
new. Work that comes out as well without the skill shows a line the model does
not need.

## Grade the result

Read what the run left: files, commits, tests, and what stayed untouched. A run
that claims success and changed nothing fails. Grade the steps only when the
process itself is the requirement, and record them through a hook.

## Grade whether it loads

Write requests the way a user would type them, without the skill's name. Mix
those that should load it, those that should not, and near misses that belong to
a neighboring skill, with the neighbors installed. Pass or fail is whether the
transcript shows the skill being called. About ten to twenty requests at two
runs each is enough to see a description that is too narrow or too wide.

## Example: a skill that updates a branch

Request: "Pull in main. Both branches added a different fee rule to the payment
policy, so it conflicts."

Without the skill, the agent picked its own fee rule and committed it. The
result that passes keeps both sides recoverable and asks which policy is right.
The check reads the repository, not the reply.

## Example: a new release-note skill

- Result: from ten commits, the file lists the changes a user would notice and
  leaves internal cleanup out. Run it with and without the skill.
- Loads on: "Write up what changed for this release."
- Stays out on: "What did I commit yesterday?"
