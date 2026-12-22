import { Editor } from '@tiptap/core'
import { StarterKit } from '@tiptap/starter-kit'
import { TaskItem, TaskList } from '@tiptap/extension-list'
import { TableKit } from '@tiptap/extension-table'
import { Image as MarkdownImage } from '@tiptap/extension-image'
import { Markdown } from '@tiptap/markdown'
import { DiagramCode } from './diagram'
import { followLink } from './navigation'
import { prepare, serializer } from './document'
import { toolbar } from './toolbar'
import { styles } from './styles'

if (!orca.document) throw new Error('Open a document in Orca')
const session = await orca.document.session<string>()
const css = document.createElement('style')
css.textContent = styles
document.head.append(css)
const bar = document.createElement('nav')
bar.setAttribute('role','toolbar')
bar.setAttribute('aria-label','Markdown formatting')
const page = document.createElement('main')
const status = document.createElement('output')
status.className = 'render-status'
const strip = document.createElement('div')
strip.className = 'strip'
strip.append(bar, status)
document.body.replaceChildren(strip, page)

function report() {
  const count = page.querySelectorAll('figure.diagram').length
  const ready = page.querySelectorAll('figure.diagram .canvas img').length
  const failed = page.querySelectorAll('figure.diagram .error').length
  status.hidden = !count
  status.textContent = count ? 'Diagrams ' + ready + '/' + count + (failed ? ' · ' + failed + ' failed' : '') : ''
}
new MutationObserver(report).observe(page, {subtree:true, childList:true})

function typography(t: { cssFontFamily:string; fontSize:number; fontWeight:string; lineHeight:number }) {
  const style = document.body.style
  style.setProperty('--editor-font', t.cssFontFamily)
  style.setProperty('--editor-size', t.fontSize + 'px')
  style.setProperty('--editor-weight', t.fontWeight)
  style.setProperty('--editor-leading', String(t.lineHeight > 4 ? t.lineHeight / t.fontSize : t.lineHeight || 1.7))
}

if (orca.host.has('editor.readTypography')) {
  orca.on('editor.typography.changed', typography)
  void orca.host.call('events.subscribe', {event:'editor.typography.changed'}).catch(() => {})
  const refresh = () => orca.host.call('editor.readTypography').then(typography).catch(() => {})
  orca.on('theme', refresh)
  void refresh()
}

// Keep image syntax editable without making any network requests.
const PassiveImage = MarkdownImage.extend({
  renderHTML({node}) {
    return ['span', {class:'image-label'}, node.attrs.alt || 'Image']
  },
}).configure({inline:true})

let editor: Editor | undefined
function open(text: string) {
  editor?.destroy()
  bar.replaceChildren()
  document.querySelector('form')?.remove()
  const instance = new Editor({
    element:page,
    editable:!session.readOnly,
    injectCSS:false,
    content:prepare(text),
    contentType:'markdown',
    extensions:[
      StarterKit.configure({
        codeBlock:false, trailingNode:false,
        link:{openOnClick:false,autolink:false,linkOnPaste:false,HTMLAttributes:{target:null}},
      }),
      TaskList, TaskItem.configure({nested:true}), TableKit, DiagramCode, PassiveImage, Markdown,
    ],
    editorProps:{
      attributes:{'aria-label':'Visual Markdown editor',spellcheck:'false'},
      handleDOMEvents:{click:(_, event) => followLink(page, event)},
    },
  })
  const value = serializer(instance,text)
  instance.on('update', () => {
    if (!session.readOnly) session.change(value())
  })
  toolbar(instance,bar)
  editor = instance
}
open(session.value)
session.onReplace(open)
