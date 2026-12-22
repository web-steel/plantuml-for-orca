import type { Editor } from '@tiptap/core'
import type { Node } from '@tiptap/pm/model'
import { blocks } from './blocks'

// Wrap standalone diagrams only inside the parser. Never add fences to a .puml file.
export function prepare(text: string) {
  const lines = text.split(/\r?\n/)
  for (const item of blocks(text).reverse()) {
    if (/^\s*@startuml\b/i.test(lines[item.line - 1])) {
      lines.splice(item.end, 0, '~~~')
      lines.splice(item.line - 1, 0, '~~~plantuml-raw')
    }
  }
  return lines.join('\n')
}

function unwrap(text: string) {
  return text.replace(/^(~~~|`{3})plantuml-raw\n([\s\S]*?)\n\1(?=\n|$)/gm, '$2')
}

// Retain original Markdown for unmodified top-level nodes, including fence
// styles, list indentation, and spacing. Undo to the original is byte exact.
export function serializer(editor: Editor, original: string) {
  const initial = editor.state.doc
  const md = editor.markdown!
  const source = prepare(original)
  const spans = new Map<Node, {start:number; end:number}>()
  let cursor = 0
  let index = 0
  const tokens = md.instance.lexer(source)
  // Definitions have no ProseMirror node. Keep them available when parsing
  // individual blocks and when rebuilding the document after a split.
  const definitions = tokens.filter(token => token.type === 'def')
    .map(token => token.raw.replace(/\n+$/, ''))
  const references = definitions.length ? '\n\n' + definitions.join('\n') : ''
  for (const token of tokens) {
    const start = source.indexOf(token.raw, cursor)
    if (start < 0) break
    cursor = start + token.raw.length
    if (token.type === 'space' || token.type === 'def') continue
    const raw = token.raw.replace(/^\n+|\n+$/g, '')
    const contentStart = start + token.raw.indexOf(raw)
    const parsed = md.parse(raw + (raw.includes('[') ? references : '')).content || []
    for (const part of parsed) {
      while (index < initial.childCount && initial.child(index).type.name === 'paragraph'
        && !initial.child(index).content.size && part.type !== 'paragraph') index++
      if (index >= initial.childCount) break
      const child = initial.child(index++)
      if (parsed.length === 1 && child.eq(editor.schema.nodeFromJSON(part))) {
        spans.set(child, { start:contentStart, end:contentStart + raw.length })
      }
    }
  }
  const serialize = (node: Node) => md.serialize({type:'doc',content:[node.toJSON()]})
  return () => {
    const doc = editor.state.doc
    if (initial.eq(doc)) return original
    let result = ''
    const sameLength = doc.childCount === initial.childCount
    let last = 0
    const changed = new Set<number>()
    if (sameLength) doc.forEach((node, _, i) => {
      if (!node.eq(initial.child(i))) changed.add(i)
    })
    if (sameLength && [...changed].every(i => spans.has(initial.child(i)))) {
      doc.forEach((node, _, i) => {
        const old = initial.child(i)
        const span = spans.get(old)!
        if (old.eq(node)) return
        result += source.slice(last, span.start) + serialize(node)
        last = span.end
      })
      result += source.slice(last)
    } else {
      const parts: string[] = []
      doc.forEach(node => {
        const span = spans.get(node)
        parts.push(span ? source.slice(span.start, span.end) : serialize(node))
      })
      result = parts.join('\n\n') + references
      if (original.endsWith('\n')) result += '\n'
    }
    const value = unwrap(result)
    return original.includes('\r\n') ? value.replace(/\n/g, '\r\n') : value
  }
}
