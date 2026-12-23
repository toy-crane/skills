# A key with `$`, quotes, or a backslash saved to `.env` reaches most apps with extra backslashes

**Symptom**: When a key typed in the `secret-env` pane contains `$`, `"`, `\`, or a backtick, the mod writes it to a `.env` file in double quotes with a backslash before each of those characters. A shell that sources the file gets the key back, but most `.env` loaders keep some or all of the backslashes. The app then receives a different key, while the pane reports a normal save. Keys made only of letters, digits, and `_-./+:@,=~` are written bare and are not affected, so this mostly hits passwords, connection strings, and JSON credentials.

**Observed evidence**: 2026-12-23, macOS, `mods/secret-env` 0.2.0. `upsertKey` from `hooks/dotenv.ts` wrote `pa$sword`, `pa"ssword`, `pa\ssword`, and `` pa`ssword `` to one `.env` file, and each reader loaded it:

| Reader | `$` | `"` | `\` | backtick |
| --- | --- | --- | --- | --- |
| `source` in zsh and bash | right | right | right | right |
| Node 26.5.0 `--env-file` | `pa\$sword` | `pa\` | `pa\\ssword` | ``pa\`ssword`` |
| Bun 1.4.0 `--env-file` | right | `pa\"ssword` | `pa\\ssword` | ``pa\`ssword`` |
| dotenv 17.4.2 | `pa\$sword` | `pa\"ssword` | `pa\\ssword` | ``pa\`ssword`` |
| dotenv with dotenv-expand 11.0.7 | right | `pa\"ssword` | `pa\\ssword` | ``pa\`ssword`` |

**Suspected cause**: Confirmed. `encodeValue` in `mods/secret-env/hooks/dotenv.ts` escapes a value the way a shell unescapes it, and `test/dotenv.test.ts` settles that spelling ("so sourcing the file keeps it literal"). These loaders undo at most `\$`.

**What was tried**: `.dev.vars` files got their own spelling, `encodeDevVar`, which adds no escape, because Wrangler is their only reader. The `.env` spelling was left unchanged. The same four values written by hand in single quotes were read right by every reader above except Bun and dotenv-expand, which still expanded the `$` one to `pa`.

**Proposed next step**: In `.env` files, write a value that contains neither `'` nor `$` in single quotes, which every reader above returns whole. For a value with `$`, decide which readers to favor, since loaders that expand variables need `\$` and the others need it bare. Add a test for each new spelling, and change the existing tests that settle the double-quoted one.
