import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { createHash, randomUUID } from 'node:crypto'
import { homedir } from 'node:os'
import { delimiter, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const localJar = fileURLToPath(new URL('./.orca/plantuml.jar', import.meta.url))
const path = [process.env.PATH, '/opt/homebrew/bin', '/usr/local/bin'].filter(Boolean).join(delimiter)

const name = 'plantuml-mit-1.2026.2.jar'
const url = 'https://github.com/plantuml/plantuml/releases/download/v1.2026.2/' + name
const digest = '397fe169dd408b0f039e8b7be2a12c2d52d35a3399802921b8c84f29cf39e45a'
const managedJar = join(homedir(), '.plantuml-for-orca', name)
const limit = 32 * 1024 * 1024
const verified = bytes => createHash('sha256').update(bytes).digest('hex') === digest

async function installed() {
  try {
    return (await stat(managedJar)).size <= limit && verified(await readFile(managedJar))
  } catch {
    return false
  }
}

async function download() {
  if (await installed()) return { ok: true }
  const response = await fetch(url, { signal: AbortSignal.timeout(60000) })
  if (!response.ok || !response.body) throw Error()
  const chunks = []
  let size = 0
  for await (const chunk of response.body) {
    size += chunk.length
    if (size > limit) throw Error()
    chunks.push(chunk)
  }
  const bytes = Buffer.concat(chunks)
  if (!verified(bytes)) return { error: 'PlantUML checksum mismatch. Download discarded.' }
  await mkdir(dirname(managedJar), { recursive: true, mode: 0o700 })
  const temp = managedJar + '.' + randomUUID()
  try {
    await writeFile(temp, bytes, { flag: 'wx', mode: 0o600 })
    await rename(temp, managedJar)
  } finally {
    await rm(temp, { force: true })
  }
  return { ok: true }
}

let pending
export function installPlantUML() {
  return pending ??= download()
    .catch(() => ({ error: 'Installation failed. Check GitHub access and home directory permissions.' }))
    .finally(() => { pending = undefined })
}

export async function render(input, signal) {
  if (typeof input !== 'string' || !input.trim()) return { error: 'Empty diagram.' }
  if (Buffer.byteLength(input) > 128 * 1024) return { error: 'Diagram exceeds 128 KiB.' }
  // Angle-bracket paths refer to the standard library packaged in the JAR.
  for (const line of input.split(/\r\n?|\n/)) {
    if (/^\s*!(?:include|import|theme\b.*\bfrom\b)/i.test(line) &&
        !/^\s*!include\s+<[a-z0-9_-]+(?:\/[a-z0-9_-]+)*>\s*$/i.test(line))
      return { error: 'Only bundled PlantUML libraries can be included.' }
  }

  const source = input.trim()
  const wrapped = /^@startuml\b/i.test(source)
  if (wrapped !== /^@enduml\s*$/im.test(source) || (wrapped && !/@enduml$/i.test(source)))
    return { error: 'Check the @startuml and @enduml pair.' }
  if ((source.match(/^\s*@start\w+/gim)?.length ?? 0) > Number(wrapped) ||
      /^\s*newpage\b/im.test(source))
    return { error: 'Use one diagram per block without page breaks.' }

  const jar = process.env.PLANTUML_JAR || (existsSync(localJar) ? localJar : managedJar)
  if (jar === managedJar) {
    if (!await installed()) return { needsInstall: true }
  } else if (!existsSync(jar)) {
    return { error: 'PLANTUML_JAR does not exist. Correct or unset it and restart Orca.' }
  }
  const args = ['-Xmx256m', '-Djava.awt.headless=true', '-DPLANTUML_SECURITY_PROFILE=SANDBOX',
    '-jar', jar, '-pipe', '-tsvg', '-charset', 'UTF-8', '-nometadata']
  return new Promise(resolve => {
    const child = execFile('java', args, {
      signal, timeout: 20000, killSignal: 'SIGKILL', maxBuffer: 4 * 1024 * 1024,
      env: { PATH: path, LANG: 'en_US.UTF-8', PLANTUML_SECURITY_PROFILE: 'SANDBOX' },
    }, (error, output) => {
      if (error?.code === 200) return resolve({ error: 'PlantUML syntax error. Check the source.' })
      if (error?.killed) return resolve({ error: 'Diagram exceeded the render limit.' })
      const svg = output.trim()
      if (error || !svg.includes('<svg ') || !svg.endsWith('</svg>') || svg.indexOf('</svg>') !== svg.length - 6)
        return resolve({ error: 'Render failed. Check Java, PlantUML and Graphviz.' })
      resolve({ image: 'data:image/svg+xml;base64,' + Buffer.from(svg).toString('base64') })
    })
    child.stdin.on('error', () => {}) // execFile reports startup failures and timeouts.
    child.stdin.end((wrapped ? source : '@startuml\n' + source + '\n@enduml') + '\n')
  })
}

export default function activate(orca) {
  orca.panels.handle('installPlantUML', () => installPlantUML())
  orca.panels.handle('render', (input, context) => render(input, context.signal))
}
