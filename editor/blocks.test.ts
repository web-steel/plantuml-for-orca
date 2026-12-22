import { assert, test } from 'orca/testing'
import { blocks } from './blocks'

test('finds fenced blocks in order and preserves source', () => {
  const result = blocks('# Title\r\n```plantuml\r\nA -> B\r\n```\r\n~~~PUML\r\nB -> A\r\n~~~')
  assert.equal(result.length, 2)
  assert.equal(result[0].line, 2)
  assert.equal(result[0].source, 'A -> B')
  assert.equal(result[1].source, 'B -> A')
})

test('ignores examples nested in longer fences', () => {
  assert.equal(blocks('````md\n```plantuml\n@startuml\n@enduml\n```\n````').length, 0)
})

test('keeps standalone delimiters and reports incomplete blocks', () => {
  const source = '@startuml\nA -> B\n@enduml'
  const result = blocks(source + '\n@startuml')
  assert.equal(result[0].source, source)
  assert.equal(result[0].closed, true)
  assert.equal(result[1].closed, false)
})
