import { Editor, Extension, Node } from '@tiptap/core'
import { history, redoNoScroll, undoNoScroll } from '@tiptap/pm/history'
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

// Orca exposes the code editor's effective size, but not its zoom separately.
// Visual Markdown uses a larger sans-serif face and a fixed 1.7 line height.
function typography(t: { cssFontFamily:string; fontSize:number }) {
  const style = document.body.style
  style.setProperty('--editor-font', t.cssFontFamily)
  style.setProperty('--reading-size', Math.max(10, t.fontSize + 2) + 'px')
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

const Summary = Node.create({
  name:'sectionSummary', content:'inline*', defining:true,
  parseHTML: () => [{tag:'summary'}],
  renderHTML: () => ['summary',0],
  renderMarkdown: (node,h) => '<summary>' + h.renderChildren(node.content || []) + '</summary>',
})

const Section = Node.create({
  name:'foldSection', group:'block', content:'sectionSummary block+', isolating:true,
  parseHTML: () => [{tag:'details'}],
  renderHTML: () => ['details',{class:'fold',open:''},0],
  markdownTokenizer:{
    name:'foldSection', level:'block', start:'<details>',
    tokenize(src,_,lexer) {
      const match = /^<details>\s*<summary>([^\n]*?)<\/summary>\s*\n([\s\S]*?)^<\/details>[ \t]*(?=\n|$)/m.exec(src)
      if (!match || match.index !== 0 || match[2].includes('<details>')) return
      return {type:'foldSection', raw:match[0], text:match[1], tokens:lexer.blockTokens(match[2].trim())}
    },
  },
  parseMarkdown(token,h) {
    const body = h.parseChildren(token.tokens || [])
    const title = h.parseInline(h.tokenizeInline?.(token.text || '') || [])
    return h.createNode('foldSection',{},[h.createNode('sectionSummary',{},title),
      ...(body.length ? body : [{type:'paragraph'}])])
  },
  renderMarkdown: (node,h) => '<details>\n' + h.renderChildren(node.content || [],'\n\n') + '\n\n</details>',
})

const EditorHistory = Extension.create({
  name:'editorHistory',
  addProseMirrorPlugins: () => [history()],
  addCommands: () => ({
    undo: () => ({state,dispatch}) => undoNoScroll(state,dispatch),
    redo: () => ({state,dispatch}) => redoNoScroll(state,dispatch),
  }),
  addKeyboardShortcuts() {
    const undo = () => this.editor.commands.undo()
    const redo = () => this.editor.commands.redo()
    return {'Mod-z':undo,'Shift-Mod-z':redo,'Mod-y':redo,'Mod-я':undo,'Shift-Mod-я':redo}
  },
})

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
        codeBlock:false, trailingNode:false, undoRedo:false,
        link:{openOnClick:false,autolink:false,linkOnPaste:false,HTMLAttributes:{target:null}},
      }),
      EditorHistory, TaskList, TaskItem.configure({nested:true}), TableKit, Summary, Section, DiagramCode, PassiveImage, Markdown,
    ],
    editorProps:{
      attributes:{'aria-label':'Visual Markdown editor',spellcheck:'false'},
      handleDOMEvents:{
        click:(_, event) => followLink(page, event),
        beforeinput(view,event) {
          if (!view.editable) return false
          const command = event.inputType === 'historyUndo' ? undoNoScroll
            : event.inputType === 'historyRedo' ? redoNoScroll : undefined
          if (!command) return false
          event.preventDefault()
          command(view.state,view.dispatch)
          return true
        },
      },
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
