// Line-level edits of .env and .dev.vars files that leave every other line as it was.

const KEY_LINE = /^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=(.*)$/
const BARE = /^[A-Za-z0-9_\-.\/+:@,=~]*$/

function keyOf(line: string): string | undefined {
  return KEY_LINE.exec(line)?.[1]
}

// How a value is spelled on its line in a .env file: bare when it can be, else in single quotes, which
// shells and .env loaders alike read as they stand. Bun and dotenv-expand still expand a $ in there, and
// neither ' nor a line break fits, so such a value is spelled double-quoted.
export function encodeValue(value: string): string {
  if (BARE.test(value)) return value
  return /['$\r\n]/.test(value) ? escapeValue(value) : `'${value}'`
}

// Double-quoted, with the characters a shell would act on escaped.
export function escapeValue(value: string): string {
  return `"${value.replace(/[\\"$`]/g, ch => `\\${ch}`).replace(/\n/g, '\\n')}"`
}

// The same in a .dev.vars file. Wrangler undoes no escape there but \n and \r in double quotes,
// so the value goes in as it is, inside a quote it does not contain.
export function encodeDevVar(value: string): string {
  if (BARE.test(value)) return value
  const quote = ["'", '"', '`'].find(
    one => !value.includes(one) && !(one === '"' ? /[\\\r]/ : /[\r\n]/).test(value),
  )
  if (quote === undefined) {
    throw new Error('이 값은 따옴표나 줄바꿈이 섞여 있어, Wrangler가 그대로 읽을 수 있는 형태로 적을 수 없습니다.')
  }
  return `${quote}${value.replace(/\n/g, '\\n')}${quote}`
}

function decodeValue(raw: string): string {
  const text = raw.trim()
  if (text.startsWith('"')) {
    let out = ''
    for (let i = 1; i < text.length; i++) {
      const ch = text[i]
      if (ch === '"') break
      if (ch === '\\' && i + 1 < text.length) {
        const esc = text[++i]
        out += esc === 'n' ? '\n' : esc
      } else {
        out += ch
      }
    }
    return out
  }
  const quote = text[0]
  if (quote === "'" || quote === '`') {
    const end = text.indexOf(quote, 1)
    return text.slice(1, end < 0 ? undefined : end)
  }
  return text.replace(/\s+#.*$/, '')
}

export function upsertKey(text: string, name: string, value: string, encode = encodeValue): string {
  const line = `${name}=${encode(value)}`
  const lines = text.split('\n')
  const at = lines.findIndex(one => keyOf(one) === name)
  if (at >= 0) {
    // Later duplicates would win when the file is loaded, so only one line remains.
    lines[at] = line
    return lines.filter((one, i) => i === at || keyOf(one) !== name).join('\n')
  }
  const head = text === '' || text.endsWith('\n') ? text : `${text}\n`
  return `${head}${line}\n`
}

export function removeKey(text: string, name: string): string {
  return text
    .split('\n')
    .filter(line => keyOf(line) !== name)
    .join('\n')
}

// The last definition wins, as it does when a shell or dotenv loader reads the file.
export function readValue(text: string, name: string): string | undefined {
  let value: string | undefined
  for (const line of text.split('\n')) {
    const match = KEY_LINE.exec(line)
    if (match?.[1] === name) value = decodeValue(match[2] ?? '')
  }
  return value
}
