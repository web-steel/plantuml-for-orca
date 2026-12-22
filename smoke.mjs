import { JSDOM } from 'jsdom'
import assert from 'node:assert/strict'
import {render} from './worker.mjs'
import {readFileSync} from 'node:fs'
import manifest from './orca-plugin.json' with {type:'json'}
// Orca treats a .js editor entry as page text. Exercise the declared page
// and its module instead of bypassing the manifest with a direct import.
const entry = new URL(manifest.contributes.customEditors[0].entry, import.meta.url)
assert.match(entry.pathname, /\.html$/)
const {window}=new JSDOM(readFileSync(entry,'utf8'),{pretendToBeVisual:true,url:'https://example.invalid/'})
const script = window.document.querySelector('script[type="module"][src]')
assert.ok(script)
for(const key of ['window','document','HTMLElement','HTMLInputElement','HTMLAnchorElement','HTMLDivElement','HTMLPreElement','HTMLTableElement','HTMLTableCellElement','HTMLTableRowElement','HTMLTableSectionElement','HTMLLIElement','HTMLOListElement','HTMLUListElement','Text','Element','Node','NodeFilter','DOMParser','Option','MutationObserver','ShadowRoot','Image','getComputedStyle','requestAnimationFrame','cancelAnimationFrame','DOMException','KeyboardEvent','Event','CustomEvent','MouseEvent','File','ClipboardEvent','getSelection'])globalThis[key]=window[key]
globalThis.innerHeight=1000
window.Range.prototype.getClientRects=()=>[]
window.Range.prototype.getBoundingClientRect=()=>({top:0,bottom:0})
let jumps=[]
HTMLElement.prototype.scrollIntoView=function(){jumps.push(this)}
Image.prototype.decode=async function(){assert.match(atob(this.src.split(',')[1]),/<svg /)}
let replace
const edits=[]
const savedFiles=[]
const source='# Example\n\n[Jump](#section)\n\n## Section\n\nSome text\n\n- [ ] Check\n\n~~~plantuml\nA -> B: Hello\n~~~\n'
const session={value:source,readOnly:false,onReplace:f=>replace=f,change:s=>edits.push(s)}
globalThis.orca={document:{session:async()=>session},host:{has:()=>true,call:async()=>({cssFontFamily:'Test',fontSize:16,fontWeight:'400',lineHeight:24})},on(){},plugin:{request:(_,src,{signal})=>render(src,signal)}}
orca.files = {saveAs:async file => { savedFiles.push(file); return {status:'cancelled'} }}
await import(new URL(script.getAttribute('src'),entry).href)
const $=s=>document.querySelector(s)
const all=s=>Array.from(document.querySelectorAll(s))
const tick=ms=>new Promise(r=>setTimeout(r,ms))
await tick(60)
for(const anchor of all('a[href^="#"]'))anchor.click()
console.log('TOC',all('a[href^="#"]').length,jumps.length,new Set(jumps).size)
console.log('Counts',Object.fromEntries(['h1','h2','h3','table','input','input:checked','figure','nav button','[contenteditable=true]'].map(s=>[s,all(s).length])))
assert.equal(edits.length,0)

assert.equal(jumps.length,1)
assert.equal(jumps[0],$('h2'))
assert.equal($('body').style.getPropertyValue('--editor-font'),'Test')
const ed=$('.tiptap').editor
$('input').click()
assert.equal(edits.at(-1),source.replace('[ ]','[x]'))
$('button[aria-label=Undo]').click()
assert.equal(edits.at(-1),source)
$('button[aria-label=Redo]').click()
assert.equal(edits.at(-1),source.replace('[ ]','[x]'))
ed.commands.setTextSelection({from:1,to:8})
$('button[aria-label=Bold]').click()
assert.ok($('h1 strong'))
assert.equal(edits.at(-1),source.replace('[ ]','[x]').replace('Example','**Example**'))
replace('@startuml\nA -> B: Hello\n@enduml\n')
const standalone=$('.tiptap').editor
standalone.commands.insertContentAt(standalone.state.doc.firstChild.textContent.indexOf('Hello')+1,'Say ')
assert.equal(edits.at(-1),'@startuml\nA -> B: Say Hello\n@enduml\n')
replace('## Test\r\n\r\nText\r\n')
$('.tiptap').editor.commands.insertContentAt(1,'Updated ')
assert.equal(edits.at(-1),'## Updated Test\r\n\r\nText\r\n')
replace('First\n\nSecond')
$('.tiptap').editor.commands.setTextSelection(6)
$('button[aria-label="Insert PlantUML diagram"]').click()
assert.match(edits.at(-1),/plantuml\n@startuml/)
assert.equal(all('figure').length,1)
const save = $('button[aria-label="Save SVG"]')
assert.ok(save.disabled)
for(let i=0;i<100 && !$('figure img');i++)await tick(100)
assert.ok($('figure img'))
assert.equal($('output').textContent,'Diagrams 1/1')
const canvas = $('.canvas')
const fit = $('button[aria-label="Fit diagram"]')
const wheel = (deltaY,ctrlKey=true) => canvas.dispatchEvent(
  new window.WheelEvent('wheel',{deltaY,ctrlKey,cancelable:true,bubbles:true}))
assert.equal(wheel(-40,false),true)
assert.equal(fit.textContent,'Fit')
assert.equal(wheel(-100*Math.log(1.5)),false)
assert.equal(fit.textContent,'150%')
save.click()
await tick(0)
assert.equal(savedFiles.length,1)
assert.equal(savedFiles[0].suggestedName,'diagram.svg')
assert.equal(savedFiles[0].mimeType,'image/svg+xml')
assert.equal(savedFiles[0].data,new TextDecoder().decode(Buffer.from($('figure img').src.split(',')[1],'base64')))
assert.equal(save.disabled,false)
wheel(-500)
assert.equal(fit.textContent,'500%')
wheel(500)
assert.equal(fit.textContent,'25%')
fit.click()
function touch(type, ...positions) {
  const event = new Event(type,{cancelable:true})
  const touches = positions.map(clientX => ({clientX,clientY:20,target:canvas}))
  Object.defineProperty(event,'touches',{value:touches})
  return canvas.dispatchEvent(event)
}
assert.equal(touch('touchstart',30),true)
touch('touchstart',30,70)
assert.equal(touch('touchmove',10,90),false)
assert.equal(fit.textContent,'200%')
touch('touchmove',20,80)
assert.equal(fit.textContent,'150%')
touch('touchend',20)
fit.click()
assert.equal(fit.textContent,'Fit')
replace(source + '\nLast paragraph\n')
const historyEditor = $('.tiptap').editor
historyEditor.commands.setTextSelection(1)
const historyScrolls = []
historyEditor.on('transaction', ({transaction}) => {
  if (transaction.docChanged) historyScrolls.push(transaction.scrolledIntoView)
})
$('button[aria-label="Delete diagram"]').click()
assert.equal($('figure'),null)
assert.equal($('.tiptap').editor.state.selection.$from.parent.textContent,'Last paragraph')
assert.equal(edits.at(-1),source.replace('\n~~~plantuml\nA -> B: Hello\n~~~\n','') + '\nLast paragraph\n')
$('button[aria-label=Undo]').click()
assert.ok($('figure'))
assert.equal(edits.at(-1),source + '\nLast paragraph\n')
$('button[aria-label=Redo]').click()
assert.equal($('figure'),null)
function historyKey(shiftKey) {
  const mac = /Mac/.test(navigator.platform)
  const event = new window.KeyboardEvent('keydown',{
    key:shiftKey ? 'Z' : 'z',keyCode:90,code:'KeyZ',ctrlKey:!mac,metaKey:mac,shiftKey,bubbles:true,cancelable:true,
  })
  assert.ok(historyEditor.view.someProp('handleKeyDown', handle => handle(historyEditor.view,event)))
}
historyKey(false)
assert.ok($('figure'))
historyKey(true)
assert.equal($('figure'),null)
historyEditor.view.dispatchEvent(new window.InputEvent('beforeinput',{
  inputType:'historyUndo',bubbles:true,cancelable:true,
}))
assert.ok($('figure'))
assert.deepEqual(historyScrolls,Array(6).fill(false))
const linked = '# Index\n\n[Jump][target]\n\n## Destination\n\n[target]: #destination\n'
replace(linked)
assert.equal(wheel(-60),true)
const linkedEditor = $('.tiptap').editor
linkedEditor.commands.insertContentAt(linkedEditor.state.doc.content.size,
  {type:'paragraph',content:[{type:'text',text:'More'}]})
assert.match(edits.at(-1), /^\[target\]: #destination$/m)
replace(edits.at(-1))
assert.ok($('a[href="#destination"]'))
replace('Text')
const click = name => $('button[aria-label="'+name+'"]').click()
click('Heading 2')
assert.equal(edits.at(-1), '## Text')
click('Paragraph')
assert.equal(edits.at(-1), 'Text')
click('More')
assert.equal($('.more').hidden,false)
click('Heading 4')
assert.equal($('.more').hidden,true)
assert.equal(edits.at(-1), '#### Text')
replace('')
click('More')
click('Collapsible section')
assert.match(edits.at(-1),/<details>\n<summary>Summary<\/summary>\n\nDetails\n\n<\/details>/)
replace(edits.at(-1))
assert.equal($('.fold summary').textContent,'Summary')
assert.equal($('.fold p').textContent,'Details')
session.readOnly=true
replace(source)
assert.equal($('.tiptap').getAttribute('contenteditable'),'false')
assert.ok($('button[aria-label=Bold]').disabled)
assert.ok($('button[aria-label="Delete diagram"]').disabled)
const beforeInstall = edits.length
let attempts = 0
const setupImage = await render('A -> B: Hello')
assert.ok(setupImage.image)
orca.plugin.request = async method => {
  if (method === 'installPlantUML') return ++attempts === 1 ? {error:'Download failed'} : {ok:true}
  return attempts === 2 ? setupImage : {needsInstall:true}
}
replace(source + '\n~~~plantuml\nA -> B: Hello\n~~~\n')
for (let i=0; i<100 && all('.setup button').length<2; i++) await tick(20)
assert.equal(all('.setup button').length,2)
assert.equal(attempts,0)
$('.setup button').click()
await tick(10)
assert.match($('.setup').textContent,/Download failed/)
$('.setup button').click()
for (let i=0; i<100 && all('.canvas img').length<2; i++) await tick(20)
assert.equal(all('.canvas img').length,2)
assert.equal(edits.length,beforeInstall)
$('.tiptap').editor.destroy()
console.log('Visual editor smoke test passed')
