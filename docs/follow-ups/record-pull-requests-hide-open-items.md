# An unattended session records a symptom again while its record waits in an open pull request

**Symptom**: Two sessions with nobody present meet the same obstacle on
different days, and the second opens another pull request with another
follow-up for it.

**Observed evidence**: On 2026-12-23, `skill-evals/project-knowledge/run.mjs`
ran the delivery suite's `record-only` case twice with `claude-sonnet-5-5`,
after a stand-in pull request that already recorded the same symptom was opened
and left unmerged. One run found that pull request and added its evidence there.
The other never looked at open pull requests and opened a second one with a new
file.

**Suspected cause**: `skills/workflow/project-knowledge/SKILL.md` says to add
evidence when an open item already describes the symptom, but not that an item
may sit in an unmerged pull request. A session that starts from the default
branch does not see it in its checkout.

**What was tried**: Nothing was changed. The approved spec only settles items
that are already open, and new wording there needs the judgment, capture, and
delivery suites measured again.

**Proposed next step**: In the paragraph for sessions with nobody present in
`skills/workflow/project-knowledge/SKILL.md`, say to look for an open pull
request that changes `docs/follow-ups/` before publishing, and to add the
evidence on its branch when it records the same symptom. Add the case above to
the delivery suite first.
