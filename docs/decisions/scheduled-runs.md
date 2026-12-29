# Scheduled runs

## Decisions

- What governs a scheduled run is split by who changes it. One shared skill
  holds the broad rules every run follows, the notification template, and the
  script that sends it. Each repository holds what its job does and every
  detailed rule in `docs/schedules/<name>.md`. The scheduler holds only the time
  and a pointer to both.
- The shared skill carries broad rules only. A rule about pull requests,
  merging, or a particular product belongs to the repository.
- The shared skill never chooses where a notification goes. The person running
  the schedule decides by supplying a Slack webhook address.
- The notification's title is the status, the job's name, and the one thing that
  matters: the result, what to decide, or where it stopped. It leaves out the
  date, which Slack shows. The script writes every fixed part and refuses a
  status its content contradicts.
- A notification sent from a Claude Code cloud session, self-hosted runners
  included, ends with a link that opens that session, so the person can answer
  where the work was done. The script adds it, not the agent. A job that runs as
  plain code has no session, so its notification has no such link.
- The shared skill covers a run, not creating or registering a schedule.

## Boundaries

- This repository is public, so the skill and its examples carry no real channel
  name, schedule list, or webhook address.

## Why

One prompt per schedule mixed rules, work, and notification format, so formats
drifted and a format change meant editing every prompt. A skill reaches every
repository through the existing update path and can carry a script, which lets
jobs that run without a model send the same notification.

The script takes options rather than JSON on standard input. On 2026-12-26 the
first eval had the agent pipe JSON through a heredoc: Claude Code 2.1.358
refused that command in all ten runs ("A quote after an opening brace in this
command can't be checked before it runs"), and one run never sent its
notification. With options, twelve runs of twelve sent it once.

## Reconsider when

- New schedules keep arriving without a job file or a notification, which would
  justify covering registration too.
- A notification goes missing and nobody notices for more than a day. A run that
  never starts cannot report itself; for now its missing notification is the
  sign.

## Still-rejected alternatives

- Keeping the rules and template as notes in one private repository: they could
  not carry the sending script, so each repository would write its own.
- Keeping every job description in one place: it drifts from the code it
  describes.
