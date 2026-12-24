# Prompt with no app around it

A prompt someone runs directly, or instructions that shape replies, such as an
output style. The prompt file and the model it is written for are the product,
so running that file on that model is the real entry point.

## Run

Read the prompt from its file at run time, never from a copy in the eval, and
send it with each input.

- On a key, send the prompt and the input as one API request.
- On a Claude plan:

  ```
  claude -p --safe-mode --strict-mcp-config --system-prompt <prompt file text> \
    --tools "" --model <model> --no-session-persistence --output-format json
  ```

  `--safe-mode` keeps the machine's own instructions out. The CLI still adds a
  short agent line, the folder, and the date.
- When the prompt only acts inside an agent, such as an output style, run the
  agent with it switched on in a disposable workspace, as
  [skill](skill.md) describes.

Compare against the previous wording. For a new prompt, compare two candidate
wordings on the same inputs, or judge one by its criteria.

## Grade

Much of a prompt's quality is taste. Put two answers to the same input side by
side without saying which wording wrote which, shuffle the order, and allow a
tie. Let the user pick for the first few, then have the judge pick the same
pairs and compare. Keep code for the form the prompt demands.

Keep the cases in the eval root of the repository that owns the prompt, in a
folder named for the prompt.

## Example: replies that start with the answer

Input: "Summarize the key decisions in docs/decisions/pipeline.md."

A reply that opens with a label such as "Summary:" fails; one that opens with
the answer passes. A judge decides, because the label can take any wording. On
requests not read while fixing, passes went from 12 of 20 to 20 of 20.

## Example: titles for a blog post

Input: one finished post. A title that would fit any post fails. Show the titles
from both wordings side by side, ask which one the user would publish, and turn
the reasons into criteria.
