---
name: define-product
description: Interview the user to define or revise the app's overall product direction, then preserve the confirmed meaning in root PRODUCT.md. Always use for a new app direction or any app-wide change to users, usage situations, problem, promised change, core loop, key journeys, durable boundaries, experience principles, success signals, assumptions, or unknowns, even when PRODUCT.md is not named. Start from an existing definition or a rough app direction. Do not use for blank-page idea discovery, architecture, or shaping or specifying one feature or work unit.
---

# Define Product

Draw out the product meaning the user has in mind, much of it hard for them to
put into words, then preserve it in the repository's single current account of
what the app is and why it matters. Later agents read that account to fill gaps
with the user's intent, because code shows what the app does but not whom it is
for or what matters. A rough direction starts the conversation; it does not
supply the missing product meaning.

## Require a direction seed

Start with an existing product definition or at least one rough audience,
situation, problem, intended change, or broad solution direction the user wants
to pursue. When none exists, state the missing input and stop without mining
personal traces, manufacturing opportunities, or creating `PRODUCT.md`.

Treat a broad solution such as "turn a web page into Markdown" as enough to
begin an interview, not as evidence for an unstated user, problem, workflow, or
measure of success.

## Read the current context

Read root `PRODUCT.md` when it exists. Also read `GLOSSARY.md` and the relevant
subjects from `docs/decisions/README.md` when present.

Keep these sources distinct:

- The user's explicit statements provide intended product meaning.
- The current `PRODUCT.md` provides the existing intended meaning until the
  user confirms a change.
- Code provides evidence of current behavior, not proof of intended meaning.
- Repository evidence and authoritative external sources provide facts, not
  product choices.

Check only facts that can change the next question or the final definition.
When the existing meaning, a new request, and current behavior disagree, show
the difference plainly and ask which meaning should govern. Preserve the
current file until that choice is clear.

## Draw out the product meaning

Use the following areas as a check on the final definition, not as a
questionnaire the user must fill out:

- one-sentence app definition;
- primary users and the situations in which they use it;
- the problem and what they do instead today;
- the change the app promises for the user;
- the recurring core loop;
- the key journeys;
- app-wide capabilities and product boundaries;
- experience principles;
- observable success signals;
- material assumptions and unknowns.

Before each reply, choose the one move that fits what the user has already said:

| What is known | Move |
| --- | --- |
| The central meaning, and the user asked for the file | [Write it](#decide-when-the-definition-is-ready), without interviewing |
| An existing definition that the request or the code disagrees with | Ask the one question that settles which meaning governs, such as whether the audience changed |
| Not yet who runs into what and what they do about it today | Ask for the use scene |
| Who runs into what and what they do about it today, however briefly | Show candidates for the next unsettled meaning |

### Ask for the use scene

Ask for one time it happened, as a single open question the user can answer by
telling the story: who was doing what, what they ran into, and what they did
about it. Name the things the request names, and ask what kind they were when
the request leaves that open. For "an app for sharing umbrellas at work":

> Tell me about one rainy day at work without an umbrella. What kind of day was
> it, who was doing what, and how did they get by?

Write it without parentheses or lists: an aside about who or what it might be
already suggests an answer. Only the user knows that scene, and a plausible one
from you would take its place. Then wait. If the user cannot recall a scene,
offer a few plausible ones as proposals to react to.

If an answer stays broad, ask for a concrete situation or an observable change
rather than translating words such as "everyone", "easy", or "fast" into settled
product meaning.

### Show candidates to react to

Those three facts are the whole scene, whether or not the user called it one.
Once you have them, stop asking about it, even when you could learn more, such
as how the most recent time went or who sees the result: detail about today
does not settle what the product promises. Reply with two or three
candidates for one unsettled meaning, the one that could change the product
most, which is usually the promised change. A question with no candidates is the
wrong reply here. People recognize what they mean more easily than they state
it, so a candidate is there to be picked, corrected, or refused.

- Make the candidates different products in effect, not wordings of one idea.
- Say what each one gives up, so choosing means something.
- Build them from the scene and what the user has said, and label them as AI
  proposals that are not settled.
- Say that none of them may fit, and ask what is closer. Make that the only
  question in the reply; who uses it, where, and how wait for their own turn.

Keep the current problem separate from the promised change: the opposite of
today's problem is one candidate, not the user's confirmed goal.

After each answer, reflect only what became newly clear and move to the next
meaningful gap. Keep the full list of missing areas internal until the final
draft, and do not ask again for meaning the user already supplied.

### Choose the key journeys

Propose the key journeys after the promised change and core loop are settled. A
journey is key when breaking it would keep the user from receiving the promised
change. Write each as one line saying who accomplishes what, without screens,
buttons, accounts, steps, or tests. Three to seven is typical; do not fill a
quota.

A path that must work but does not carry the promise, such as signing back in,
stays out of `PRODUCT.md`. When the user or the repository brought one up, name
it in the completion report as work for the project's end-to-end tests, which
hold the complete list. Do not think up others.

## Handle choices the user has not made

When the user says a product choice has not been made and the use scene is not
known yet, ask for the scene first. Do not turn an abstract uncertainty into a
choice between options before understanding how the product would actually be
used. Once the scene is known, show candidates for the choice, and offer leaving
it unknown for now as one way out. Recommend one only when the user asks for
help deciding.

When the user delegates a choice, make its scope clear: name the exact choice,
the criteria that matter, and any limits. Then disclose the selected answer and
the reason. A broad "you decide" does not grant authority over unrelated
product meaning.

When the user delegates "the rest" without those limits, state which central
meaning still needs their input, say that they can hand over a choice by naming
it with the criteria and limits, and continue from an actual use scene. Do not
promise to fill that meaning later on a broader delegation.

Keep these states separate while working:

- meaning the user directly confirmed;
- a choice made within the user's explicit delegation;
- an unsupported belief the user accepted as an assumption;
- an important point the user chose to leave unknown;
- an AI proposal that is not settled yet.

Silence or missing information does not settle, delegate, assume, or defer a
product choice. Record an assumption or unknown only after the user agrees to
leave it in that state.

## Decide when the definition is ready

Continue the interview while an unanswered point could materially change the
app definition, its users and situations, the recurring problem and current
alternative, the promised change, the core loop, or a durable boundary. Ask
about other areas only when their answer would change later product work; do not
manufacture detail merely to fill a section.

Do not create `PRODUCT.md` while the central user, situation, problem, current
alternative, promised change, or core loop remains a guess or an unacknowledged
gap. Explain what is still missing and continue the interview. A less central
gap may remain only when the user accepts it as an assumption or intentionally
leaves it unknown.

Show the full product direction once before writing. Clearly separate what the
user confirmed, what was decided under delegation, and what remains an accepted
assumption or intentional unknown. Ask the user to confirm or correct that
draft.

A detailed initial request may count as that confirmation only when it
explicitly asks for the file, every material product statement can be written
without guessing, and no existing product meaning conflicts with it. In that
case, write without repeating questions or asking for another approval. Read
the request for what it says indirectly: a stated problem usually says what
people do today, as "restaurants throw leftovers away" does, and a stated core
loop gives the key journeys. Restating that in the request's own words is not
guessing, so do not ask for it again; add nothing the request does not say. When
the request did not cover a section other than the central meaning, write
`Not covered yet.` there and name it in the report instead of asking, so no
later reader takes the gap for a decision.

## Write the current product context

Create or update only root `PRODUCT.md` using the
[product context format](./templates/product.md). Rewrite the current account
in place; do not append chronology, create dated versions, or preserve obsolete
meaning beside the current premise.

Place a settled delegated choice in the product section it affects. Keep the
fact that it was delegated and the reason visible in the pre-write draft and
completion report rather than adding a separate provenance section to
`PRODUCT.md`.

Keep the file product-only:

- Describe app-wide capabilities as stable boundaries, not a feature backlog.
- Describe experience principles as qualities the product should protect, not
  a visual system or screen design.
- Keep enough rationale to interpret the premise, without marketing persuasion,
  company background, or sales calls to action.
- Leave technology, architecture, data and file structure, repository mechanics,
  implementation plans, individual screens, detailed feature requirements, and
  work-unit acceptance criteria in their existing artifacts.

Do not create a work-unit spec or begin shaping or implementation as part of
this skill.

## Propose the first work unit

After writing `PRODUCT.md`, even for a one-line revision, list the repository's
source and test files and check whether they already run the core loop once from
its first step to its last. Judge this from that evidence, such as code and
tests that carry a user through every step, not from whether this run created or
revised `PRODUCT.md`, or changed the loop.

When no such pass exists, end the completion report with one next work-unit
candidate: the thinnest outcome that runs the confirmed core loop once from
start to end.

- Build it only from the confirmed core loop, its users, and its boundaries.
  Add no user, feature, screen, or step the user did not confirm, and never
  offer a foundation such as authentication or a data layer on its own.
- When the loop has several possible paths, take the simplest one; shaping
  settles the rest.
- Label it as an AI proposal the user may correct or ignore, apart from the
  confirmed meaning.
- Add a request sentence the user can hand to `shape-idea`.
- When the repository cannot show whether the loop runs, still give the
  candidate and say that you could not confirm it.
- Write the candidate and the request in the user's language.

```text
Next work-unit candidate (an AI proposal, not confirmed product meaning)
- One pass through the core loop: {first step} → … → {last step}, in its thinnest form.
- To continue: /shape-idea {one-sentence request for that outcome}
```

Name one candidate only. Do not list features, give an order, or suggest what
follows it. Do not ask the user about the candidate, write it into
`PRODUCT.md`, create a spec, or start shaping; whether to shape it is the
user's choice.

Propose nothing when this run did not write `PRODUCT.md`, such as while the
interview is still open, or when the repository already runs the core loop.
Choosing each later work unit stays with the user.

## Finish

Finish when the user has confirmed the complete product direction and a later
agent can understand it quickly without mistaking a guess for intent. Report
the updated `PRODUCT.md`, the material meaning established or changed, choices
made under delegation, and accepted assumptions or intentional unknowns, then
the next work-unit candidate when the previous section calls for one.
