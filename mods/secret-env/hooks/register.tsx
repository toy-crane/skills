import { atom, read, update } from 'claude-code'
import type { EngineInterface as Engine, Register, RenderChildren } from 'claude-code'

import type { Form, ManagedKey, Saved } from '../types'
import { encodeDevVar, encodeValue, escapeValue, readValue, removeKey, upsertKey } from './dotenv'
import { normalizePath } from './paths'
import { MIN_LENGTH, scrub } from './scrub'

const PANE = 'secret-env'
const TOOL = 'request_secret'
// Narrow enough to leave the chat readable beside the docked pane.
const PANE_COLUMNS = 44
const NAME = /^[A-Za-z_][A-Za-z0-9_]*$/
// .dev.vars and .dev.vars.<environment> are the names Wrangler reads for Cloudflare Workers.
const ENV_FILE = /^(?!\/)(?!.*(^|\/)\.\.(\/|$))(.*\/)?(\.env[^/]*|\.dev\.vars(\.[^/]+)?)$/
const DEV_VARS = /(^|\/)\.dev\.vars[^/]*$/

const formAtom = atom({ plugin: 'secret-env', key: 'form' } as const, null as Form | null)
const savedAtom = atom({ plugin: 'secret-env', key: 'saved' } as const, null as Saved | null)
const keysAtom = atom({ plugin: 'secret-env', key: 'keys' } as const, [] as ManagedKey[])
const deletingAtom = atom({ plugin: 'secret-env', key: 'deleting' } as const, null as string | null)
const noticeAtom = atom({ plugin: 'secret-env', key: 'notice' } as const, null as string | null)

let root = ''
let keys: ManagedKey[] = []
let secrets: string[] = []
// Managed files that exist but could not be read; while any remain, results are withheld.
let unreadable: string[] = []
let isWindows = false
// What is typed in the pane lives only in these, never in session state.
let draft = ''
let draftName = ''
let draftFile = '.env'
let outcome: 'saved' | 'cancelled' | undefined
let isWaiting = false

// Read through a call so the wait loop's narrowing does not stick to the variable.
const outcomeNow = () => outcome

const keyId = (key: { file: string; name: string }) => `${key.file}:${key.name}`

async function readText($: Engine, path: string): Promise<string | undefined> {
  return $.fs.read(path).catch(() => undefined)
}

async function loadSecrets($: Engine) {
  const values: string[] = []
  const failed = new Set<string>()
  for (const key of keys) {
    const path = `${root}/${key.file}`
    let text: string
    try {
      if (!(await $.fs.exists(path))) continue
      text = await $.fs.read(path)
    } catch {
      failed.add(key.file)
      continue
    }
    const value = readValue(text, key.name)
    // The file may spell the value quoted, or escaped as versions before 0.3.0 wrote it; hide those too.
    if (value !== undefined) values.push(value, encodeValue(value), escapeValue(value), value.replace(/\n/g, '\\n'))
  }
  secrets = values
  unreadable = [...failed]
}

// Memory and hiding change first, so a failed store write never leaves a written value unhidden.
async function setKeys($: Engine, next: ManagedKey[]) {
  keys = next
  await loadSecrets($)
  await update($, keysAtom, () => keys)
  await $.store.set(`keys:${root}`, keys)
}

// Whether git would commit the file (exit 1 from check-ignore), and whether the name is already set.
async function conflictsOf($: Engine, name: string, file: string) {
  const ignored = await isIgnored($, file)
  // A tracked file stays committed whatever .gitignore says.
  const listed = await $.process
    .run(['git', 'ls-files', '--error-unmatch', '--', file], { cwd: root })
    .catch(() => undefined)
  const text = await readText($, `${root}/${file}`)
  return {
    isTracked: listed?.exitCode === 0,
    isUnignored: ignored === false,
    exists: text !== undefined && readValue(text, name) !== undefined,
  }
}

// The file's text, '' when it does not exist yet; a file that exists but cannot be read throws.
async function readForEdit($: Engine, path: string): Promise<string> {
  return (await $.fs.exists(path)) ? $.fs.read(path) : ''
}

async function isIgnored($: Engine, file: string): Promise<boolean | undefined> {
  const check = await $.process
    .run(['git', 'check-ignore', '-q', file], { cwd: root })
    .catch(() => undefined)
  return check === undefined || check.exitCode > 1 ? undefined : check.exitCode === 0
}

async function addToGitignore($: Engine, file: string) {
  const path = `${root}/.gitignore`
  const text = await readForEdit($, path)
  const head = text === '' || text.endsWith('\n') ? text : `${text}\n`
  // A leading # or ! would make the line a comment or a negation.
  await $.fs.write(path, `${head}${file.replace(/^([#!])/, '\\$1')}\n`)
  if ((await isIgnored($, file)) === false) {
    throw new Error(`.gitignore에 ${file}을 추가했지만 git이 여전히 이 파일을 무시하지 않습니다.`)
  }
}

async function writeKey($: Engine, form: Form, value: string) {
  const path = `${root}/${form.file}`
  const encode = DEV_VARS.test(form.file) ? encodeDevVar : encodeValue
  // Before .gitignore changes, so a value the file cannot hold leaves both files as they were.
  const text = upsertKey(await readForEdit($, path), form.name, value, encode)
  if (form.isUnignored) await addToGitignore($, form.file)
  await $.fs.write(path, text)
  await setKeys($, [
    ...keys.filter(key => keyId(key) !== keyId(form)),
    { name: form.name, file: form.file, savedAt: await $.clock.now() },
  ])
}

const reasonOf = (err: unknown) => (err instanceof Error ? err.message : String(err))

// Removes the key's line, and stops managing the key only once the file no longer holds it.
async function deleteKey($: Engine, id: string): Promise<string | undefined> {
  const key = keys.find(one => keyId(one) === id)
  if (key === undefined) return undefined
  const path = `${root}/${key.file}`
  if (await $.fs.exists(path)) {
    try {
      await $.fs.write(path, removeKey(await $.fs.read(path), key.name))
      if (readValue(await $.fs.read(path), key.name) !== undefined) throw new Error('the line is still there')
    } catch (err) {
      return `${key.file}에서 ${key.name}를 지우지 못했습니다. ${reasonOf(err)}`
    }
  }
  await setKeys($, keys.filter(one => one !== key))
  return undefined
}

// One spelling per file: links and . or .. resolved, so another spelling cannot slip past a guard.
async function canonical($: Engine, path: string): Promise<string> {
  const absolute = normalizePath(path, root)
  const stat = await $.fs.stat(absolute, { resolve: true }).catch(() => undefined)
  return stat?.realPath === undefined ? absolute : normalizePath(stat.realPath, root)
}

// The managed key names kept in the file at `path`, absolute or relative to the project.
async function managedIn($: Engine, path: string): Promise<string[]> {
  const target = await canonical($, path)
  const names: string[] = []
  for (const key of keys) {
    if ((await canonical($, `${root}/${key.file}`)) === target) names.push(key.name)
  }
  return names
}

function trackedMessage(file: string): string {
  return `${file}은 git이 이미 추적하는 파일이라 저장할 수 없습니다. git rm --cached ${file}로 추적을 멈춘 뒤 다시 시도해 주세요.`
}

function saveLabel(form: Form): string {
  if (form.isUnignored) return form.exists ? '.gitignore에 추가하고 바꾸기' : '.gitignore에 추가하고 저장'
  return form.exists ? '새 값으로 바꾸기' : '저장'
}

function savedWhen(ms: number): string {
  const at = new Date(ms)
  return `${at.getFullYear()}-${String(at.getMonth() + 1).padStart(2, '0')}-${String(at.getDate()).padStart(2, '0')}`
}

function refusal(name: string, file: string): string | undefined {
  if (!NAME.test(name)) return `${name} is not a valid environment variable name.`
  if (file.includes('\\') || /^[A-Za-z]:/.test(file) || !ENV_FILE.test(file)) {
    return `${file} must be a .env or .dev.vars file inside the project, such as .env.local or .dev.vars.staging.`
  }
  return undefined
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    root = await $.session.root()
    isWindows = (await $.env.get('OS')) === 'Windows_NT'
    keys = ((await $.store.get(`keys:${root}`)) as ManagedKey[] | undefined) ?? []
    await update($, keysAtom, () => keys)
    await loadSecrets($)
    await $.command.register({
      name: 'secret-env',
      description: 'List, add, or delete the secret keys Claude cannot see',
    })
    await $.tool.register({
      name: TOOL,
      description:
        'Ask the user to type a secret (API key, token) into a pane beside the chat. The value is written to the given .env or .dev.vars file and never shown to you; refer to it by its variable name. Waits until the user saves or cancels.',
      inputSchema: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Environment variable name, e.g. STRIPE_SECRET_KEY' },
          purpose: { type: 'string', description: 'What the key is for, shown to the user' },
          file: {
            type: 'string',
            description:
              'The file the app reads, relative to the project root: a .env file, e.g. .env.local, or for Cloudflare Workers .dev.vars or .dev.vars.<environment>',
          },
        },
        required: ['name', 'purpose', 'file'],
      },
      isDeferred: false,
    })
    return next(e)
  })

  on('command.run', { command: 'secret-env' }, async $ => {
    await update($, savedAtom, () => null)
    await update($, deletingAtom, () => null)
    await update($, noticeAtom, () => null)
    if (!isWaiting) await update($, formAtom, () => null)
    await $.ui.open({ id: PANE, title: '비밀 키', focus: true, columns: PANE_COLUMNS })
    return { text: '비밀 키 패널을 열었습니다.' }
  })

  on('tool.call', { tool: 'mcp__secret-env__request_secret' }, async ($, e, next) => {
    const input = e as unknown as { name: string; purpose: string; file: string }
    const refused = refusal(input.name, input.file)
    if (refused !== undefined) return { result: refused }
    if (isWaiting) return { result: 'Another key request is still open in the pane; wait for it first.' }

    isWaiting = true
    draft = ''
    outcome = undefined
    try {
      const conflicts = await conflictsOf($, input.name, input.file)
      await update($, savedAtom, () => null)
      const asked: Form = { source: 'claude', name: input.name, file: input.file, purpose: input.purpose, ...conflicts }
      await update($, formAtom, () => asked)
      await $.ui.open({ id: PANE, title: '비밀 키 입력', focus: true, columns: PANE_COLUMNS })
      // Each sleep is a $ call, so the wait does not spend the hook's own time budget.
      while (outcome === undefined && !next.signal.aborted) {
        await $.process.run(
          isWindows ? ['powershell', '-NoProfile', '-Command', 'Start-Sleep -Milliseconds 300'] : ['/bin/sleep', '0.3'],
        )
      }
    } finally {
      isWaiting = false
      draft = ''
      if (outcome === undefined) {
        outcome = 'cancelled'
        await update($, formAtom, () => null)
        await $.ui.close({ id: PANE })
      }
    }
    const ended = outcomeNow()
    return {
      result:
        ended === 'saved'
          ? `The user saved ${input.name} to ${input.file}. Its value is hidden from you; use it by name.`
          : `The user cancelled entering ${input.name}.`,
    }
  })

  // Claude never knows a managed value, so any rewrite of its line would destroy it.
  on('tool.call', { tool: 'Write' }, async ($, e, next) => {
    const guarded = await managedIn($, e.file_path)
    return guarded.length > 0
      ? { deny: `${e.file_path} holds ${guarded.join(', ')}, which only the user can change. Use Edit on other lines.` }
      : next(e)
  }).catch(($, e, next) => (next.called ? next(e) : { deny: 'secret-env could not check this file.' }))

  // Judged on the file as the edit would leave it, so renaming or reshaping a managed line is caught too.
  on('tool.call', { tool: 'Edit' }, async ($, e, next) => {
    const names = await managedIn($, e.file_path)
    if (names.length === 0) return next(e)
    const before = await $.fs.read(normalizePath(e.file_path, root))
    // An old_string the file does not hold (Claude saw [hidden]) is judged by the names it mentions.
    const touched = before.includes(e.old_string)
      ? names.filter(name => {
          const after = e.replace_all
            ? before.split(e.old_string).join(e.new_string)
            : before.replace(e.old_string, () => e.new_string)
          return readValue(before, name) !== readValue(after, name)
        })
      : names.filter(name => e.old_string.includes(name) || e.new_string.includes(name))
    return touched.length > 0
      ? { deny: `${touched.join(', ')} can only be changed by the user. Ask them to run /secret-env.` }
      : next(e)
  }).catch(($, e, next) => (next.called ? next(e) : { deny: 'secret-env could not check this edit.' }))

  // Every tool result, from the main loop or a subagent, passes here on its way to the model.
  on('tool.call', async ($, e, next) => {
    const ran = await next(e)
    if (ran.deny !== undefined) return ran
    if (unreadable.length > 0) await loadSecrets($)
    if (unreadable.length > 0) {
      return { deny: `secret-env could not read ${unreadable.join(', ')} to hide its keys, so this result was withheld.` }
    }
    return { ...ran, result: scrub(ran.result, secrets), text: scrub(ran.text, secrets) }
  }).catch(($, e, next) =>
    // Fail closed: a result that could not be scrubbed is withheld, never passed on.
    next.called ? { deny: 'secret-env could not hide secrets in this result, so it was withheld.' } : next(e),
  )

  on('ui.close', { id: PANE }, async ($, e, next) => {
    if (isWaiting && outcome === undefined) {
      outcome = 'cancelled'
      await update($, formAtom, () => null)
    }
    return next(e)
  })

  on('ui.render', { component: 'Pane', requestId: PANE }, async ($, e) => {
    const elements = $.ui.resolve(e)
    const { Box, Text, Button } = elements
    // The phone surface has no text field, so keys are entered elsewhere.
    const Input = e.surface !== 'mobile' && 'Input' in elements ? elements.Input : undefined
    const form = await read($, formAtom)
    const saved = await read($, savedAtom)

    if (form !== null && Input === undefined) {
      return (
        <Text>
          {form.name} 입력은 이 화면에서 할 수 없습니다. 데스크톱 앱이나 터미널에서 이 패널을 열어 주세요.
        </Text>
      )
    }

    if (form !== null && Input !== undefined) {
      const save = async () => {
        const current = { ...form, ...(form.source === 'user' ? { name: draftName.trim(), file: draftFile.trim() } : {}) }
        const missing =
          current.name === ''
            ? '키 이름을 입력해 주세요.'
            : draft === ''
              ? '값을 입력해 주세요.'
              : draft.length < MIN_LENGTH
                ? `값은 ${MIN_LENGTH}자 이상이어야 가릴 수 있습니다.`
                : undefined
        const invalid = missing ?? (refusal(current.name, current.file) && '키 이름이나 저장 위치가 올바르지 않습니다.')
        if (invalid) {
          await update($, formAtom, () => ({ ...form, error: invalid }))
          return
        }
        const target = keyId(current)
        if (current.source === 'user' && current.checked !== target) {
          const conflicts = await conflictsOf($, current.name, current.file)
          if (conflicts.isTracked || conflicts.isUnignored || conflicts.exists) {
            await update($, formAtom, () => ({ ...current, ...conflicts, checked: target, error: undefined }))
            return
          }
          Object.assign(current, conflicts)
        }
        if (current.isTracked) {
          await update($, formAtom, () => ({ ...current, error: trackedMessage(current.file) }))
          return
        }
        try {
          await writeKey($, current, draft)
        } catch (err) {
          await update($, formAtom, () => ({ ...form, error: `${current.file}에 저장하지 못했습니다. ${reasonOf(err)}` }))
          return
        }
        draft = ''
        await update($, formAtom, () => null)
        if (current.source === 'claude') {
          outcome = 'saved'
          await update($, savedAtom, () => ({ name: current.name, file: current.file }))
        }
      }

      const cancel = async () => {
        draft = ''
        await update($, formAtom, () => null)
        if (form.source === 'claude') {
          outcome = 'cancelled'
          await $.ui.close({ id: PANE })
        }
      }

      // Each label sits above its value, so fields line up whatever the label's length.
      const field = (label: string, body: RenderChildren) => (
        <Box flexDirection="column" gap="xs" width="100%">
          <Text dimColor size="footnote">
            {label}
          </Text>
          {body}
        </Box>
      )

      return (
        <Box flexDirection="column" gap="md" width="100%">
          {form.source === 'claude' ? (
            <Box flexDirection="column" gap="md" width="100%">
              {field('키 이름', <Text mono>{form.name}</Text>)}
              {form.purpose !== undefined && field('용도', <Text>{form.purpose}</Text>)}
              {field('저장 위치', <Text mono>{form.file}</Text>)}
            </Box>
          ) : (
            <Box flexDirection="column" gap="md" width="100%">
              {field(
                '키 이름',
                <Input key="name" placeholder="OPENAI_API_KEY" value={draftName} onInput={(v: string) => (draftName = v)} onSubmit={save} />,
              )}
              {field(
                '저장 위치',
                <Input key="file" value={draftFile} onInput={(v: string) => (draftFile = v)} onSubmit={save} />,
              )}
            </Box>
          )}
          {field(
            '값',
            <Input key="value" autoFocus value={draft} onInput={(v: string) => (draft = v)} onSubmit={save} />,
          )}
          <Text dimColor size="footnote">
            Claude에게는 전달되지 않습니다.
          </Text>
          {form.isTracked && <Text color="error">{trackedMessage(form.file)}</Text>}
          {!form.isTracked && form.isUnignored && (
            <Text color="warning">{form.file}이 .gitignore에 없습니다. 이대로 저장하면 키가 커밋될 수 있습니다.</Text>
          )}
          {form.exists && (
            <Text color="warning">
              {form.file}에 {form.name}가 이미 있습니다. 저장하면 새 값으로 바뀝니다.
            </Text>
          )}
          {form.error !== undefined && <Text color="error">{form.error}</Text>}
          <Box flexDirection="row" gap={1}>
            <Button key="save" label={saveLabel(form)} variant="primary" onPress={save} />
            <Button key="cancel" label="취소" onPress={cancel} />
          </Box>
        </Box>
      )
    }

    if (saved !== null) {
      return (
        <Box flexDirection="column" gap={1}>
          <Text>{saved.name}를 {saved.file}에 저장했습니다.</Text>
          <Text dimColor>Claude가 보는 모든 도구 결과에서 이 값은 [hidden]으로 바뀝니다.</Text>
          <Button key="close" label="닫기" onPress={() => $.ui.close({ id: PANE })} />
        </Box>
      )
    }

    const list = await read($, keysAtom)
    const deleting = await read($, deletingAtom)
    const notice = await read($, noticeAtom)
    const startAdding = async () => {
      draft = ''
      draftName = ''
      draftFile = '.env'
      await update($, formAtom, () => ({ source: 'user', name: '', file: '.env', isTracked: false, isUnignored: false, exists: false }))
    }

    return (
      <Box flexDirection="column" gap={1} width="100%">
        <Text dimColor size="footnote">
          이 프로젝트에서 관리하는 키입니다. 값은 여기서도 보여 주지 않습니다.
        </Text>
        {notice !== null && <Text color="error">{notice}</Text>}
        {list.length === 0 && (
          <Text dimColor>아직 저장한 키가 없습니다. 새 키를 추가하거나, Claude가 요청할 때 입력하면 여기에 나타납니다.</Text>
        )}
        {list.map(key => (
          <Box flexDirection="column" width="100%">
            <Box flexDirection="row" gap={1} alignItems="center" justifyContent="space-between" width="100%">
              <Box flexDirection="column" flexGrow={1} flexShrink={1} minWidth={0}>
                <Text bold mono wrap="truncate-end">
                  {key.name}
                </Text>
                <Text dimColor size="footnote" wrap="truncate-end">
                  {key.file} · {savedWhen(key.savedAt)}
                </Text>
              </Box>
              <Box flexShrink={0}>
                <Button key={`delete:${keyId(key)}`} label="삭제" onPress={() => update($, deletingAtom, () => keyId(key))} />
              </Box>
            </Box>
            {deleting === keyId(key) && (
              <Box flexDirection="row" gap={1}>
                <Text>{key.file}에서 지웁니다.</Text>
                <Button
                  key="confirm-delete"
                  label="지우기"
                  variant="primary"
                  onPress={async () => {
                    const failed = await deleteKey($, keyId(key))
                    await update($, noticeAtom, () => failed ?? null)
                    await update($, deletingAtom, () => null)
                  }}
                />
                <Button key="cancel-delete" label="취소" onPress={() => update($, deletingAtom, () => null)} />
              </Box>
            )}
          </Box>
        ))}
        <Button key="add" label="새 키 추가" variant="primary" onPress={startAdding} />
      </Box>
    )
  })
}
