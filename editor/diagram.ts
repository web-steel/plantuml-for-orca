import CodeBlock from '@tiptap/extension-code-block'
import { closeHistory } from '@tiptap/pm/history'
import { Selection } from '@tiptap/pm/state'

type Point = { clientX:number; clientY:number }

function gestures(canvas: HTMLElement, signal: AbortSignal, apply: (factor:number, point:Point) => void) {
  // Chromium delivers trackpad pinches as Ctrl+wheel, even on macOS.
  function wheel(event: WheelEvent) {
    if (!event.ctrlKey || !event.deltaY) return
    event.preventDefault()
    event.stopPropagation()
    const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? canvas.clientHeight : 1
    apply(Math.exp(-event.deltaY * unit / 100), event)
  }
  let distance = 0
  function touch(event: TouchEvent) {
    if (event.touches.length !== 2) {
      distance = 0
      return
    }
    const a = event.touches[0]
    const b = event.touches[1]
    if (!(a.target instanceof Node && b.target instanceof Node)
      || !canvas.contains(a.target) || !canvas.contains(b.target)) return
    event.preventDefault()
    const next = Math.hypot(a.clientX-b.clientX, a.clientY-b.clientY)
    if (distance && next && event.type === 'touchmove') {
      apply(next / distance, {
        clientX:(a.clientX+b.clientX)/2, clientY:(a.clientY+b.clientY)/2,
      })
    }
    distance = next
  }
  const events = ['touchstart','touchmove','touchend','touchcancel'] as const
  canvas.addEventListener('wheel',wheel,{passive:false})
  for (const name of events) canvas.addEventListener(name,touch,{passive:false})
  signal.addEventListener('abort', () => {
    canvas.removeEventListener('wheel',wheel)
    for (const name of events) canvas.removeEventListener(name,touch)
  }, {once:true})
}

// Serialize Java work so opening a long document cannot spawn dozens of JVMs.
let queue = Promise.resolve()
const waiting = new Map<HTMLElement, () => void>()
let installing = false

function showSetup(canvas: HTMLElement, retry: () => void, error?: string) {
  waiting.set(canvas, retry)
  canvas.className = 'setup'
  canvas.textContent = error || 'Download PlantUML MIT 1.2026.2 from GitHub for local rendering. Requires Java 17+ and Graphviz.'
  const button = document.createElement('button')
  button.type = 'button'
  button.textContent = installing ? 'Installing…' : error ? 'Retry installation' : 'Install PlantUML'
  button.disabled = installing
  button.onclick = async () => {
    if (installing) return
    installing = true
    waiting.forEach((refresh, panel) => showSetup(panel, refresh))
    let failure: string | undefined
    try {
      const result = await orca.plugin.request('installPlantUML', null, {timeoutMs: 75000}) as
        {ok: true} | {error: string}
      if ('error' in result) failure = result.error
    } catch {
      failure = 'Could not install PlantUML. Check your connection or configure PLANTUML_JAR.'
    }
    installing = false
    waiting.forEach((refresh, panel) => failure ? showSetup(panel, refresh, failure) : refresh())
  }
  canvas.append(button)
}
export const DiagramCode = CodeBlock.extend({
  addNodeView() {
    return ({node, editor, getPos}) => {
      const language = node.attrs.language || ''
      const contentDOM = document.createElement('code')
      const pre = document.createElement('pre')
      pre.append(contentDOM)
      if (!/^(plantuml|puml|plantuml-raw)(?:\s|$)/i.test(language)) {
        return { dom: pre, contentDOM }
      }
      const dom = document.createElement('figure')
      dom.className = 'diagram'
      dom.innerHTML = `
        <header contenteditable="false">
          <strong>PlantUML</strong><span></span>
          <button disabled data-zoom aria-label="Zoom out">−</button>
          <button disabled data-zoom aria-label="Fit diagram">Fit</button>
          <button disabled data-zoom aria-label="Zoom in">+</button>
          <button type="button" class="save-diagram" disabled aria-label="Save SVG" title="Save SVG">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
              stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>
            </svg>
          </button>
          <button type="button" class="delete-diagram" aria-label="Delete diagram" title="Delete diagram">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
              stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
              <path d="M3 6h18M9 6V4h6v2M5 6l1 14h12l1-14M10 10v6m4-6v6"/>
            </svg>
          </button>
        </header>
        <div class="save-error" contenteditable="false" role="alert" hidden></div>
        <div class="canvas" contenteditable="false" role="status">Waiting…</div>
        <details><summary contenteditable="false">Source</summary></details>`
      const details = dom.querySelector('details')!
      details.append(pre)
      const canvas = dom.querySelector<HTMLElement>('.canvas')!
      const buttons = dom.querySelectorAll<HTMLButtonElement>('button[data-zoom]')
      const saveButton = dom.querySelector<HTMLButtonElement>('.save-diagram')!
      const saveError = dom.querySelector<HTMLElement>('.save-error')!
      const files = orca.files
      saveButton.hidden = !files || !orca.host.has('files.saveAs')
      let renderedImage: string | undefined
      let saving = false
      saveButton.onclick = async () => {
        if (!files || !renderedImage || saving) return
        saving = true
        saveButton.disabled = true
        saveError.hidden = true
        try {
          const bytes = atob(renderedImage.slice(renderedImage.indexOf(',') + 1))
          const svg = new TextDecoder().decode(Uint8Array.from(bytes, char => char.charCodeAt(0)))
          await files.saveAs({suggestedName:'diagram.svg', mimeType:'image/svg+xml', data:svg})
        } catch {
          saveError.textContent = 'Could not save the SVG. Try again.'
          saveError.hidden = false
        } finally {
          saving = false
          saveButton.disabled = !renderedImage
        }
      }
      const deleteButton = dom.querySelector<HTMLButtonElement>('.delete-diagram')!
      deleteButton.disabled = !editor.isEditable
      deleteButton.onmousedown = event => event.preventDefault()
      deleteButton.onclick = () => {
        if (!editor.isEditable) return
        const position = getPos()
        if (typeof position !== 'number') return
        const current = editor.state.doc.nodeAt(position)
        if (current?.type !== node.type || current.attrs.language !== language) return
        const transaction = editor.state.tr.delete(position, position + current.nodeSize)
        transaction.setSelection(Selection.near(transaction.doc.resolve(transaction.mapping.map(position))))
        editor.view.dispatch(closeHistory(transaction))
        // ProseMirror restores editor focus without scrolling to the caret.
        editor.view.focus()
      }
      let controller = new AbortController()
      let timer: ReturnType<typeof setTimeout>
      let source = node.textContent
      let scale = 1

      function schedule(delay: number) {
        waiting.delete(canvas)
        renderedImage = undefined
        saveButton.disabled = true
        saveError.hidden = true
        clearTimeout(timer)
        controller.abort()
        controller = new AbortController()
        const {signal} = controller
        timer = setTimeout(() => {
          queue = queue.then(async () => {
            if (signal.aborted) return
            canvas.className = 'canvas'
            canvas.textContent = 'Rendering…'
            buttons.forEach(b => b.disabled = true)
            try {
              const result = await orca.plugin.request('render', source, {signal, timeoutMs: 25000}) as
                {image: string} | {error: string} | {needsInstall: true}
              if (signal.aborted) return
              if ('needsInstall' in result) return showSetup(canvas, () => schedule(0))
              if ('error' in result) throw new Error(result.error)
              const image = new Image()
              image.alt = 'PlantUML diagram'
              image.src = result.image
              await image.decode()
              if (signal.aborted) return
              canvas.replaceChildren(image)
              renderedImage = result.image
              saveButton.disabled = saving
              buttons.forEach(b => b.disabled = false)
              const zoom = (next: number, point?: Point) => {
                const before = image.getBoundingClientRect()
                scale = Math.min(5, Math.max(.25, next))
                image.style.width = scale === 1 ? '' : Math.min(canvas.clientWidth - 36, image.naturalWidth) * scale + 'px'
                image.style.maxWidth = scale === 1 ? '' : 'none'
                buttons[1].textContent = scale === 1 ? 'Fit' : Math.round(scale * 100) + '%'
                if (!point || !before.width || !before.height) return
                // Keep the same point of the diagram under the gesture.
                const after = image.getBoundingClientRect()
                const x = (point.clientX - before.left) / before.width
                const y = (point.clientY - before.top) / before.height
                canvas.scrollLeft += after.left + x * after.width - point.clientX
                const page = document.scrollingElement
                if (page) page.scrollTop += after.top + y * after.height - point.clientY
              }
              gestures(canvas,signal,(factor,point) => zoom(scale * factor,point))
              buttons[0].onclick = () => zoom(scale / 1.25)
              buttons[1].onclick = () => zoom(1)
              buttons[2].onclick = () => zoom(scale * 1.25)
              zoom(scale)
            } catch (error) {
              if (signal.aborted) return
              canvas.className = 'error'
              canvas.textContent = error instanceof Error ? error.message : 'Unable to render diagram.'
              details.open = true
            }
          })
        }, delay)
      }

      schedule(0)
      return {
        dom, contentDOM,
        update(next) {
          if (next.type !== node.type || next.attrs.language !== language) return false
          if (source !== next.textContent) {
            source = next.textContent
            schedule(450)
          }
          return true
        },
        stopEvent: e => e.target instanceof Element && !!e.target.closest('button,summary,.canvas'),
        ignoreMutation: m => m.type !== 'selection' && !contentDOM.contains(m.target),
        destroy() { waiting.delete(canvas); clearTimeout(timer); controller.abort() },
      }
    }
  },
})
