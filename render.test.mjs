import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { render } from './worker.mjs'

test('renders a sequence without explicit delimiters and a standalone component diagram', async () => {
  const component = await readFile(new URL('./examples/library.puml', import.meta.url), 'utf8')
  for (const [source, label] of [['Reader -> Library: Reserve', 'Reserve'], [component, 'Catalog']]) {
    const result = await render(source)
    assert.ok(result.image, result.error)
    const svg = Buffer.from(result.image.split(',')[1], 'base64').toString()
    assert.match(svg, /<svg /)
    assert.ok(svg.includes(label))
    assert.ok(!svg.includes('SRC=['))
  }
})

test('reports invalid syntax', async () => {
  assert.match((await render('invalid nonsense?!')).error, /syntax/i)
})

test('rejects external includes, oversized input and multiple diagrams', async () => {
  for (const source of ['!includeurl https://example.invalid/file', '!include file.txt',
    '!include <../file>', '!include <https://example.invalid>', '!include <lib> extra',
    'x'.repeat(131073), '@startuml\n@enduml\n@startuml\n@enduml']) {
    assert.ok((await render(source)).error)
  }
})

test('renders bundled libraries in sandbox mode', async () => {
  const result = await render([
    '!include <C4/C4_Container>',
    '!include <cloudinsight/postgresql>',
    'ContainerDb(db, "Library", "PostgreSQL", "Books", $sprite="postgresql")',
  ].join('\n'))
  assert.ok(result.image, result.error)
  assert.match(Buffer.from(result.image.split(',')[1], 'base64').toString(), /Library/)
})

test('installation is opt-in, shares downloads and discards corrupt files', async t => {
  const { mkdtemp, copyFile, readdir, rm } = await import('node:fs/promises')
  const { tmpdir } = await import('node:os')
  const { join } = await import('node:path')
  const { execFileSync } = await import('node:child_process')
  const dir = await mkdtemp(join(tmpdir(), 'plantuml-install-'))
  t.after(() => rm(dir, {recursive:true, force:true}))
  await copyFile(new URL('./worker.mjs', import.meta.url), join(dir, 'worker.mjs'))
  execFileSync(process.execPath, ['--input-type=module', '-e', `
    import assert from 'node:assert/strict'
    import { render, installPlantUML } from './worker.mjs'
    let requests = 0
    globalThis.fetch = async () => {
      requests++
      return new Response('invalid jar')
    }
    assert.deepEqual(await render('A -> B'), {needsInstall:true})
    assert.equal(requests, 0)
    const first = installPlantUML()
    assert.equal(installPlantUML(), first)
    assert.match((await first).error, /checksum/)
    assert.equal(requests, 1)
    assert.deepEqual(await render('A -> B'), {needsInstall:true})
  `], { cwd:dir, env:{...process.env, HOME:dir, USERPROFILE:dir, PLANTUML_JAR:''} })
  assert.ok(!(await readdir(dir)).includes('.plantuml-for-orca'))
})
