export interface Block {
  line: number
  end: number
  source: string
  closed: boolean
}

// Skip unrelated fences so Markdown examples don't become diagrams.
export function blocks(text: string): Block[] {
  const lines = text.split(/\r?\n/)
  const result: Block[] = []
  for (let i = 0; i < lines.length; i++) {
    const fence = /^ {0,3}(`{3,}|~{3,})\s*(.*)$/.exec(lines[i])
    const raw = /^\s*@startuml\b/i.test(lines[i])
    if (!fence && !raw) continue

    const start = i
    const end = fence
      ? new RegExp('^ {0,3}' + fence[1][0] + '{' + fence[1].length + ',}\\s*$')
      : /^\s*@enduml\s*$/i
    while (++i < lines.length && !end.test(lines[i])) {}
    if (fence && !/^(?:plantuml|puml)(?:\s|$)/i.test(fence[2])) continue
    result.push({
      line: start + 1,
      end: Math.min(i + 1, lines.length),
      source: lines.slice(fence ? start + 1 : start, fence ? i : i + 1).join('\n'),
      closed: i < lines.length,
    })
  }
  return result
}
