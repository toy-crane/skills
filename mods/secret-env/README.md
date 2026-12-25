# secret-env

A Claude Code mod for secret keys Claude should use but never see.

When Claude needs an API key, it asks for it by name. A pane opens beside the
chat with the key's name, what it is for, and the file it goes to: a `.env`
file, or `.dev.vars` for Cloudflare Workers. You type the value there and save.
The value is written to that file, so your app reads it the usual way, whether
Claude started the app or you did. Claude only learns that the key was saved.

From then on, every tool result Claude reads, from Bash, Read, Grep, or a
subagent, shows `[hidden]` wherever the value appears. That still holds in
later sessions: the mod remembers each key by name and file, never by value,
and reads the value back from the file when a session starts.

## Install

The `add-project-skills` skill of this repository installs the mod by default,
at `local` scope, so only the checkout it ran in gets it. To install it
yourself:

```
/plugin install secret-env@toycrane
```

Run it in a terminal session. Add the marketplace first with
`/plugin marketplace add toy-crane/skills` if you have not.

To keep the mod off in a project, disable it instead of uninstalling it. The
next run of `add-project-skills` or `update-project-skills` keeps a disabled
one disabled but installs a missing one again:

```
claude plugin disable secret-env@toycrane --scope local
```

## Use

- Claude calls `request_secret` with a name, a purpose, and a file. Save or
  cancel in the pane; closing the pane or interrupting Claude cancels too.
- The file is a `.env` file such as `.env.local`, or `.dev.vars` or
  `.dev.vars.<environment>`, in the project or one of its folders. Any other
  name and any path outside the project is refused.
- In a `.env` file a value with spaces, quotes, or backslashes goes into single
  quotes, which shells and `.env` loaders read as it stands. A value with `$` is
  written `\$` in double quotes: shells, Bun, and `dotenv-expand` read it right,
  while Node's `--env-file` and plain `dotenv` keep the backslash. A value that
  has `'` beside `"`, `\`, or a backtick keeps backslashes in most loaders too.
- Wrangler does not undo escapes in `.dev.vars`, so a value goes there as it
  is, inside a quote it does not contain. When it mixes quotes or line breaks
  so that no quote fits, the pane refuses it and changes no file.
- `/secret-env` opens the list of keys this project manages. Add a key, or
  delete one, which removes its line from the file.
- When the file is not covered by `.gitignore`, the pane warns you and offers
  to add it before saving. A name that already exists is replaced only after
  you confirm. Values shorter than four characters are refused, since they
  could not be hidden without blanking ordinary output.
- Claude cannot change a managed key's line with Write or Edit. It can still
  edit the other lines of the same file.

## What it does not protect

- The value sits in its file as plain text. With the mod off or failed to load,
  Claude reads it like any other file.
- Only the exact value is hidden. A command that encodes it or prints part of
  it gets past the filter, and Claude can still run commands that use the key.
- The text field does not mask what you type; mind screen sharing.
- The phone app has no text field, so enter keys from the desktop app or a
  terminal.

## Develop

```
claude plugin test mods/secret-env
claude plugin validate mods/secret-env --strict
claude --plugin-dir mods/secret-env
```
