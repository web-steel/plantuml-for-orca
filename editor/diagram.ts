import CodeBlock from '@tiptap/extension-code-block'

// Serialize Java work so opening a long document cannot spawn dozens of JVMs.
let queue = Promise.resolve()
export const DiagramCode = CodeBlock.extend({
  addNodeView() {
    return ({node}) => {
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
          <button disabled aria-label="Zoom out">−</button>
          <button disabled aria-label="Fit diagram">Fit</button>
          <button disabled aria-label="Zoom in">+</button>
        </header>
        <div class="canvas" contenteditable="false" role="status">Waiting…</div>
        <details><summary contenteditable="false">Source</summary></details>`
      const details = dom.querySelector('details')!
      details.append(pre)
      const canvas = dom.querySelector<HTMLElement>('.canvas')!
      const buttons = dom.querySelectorAll('button')
      let controller = new AbortController()
      let timer: ReturnType<typeof setTimeout>
      let source = node.textContent
      let scale = 1

      function schedule(delay: number) {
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
                {image: string} | {error: string}
              if ('error' in result) throw new Error(result.error)
              const image = new Image()
              image.alt = 'PlantUML diagram'
              image.src = result.image
              await image.decode()
              if (signal.aborted) return
              canvas.replaceChildren(image)
              buttons.forEach(b => b.disabled = false)
              const zoom = (next: number) => {
                scale = Math.min(5, Math.max(.25, next))
                image.style.width = scale === 1 ? '' : Math.min(canvas.clientWidth - 36, image.naturalWidth) * scale + 'px'
                image.style.maxWidth = scale === 1 ? '' : 'none'
                buttons[1].textContent = scale === 1 ? 'Fit' : Math.round(scale * 100) + '%'
              }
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
        destroy() { clearTimeout(timer); controller.abort() },
      }
    }
  },
})
