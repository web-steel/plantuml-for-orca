import MarkdownIt from './vendor/markdown.js'
import { blocks, type Block } from './blocks'
import { styles } from './styles'

const markdown = new MarkdownIt({ html: false })
// Keep preview passive, even for remote images and autolinks.
markdown.renderer.rules.image = (tokens, index) =>
  markdown.utils.escapeHtml(tokens[index].content || 'Image')
markdown.renderer.rules.link_open = () => '<span class="link">'
markdown.renderer.rules.link_close = () => '</span>'

const css = document.createElement('style')
css.textContent = styles
document.head.append(css)
const page = document.createElement('main')
document.body.replaceChildren(page)

function prose(lines: string[]) {
  if (!lines.length) return
  const section = document.createElement('section')
  section.innerHTML = markdown.render(lines.join('\n'))
  section.querySelectorAll('li').forEach(li => {
    const first = li.firstElementChild
    const node = first?.tagName === 'P' && (first === li.firstChild || !li.firstChild?.textContent?.trim())
      ? first.firstChild : li.firstChild
    if (!(node instanceof Text)) return
    const task = /^\s*\[([ xX])\]\s+/.exec(node.data)
    if (!task) return
    node.deleteData(0, task[0].length)
    const checkbox = document.createElement('input')
    checkbox.type = 'checkbox'
    checkbox.checked = task[1] !== ' '
    checkbox.disabled = true
    li.classList.add('task')
    li.classList.toggle('done', checkbox.checked)
    li.prepend(checkbox)
  })
  page.append(...Array.from(section.childNodes))
}

function diagram(item: Block) {
  const box = document.createElement('figure')
  box.innerHTML = `
    <header><strong>PlantUML</strong><span>Line ${item.line}</span>
      <button disabled aria-label="Zoom out">−</button>
      <button disabled>Fit</button>
      <button disabled aria-label="Zoom in">+</button>
    </header>
    <div class="canvas" role="status">Waiting…</div>
    <details><summary>Source</summary><pre></pre></details>`
  box.querySelector('pre')!.textContent = item.source
  page.append(box)
  const canvas = box.querySelector<HTMLElement>('.canvas')!
  const fail = (message: string) => {
    canvas.className = 'error'
    canvas.textContent = message
    box.querySelector('details')!.open = true
  }
  return async (signal: AbortSignal) => {
    if (!item.closed) return fail('Unclosed PlantUML block.')
    canvas.textContent = 'Rendering…'
    try {
      const result = await orca.plugin.request('render', item.source, { signal, timeoutMs: 25000 }) as
        { image: string } | { error: string }
      if ('error' in result) return fail(result.error)
      const image = new Image()
      image.alt = 'PlantUML diagram at line ' + item.line
      image.src = result.image
      await image.decode()
      canvas.replaceChildren(image)
      const buttons = box.querySelectorAll('button')
      buttons.forEach(button => button.disabled = false)
      let scale = 1
      function zoom(next: number) {
        scale = Math.max(0.25, Math.min(5, next))
        image.style.width = scale === 1 ? '' : Math.min(canvas.clientWidth, image.naturalWidth) * scale + 'px'
        image.style.maxWidth = scale === 1 ? '' : 'none'
        buttons[1].textContent = scale === 1 ? 'Fit' : Math.round(scale * 100) + '%'
      }
      buttons[0].onclick = () => zoom(scale / 1.25)
      buttons[1].onclick = () => zoom(1)
      buttons[2].onclick = () => zoom(scale * 1.25)
    } catch {
      if (!signal.aborted) fail('Could not display this diagram. Check the Orca plugin logs.')
    }
  }
}

let active: AbortController | undefined
async function display(text: string) {
  active?.abort()
  active = new AbortController()
  const { signal } = active
  page.replaceChildren()
  const lines = text.split(/\r?\n/)
  const jobs = []
  let offset = 0
  for (const item of blocks(text)) {
    prose(lines.slice(offset, item.line - 1))
    jobs.push(diagram(item))
    offset = item.end
  }
  prose(lines.slice(offset))
  for (const job of jobs) {
    if (signal.aborted) break
    await job(signal)
  }
}

if (!orca.document) throw new Error('Open a document in Orca')
const session = await orca.document.session<string>()
void display(session.value)
session.onReplace(display)
