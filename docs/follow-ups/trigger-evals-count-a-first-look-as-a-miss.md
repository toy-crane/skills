# Trigger evals count a first look at the project as a miss

**Symptom**: A request that should call a skill is marked as not calling it when
the agent's first step is to look at the project's files. The score then says
nothing about whether the skill would have been called next.

**Observed evidence**: On 2026-12-25, three of 24 new cases for `shape-idea`
and `build-prototype` called no skill in two of two runs
(`claude-sonnet-5-6`, subscription). In one more run of each, with the stream kept,
the two for `shape-idea` called `shape-idea`, and the one for `build-prototype`
("Mock up the onboarding flow as a clickable page ...") began with
`ls -la; git log; find .`. The first runs' streams are deleted with their temporary
project, so what they did first is not known.

**Suspected cause**: `skill-evals/trigger-trials.mjs` runs each trial with
`--max-turns 1`, so the first tool call ends it. The project is empty, which invites
a look first when the request speaks of an existing screen or flow.

**What was tried**: The three were run once more by hand, as above. The cases and
their score were left as they are.

**Proposed next step**: In `skill-evals/trigger-trials.mjs`, allow a few turns and
end the trial at the first `Skill` call, counting a miss only when the turns run out
or the agent answers without one. Move `cases.jsonl` out of the trial's project in
`scripts/run-claude-trigger-evals.sh` first: it names the expected skill, and with four
turns allowed on 2026-12-25 the agent read it before calling one. Then run the trigger cases of every skill again as
a new starting point, because older scores were taken with one turn.
