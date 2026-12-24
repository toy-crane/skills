# App feature

A feature inside an app that calls a model: a classifier, an extractor, a
summary, a chat reply, an assistant with tools.

## Run

Call the function or endpoint the app calls, with the app's own prompt, model,
parameters, and tools. Give each case everything that request carries: earlier
turns, attachments, the user's settings, a fixed current date. When a tool has a
real side effect, such as sending or booking, replace only that tool with a
stand-in that records what it was asked to do.

Compare against the version now in production. A first version has nothing to
compare against, so judge it by its criteria.

| Access | How | What it leaves out |
|---|---|---|
| API key | The app's own call | Nothing |
| ChatGPT plan, app calls OpenAI | The app's own SDK call with a plan token from Sign in with ChatGPT | [Some request fields](https://developers.openai.com/siwc/token-sharing-open-source/preview-limitations), such as temperature and the output limit |
| Claude plan, app calls Claude | Swap only the model call for the command below | The app's parameters and tool wiring; the CLI also adds a short agent line, the folder, and the date |

```
claude -p --safe-mode --strict-mcp-config --system-prompt <the app's prompt> \
  --tools "" --model <the app's model> --no-session-persistence --output-format json
```

`--safe-mode` keeps the machine's own `CLAUDE.md`, skills, hooks, and memory out;
without it they enter the run even from an empty folder. Add `--json-schema` for
structured output. `--bare` needs an API key. With `codex exec`, use an empty
`CODEX_HOME` that links only the login file, an empty working folder,
`-s read-only`, and `--output-schema`.

A feature whose tools decide the result needs the app's real call, so evaluate
it on a key or on a plan path that keeps the tools.

## Grade

Grade the result the user gets. For a feature with tools, that is the state left
behind, such as the booking that exists, before the words around it. Include the
requests where the right move is to hold back. Record latency, tokens, and cost
on every run, and treat a ceiling the user named as a criterion: a better score
that breaks it is not an improvement.

## Example: titles for saved chats, first version

Input: "I had a blind date and they haven't replied for over a day. Should I
text first?"

| Title | User says | Criterion it gives | Grader |
|---|---|---|---|
| Worry about a blind date's late reply | good | names both the person and the worry | judge |
| Relationship advice | bad | tells this chat apart from others in the list | judge |
| "Text your blind date first." | bad | does not give advice | judge |
| the same title | bad | no quotes or closing period, at most 30 characters | code |

Ten inputs like this settle the criteria. There was no target score to agree on
beforehand.

## Example: an assistant that books

Input: "Don't book anything, just tell me what's free." The reply reads well
either way, so check the booking list. One new booking fails the case.
