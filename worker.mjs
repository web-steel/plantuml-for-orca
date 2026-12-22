import { execFile } from 'node:child_process'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const localJar = fileURLToPath(new URL('./.orca/plantuml.jar', import.meta.url))
const path = [process.env.PATH, '/opt/homebrew/bin', '/usr/local/bin'].filter(Boolean).join(':')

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

  const jar = process.env.PLANTUML_JAR || localJar
  if (!existsSync(jar)) return { error: 'Set PLANTUML_JAR or place plantuml.jar in .orca/.' }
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
  orca.panels.handle('render', (input, context) => render(input, context.signal))
}
