import type { Editor } from '@tiptap/core'

export function toolbar(editor: Editor, bar: HTMLElement) {
  const states: (() => void)[] = []
  const chain = () => editor.chain().focus()
  const menu = document.createElement('div')
  menu.className = 'more'
  menu.hidden = true
  bar.parentElement!.after(menu)
  let container: HTMLElement = bar
  const icon = (path:string) => '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + path + '"/></svg>'
  function button(label: string, icon: string, run: () => void, active?: () => boolean) {
    const b = document.createElement('button')
    b.type = 'button'
    b.title = label
    b.setAttribute('aria-label', label)
    b.innerHTML = icon
    b.onmousedown = e => e.preventDefault()
    b.onclick = () => {
      if (menu.contains(b)) close()
      run()
    }
    container.append(b)
    states.push(() => {
      b.disabled = !editor.isEditable
      if (active) b.setAttribute('aria-pressed', String(active()))
    })
    return b
  }
  function separator() { bar.append(document.createElement('i')) }
  const levels = ['M17 10l3-2v10','M16 10c0-3 6-3 6 0 0 2-6 5-6 8h6','M16 8h6l-4 4c6 0 5 7-2 6','M20 7l-5 7h7m-2-3v7','M22 8h-6v4c8-2 8 7 0 6','M21 7c-5 1-7 11-2 11a3 3 0 1 0-3-3']
  function heading(level:1|2|3|4|5|6) {
    const label = 'Heading ' + level
    button(label,icon('M3 5v14M12 5v14M3 12h9' + levels[level-1]) + (level>3 ? label : ''),
      () => chain().toggleHeading({level}).run(), () => editor.isActive('heading',{level}))
  }
  button('Paragraph',icon('M19 4H9a5 5 0 0 0 0 10h2M11 4v16M16 4v16'),
    () => chain().setParagraph().run(), () => editor.isActive('paragraph'))
  heading(1)
  heading(2)
  heading(3)
  separator()
  button('Bold','<b>B</b>', () => chain().toggleBold().run(), () => editor.isActive('bold'))
  button('Italic','<em>I</em>', () => chain().toggleItalic().run(), () => editor.isActive('italic'))
  button('Strike','<s>S</s>', () => chain().toggleStrike().run(), () => editor.isActive('strike'))
  separator()
  button('Bullet list',icon('M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1'), () => chain().toggleBulletList().run(), () => editor.isActive('bulletList'))
  button('Numbered list',icon('M10 5h11M10 12h11M10 19h11M2 4l2-1v6M2 9h4M2 15c0-3 4-3 4 0l-4 5h4'), () => chain().toggleOrderedList().run(), () => editor.isActive('orderedList'))
  button('Checklist',icon('M10 5h11M10 12h11M10 19h11M2 3h4v4H2zM2 12l1 1 3-3M2 19l1 1 3-3'), () => chain().toggleTaskList().run(), () => editor.isActive('taskList'))
  separator()
  button('Quote',icon('M3 5h7v10q0 5-7 5v-3q4 0 4-4H3zM14 5h7v10q0 5-7 5v-3q4 0 4-4h-4z'), () => chain().toggleBlockquote().run(), () => editor.isActive('blockquote'))
  function address(image: boolean) {
    const form = document.createElement('form')
    const input = document.createElement('input')
    input.placeholder = image ? 'Image path' : 'URL or #heading'
    input.value = image ? '' : editor.getAttributes('link').href || ''
    const apply = document.createElement('button')
    apply.textContent = 'Apply'
    const cancel = document.createElement('button')
    cancel.type = 'button'
    cancel.textContent = 'Cancel'
    cancel.onclick = () => { form.remove(); editor.commands.focus() }
    form.onkeydown = event => { if (event.key === 'Escape') cancel.click() }
    form.onsubmit = event => {
      event.preventDefault()
      const href = input.value.trim()
      if (image && href) chain().setImage({src:href, alt:editor.state.doc.textBetween(editor.state.selection.from, editor.state.selection.to) || 'Image'}).run()
      else if (!image && !href) chain().extendMarkRange('link').unsetLink().run()
      else if (!image && editor.state.selection.empty && !editor.isActive('link'))
        chain().insertContent({type:'text',text:href,marks:[{type:'link',attrs:{href}}]}).run()
      else if (!image) chain().extendMarkRange('link').setLink({href}).run()
      form.remove()
    }
    form.append(input,apply,cancel)
    document.querySelector('form')?.remove()
    bar.parentElement!.after(form)
    input.focus()
  }
  button('Link',icon('M10 14l4-4M8 11l-3 3a4 4 0 0 0 6 6l3-3M16 13l3-3a4 4 0 0 0-6-6l-3 3'), () => address(false), () => editor.isActive('link'))
  button('Image',icon('M3 3h18v18H3zM3 19l6-6 3 3 5-6 4 4M10 8a1.5 1.5 0 1 0-3 0 1.5 1.5 0 1 0 3 0'), () => address(true))
  function close() {
    menu.hidden = true
    more.setAttribute('aria-expanded','false')
  }
  const more = button('More',icon('M4 12h1M12 12h1M20 12h1'), () => {
    if (!menu.hidden) return close()
    menu.hidden = false
    more.setAttribute('aria-expanded','true')
    const rect = more.getBoundingClientRect()
    menu.style.top = rect.bottom + 3 + 'px'
    menu.style.left = Math.max(4,Math.min(window.innerWidth-212,rect.right-menu.offsetWidth)) + 'px'
  })
  close()
  const outside = (e:Event) => {
    if (e.target instanceof Node && !more.contains(e.target) && !menu.contains(e.target)) close()
  }
  const escape = (e:KeyboardEvent) => {
    if (e.key === 'Escape' && !menu.hidden) { close(); more.focus() }
  }
  document.addEventListener('pointerdown',outside)
  document.addEventListener('keydown',escape)
  editor.on('destroy',() => {
    menu.remove()
    document.removeEventListener('pointerdown',outside)
    document.removeEventListener('keydown',escape)
  })
  container = menu
  menu.innerHTML = '<small>Headings</small>'
  heading(4)
  heading(5)
  heading(6)
  menu.append(document.createElement('hr'))
  button('Collapsible section',icon('M9 5l7 7-7 7')+'Collapsible section', () => chain().insertContent({
    type:'foldSection',content:[
      {type:'sectionSummary',content:[{type:'text',text:'Summary'}]},
      {type:'paragraph',content:[{type:'text',text:'Details'}]},
    ],
  }).run())
  menu.append(document.createElement('hr'))
  button('Inline code',icon('M8 6l-6 6 6 6M16 6l6 6-6 6')+'Inline code', () => chain().toggleCode().run(), () => editor.isActive('code'))
  button('Code block',icon('M9 3H6v7l-3 2 3 2v7h3M15 3h3v7l3 2-3 2v7h-3')+'Code block', () => chain().toggleCodeBlock().run(), () => editor.isActive('codeBlock'))
  button('Divider',icon('M3 12h18')+'Divider', () => chain().setHorizontalRule().run())
  button('Table',icon('M3 4h18v16H3zM3 10h18M12 10v10')+'Table', () => chain().insertTable({rows:3,cols:3,withHeaderRow:true}).run())
  const table = document.createElement('span')
  menu.append(table)
  for (const [label, action] of [
    ['+ Row', () => chain().addRowAfter().run()],
    ['+ Column', () => chain().addColumnAfter().run()],
    ['− Row', () => chain().deleteRow().run()],
    ['− Column', () => chain().deleteColumn().run()],
    ['Delete table', () => chain().deleteTable().run()],
  ] as const) {
    button(label,label,action)
    table.append(menu.lastElementChild!)
  }
  states.push(() => table.hidden = !editor.isActive('table'))
  container = bar
  separator()
  button('Insert PlantUML diagram','PlantUML', () => chain().insertContent([
    {type:'codeBlock',attrs:{language:'plantuml'},content:[{type:'text',text:'@startuml\nA -> B: Message\n@enduml'}]},
    {type:'paragraph'},
  ]).run())
  separator()
  button('Undo',icon('M9 5l-6 6 6 6M3 11h11a6 6 0 0 1 6 6v2'), () => {
    if (editor.commands.undo()) editor.view.focus()
  })
  button('Redo',icon('M15 5l6 6-6 6M21 11h-11a6 6 0 0 0-6 6v2'), () => {
    if (editor.commands.redo()) editor.view.focus()
  })
  const refresh = () => states.forEach(update => update())
  editor.on('transaction', refresh)
  refresh()
}
