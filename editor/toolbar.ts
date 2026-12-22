import type { Editor } from '@tiptap/core'

export function toolbar(editor: Editor, bar: HTMLElement) {
  const states: (() => void)[] = []
  const chain = () => editor.chain().focus()
  function button(label: string, icon: string, run: () => void, active?: () => boolean) {
    const b = document.createElement('button')
    b.type = 'button'
    b.title = label
    b.setAttribute('aria-label', label)
    b.innerHTML = icon
    b.onmousedown = e => e.preventDefault()
    b.onclick = run
    bar.append(b)
    states.push(() => {
      b.disabled = !editor.isEditable
      if (active) b.setAttribute('aria-pressed', String(active()))
    })
  }
  function separator() { bar.append(document.createElement('i')) }
  const heading = document.createElement('select')
  heading.setAttribute('aria-label', 'Headings')
  heading.append(new Option('Text', '0'))
  for (let i = 1; i <= 6; i++) heading.append(new Option('Heading ' + i, String(i)))
  heading.onchange = () => {
    const level = Number(heading.value) as 1|2|3|4|5|6
    if (level) chain().setHeading({level}).run()
    else chain().setParagraph().run()
  }
  bar.append(heading)
  states.push(() => {
    heading.disabled = !editor.isEditable
    heading.value = String(editor.getAttributes('heading').level || 0)
  })
  separator()
  button('Bold','<b>B</b>', () => chain().toggleBold().run(), () => editor.isActive('bold'))
  button('Italic','<em>I</em>', () => chain().toggleItalic().run(), () => editor.isActive('italic'))
  button('Strike','<s>S</s>', () => chain().toggleStrike().run(), () => editor.isActive('strike'))
  button('Inline code','&lt;/&gt;', () => chain().toggleCode().run(), () => editor.isActive('code'))
  button('Code block','{ }', () => chain().toggleCodeBlock().run(), () => editor.isActive('codeBlock'))
  separator()
  button('Bullet list','• ☰', () => chain().toggleBulletList().run(), () => editor.isActive('bulletList'))
  button('Numbered list','1. ☰', () => chain().toggleOrderedList().run(), () => editor.isActive('orderedList'))
  button('Checklist','☑', () => chain().toggleTaskList().run(), () => editor.isActive('taskList'))
  button('Quote','❞', () => chain().toggleBlockquote().run(), () => editor.isActive('blockquote'))
  separator()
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
  button('Link','Link', () => address(false), () => editor.isActive('link'))
  button('Image','Image', () => address(true))
  button('Table','▦', () => chain().insertTable({rows:3,cols:3,withHeaderRow:true}).run())
  const table = document.createElement('span')
  bar.append(table)
  for (const [label, action] of [
    ['+ Row', () => chain().addRowAfter().run()],
    ['+ Column', () => chain().addColumnAfter().run()],
    ['− Row', () => chain().deleteRow().run()],
    ['− Column', () => chain().deleteColumn().run()],
    ['Delete table', () => chain().deleteTable().run()],
  ] as const) {
    button(label,label,action)
    table.append(bar.lastElementChild!)
  }
  states.push(() => table.hidden = !editor.isActive('table'))
  button('Divider','―', () => chain().setHorizontalRule().run())
  separator()
  button('Insert PlantUML diagram','PlantUML', () => chain().insertContent([
    {type:'codeBlock',attrs:{language:'plantuml'},content:[{type:'text',text:'@startuml\nA -> B: Message\n@enduml'}]},
    {type:'paragraph'},
  ]).run())
  separator()
  button('Undo','↶', () => chain().undo().run())
  button('Redo','↷', () => chain().redo().run())
  const refresh = () => states.forEach(update => update())
  editor.on('transaction', refresh)
  refresh()
}
