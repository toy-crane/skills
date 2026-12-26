---
name: run-schedule
description: Run one scheduled job from its job file, `docs/schedules/<name>.md`, with nobody present, and report the result once to Slack in a fixed format. Use when a scheduler's prompt starts a job by naming its job file, or when the user asks to run a job file now, write one, or send a scheduled job's result in this format. Does not create or register a schedule.
---

# Run Schedule

Do what the job file says, then tell the person how it went in one Slack
notification they can judge from its title.

The job file and the repository's own instructions decide everything specific to
the job, such as how to handle pull requests and what may be merged. Where they
say more than this skill, follow them.

## Run the job

Read the job file the prompt names. When it does not exist, do not guess the
work: report the run as failed.

- **Do only the work in the job file.** Leave a problem you notice outside it
  as it is and put it under what to check.
- **Do not wait for an answer.** Nobody is there. Leave undone whatever a person
  has to decide, put it under what to check, and carry on with the rest. Tell
  every skill you invoke that no person is present.
- **Notify once, every time**, also when nothing changed and when the run
  failed partway. Send it last, when nothing is left to do.
- **Call done only what you confirmed.** Say in the summary which check was
  skipped and which work was not done.

## Send the notification

Hand the result to the script in this skill's folder. It writes the fixed parts,
so write no message of your own:

```bash
node <this skill's folder>/scripts/notify.mjs --status attention \
  --name 'Skill update' \
  --headline 'A new skill to install' \
  --summary 'Updated 18 skills and merged them. The security audit was skipped.' \
  --action 'Decide whether to install the new third-party skill.' \
  --action 'Review PR 12.' \
  --link 'PR 12=https://github.com/acme/app/pull/12'
```

| `--status` | When | `--headline` |
|---|---|---|
| `ok` | The work is done and nothing is left for a person. A run with nothing to change is `ok` | The result, such as "18 updated" |
| `attention` | Every step ran and a person has something to check, such as a check that ran but skipped its work | The most important thing to decide, which is also the first `--action`. The script counts the others |
| `failed` | A step in the job file could not run or did not finish, even when the others did | Where it stopped, such as "Stopped at the link check" |

- `--name` is the title of the job file. Write everything in the job file's
  language.
- `--headline` is a few words ending in a noun, never a sentence or a question.
  The person decides from it whether to open the message.
- `--summary` is one to three sentences on what was done and what was not. When
  nothing changed, leave it out: a step that had nothing to work on was not
  skipped.
- `--action` is one thing a person has to do, readable without the rest of the
  run. Repeat it for each.
- `--link` is a pull request, or the run's own record when you know its address.
- `--blocks` names a JSON file with a list of Slack blocks only this job needs,
  such as a table its job file asks for.

The script reads the address from `SCHEDULE_SLACK_WEBHOOK_URL`; never print that
value. `--print` shows the message without sending it.

When the script exits 2, correct the options it names and run it again. When it
exits 1, keep the finished work, do not send by another route, and say
in your final answer that the notification did not go out and why.

## Write a job file

Copy [the template](./templates/job.md) to `docs/schedules/<name>.md`. The time
belongs to the scheduler and the address to the environment, so neither goes in
the file. The scheduler's prompt then only has to say which skill and which job
file to read, by path where the environment does not load the repository's
skills by itself.

A job that runs as plain code uses the same script for its notification.
