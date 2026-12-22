export function slug(text: string) {
  return text.normalize('NFC').trim().toLowerCase()
    .replace(/[^\p{L}\p{M}\p{N}_\s-]/gu, '').replace(/\s/g, '-')
}

export function resolveAnchor(fragment: string, ids: string[]) {
  let key: string
  try { key = decodeURIComponent(fragment) } catch { return }
  if (ids.includes(key)) return key
  const normalize = (s: string) => slug(s).replace(/-+/g, '-')
  const target = normalize(key)
  if (!target) return
  const match = ids.find(id => normalize(id) === target)
  if (match) return match
  // A heading may have acquired a suffix since the contents were written.
  const longer = ids.filter(id => normalize(id).startsWith(target + '-'))
  return longer.length === 1 ? longer[0] : undefined
}


export function followLink(page: HTMLElement, event: MouseEvent) {
  const link = event.target instanceof Element && event.target.closest('a')
  if (!link) return false
  event.preventDefault()
  const href = link.getAttribute('href') || ''
  if (!href.startsWith('#')) return false
  const headings = new Map<string, HTMLElement>()
  page.querySelectorAll<HTMLElement>('h1,h2,h3,h4,h5,h6').forEach(heading => {
    const base = slug(heading.textContent || '') || 'heading'
    let id = base
    for (let i = 1; headings.has(id); i++) id = base + '-' + i
    headings.set(id, heading)
  })
  const id = resolveAnchor(href.slice(1), [...headings.keys()])
  if (!id) return false
  headings.get(id)!.scrollIntoView({ block: 'start' })
  return true
}
