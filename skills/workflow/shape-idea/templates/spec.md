# Spec format

Write the spec in the user's language. Keep the headings `## Journey changes`,
`## Setup before implementation`, and `## Post-release check` and the labels
`Blocked by:` and `Issue:` in English exactly as below, because other skills and
scripts read them. A later session implements from this file alone, without the
conversation that settled it. Write behavior and decisions, and leave files,
functions, code structure, and steps to that session, which plans against the
code it finds.

```markdown
# {Title}

{What a person comes to this to do, and what this work gives up for that}

- [{source}]({path}) — {what it governs here}

Blocked by: docs/specs/{other}/
Issue: {tracker}:{id}

## User-visible outcomes
## Scope
## Acceptance criteria
## Settled constraints
## Assumptions
## Off limits
## Deferred points
## Remaining risks
## Journey changes
## Setup before implementation
## Post-release check
```

Write `None.` under a heading that has nothing.

- **Sources**: link the approved `prototype.html` and every decision contract
  this work depends on, because implementation loads only what the spec links.
  Say what each governs and leave its rules there.
- **`Blocked by:`**: one line for each folder that must finish first, whether or
  not the project has an issue tracker. Leave it out when nothing blocks.
- **`Issue:`**: only when the project's agent instructions have an
  `## Issue tracker` section and the user gave the ID. Never search for an issue
  or create one.
- **Acceptance criteria**: what someone can observe by using the product. For
  each one, look at whether an agent can check it with what the repository has.
  When it cannot, put what must be prepared outside the repository, such as a
  test account, under setup, bring what can be built inside it, such as seed
  data, into scope, and mark what only a person can judge, such as a tone. Work
  that adds or changes a model call, a prompt, or a skill's instructions gets a
  criterion for the quality of that output: what a good answer does, what must
  never happen, and where realistic inputs come from. When that output already
  runs and has to improve, give a metric and a target on held-out cases.
- **Settled constraints**: only what the user confirmed or handed to you, each
  with its reason.
- **Assumptions**: what you chose, which the user can override.
- **Off limits**: what this work must leave alone, and why.
- **Deferred points**: each with the one thing that brings it back: a date, a
  condition on other work, or an issue. When a post-release check falling short
  brings it back, write it as what that check does then. Behavior the product
  needs until the decision stands here, naming the decision that replaces it,
  and is marked interim wherever else the spec states it.
- **Journey changes**: one line for each journey this work adds, changes, or
  removes: which of the three, and who gets what done. A changed one gives the
  result before and after, a removed one the reason. Name no test and no code.
- **Setup before implementation**: work outside the repository, such as an
  account, a key, or a DNS record. An app, a tool, or a device to run it on is
  not setup. Give each item what is needed, the outcome it serves, and a done
  condition someone can see before this work is built, such as the state in the
  console or a direct API call. Never write a secret value.
- **Post-release check**: only a success measure the user set that needs real
  use, or a decision the user deferred until real use. Add none of your own.
  Give each check five lines: the metric, the pass criterion, the period in days
  after release, the measurement as a file path in this spec folder, and what to
  do when it falls short. Say what the measurement reads and that it prints pass
  or fail itself; implementation writes the file.
