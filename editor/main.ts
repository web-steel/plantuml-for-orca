import { blocks } from './blocks'

if (!orca.document) throw new Error('Open a document in Orca')
const session = await orca.document.session<string>()
document.body.style.cssText =
  'margin:20px;font:14px system-ui;color:var(--orca-foreground);background:var(--orca-background)'

function display(text: string) {
  const items = blocks(text)
  const heading = document.createElement('h2')
  heading.textContent = items.length ? 'PlantUML · ' + items.length : 'Блоки PlantUML не найдены'
  document.body.replaceChildren(heading)
  for (const item of items) {
    const title = document.createElement('strong')
    title.textContent = 'Строка ' + item.line + (item.closed ? '' : ' · Блок не закрыт')
    const source = document.createElement('pre')
    source.style.cssText = 'overflow:auto;padding:16px;border:1px solid #8886;border-radius:6px'
    source.textContent = item.source
    document.body.append(title, source)
  }
}

display(session.value)
session.onReplace(display)
