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
const source='# Example\n\n[Jump](#section)\n\n## Section\n\nSome text\n\n- [ ] Check\n\n~~~plantuml\nA -> B: Hello\n~~~\n'
const session={value:source,readOnly:false,onReplace:f=>replace=f,change:s=>edits.push(s)}
globalThis.orca={document:{session:async()=>session},host:{has:()=>true,call:async()=>({cssFontFamily:'Test',fontSize:16,fontWeight:'400',lineHeight:24})},on(){},plugin:{request:(_,src,{signal})=>render(src,signal)}}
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
for(let i=0;i<100 && !$('figure img');i++)await tick(100)
assert.ok($('figure img'))
assert.equal($('output').textContent,'Diagrams 1/1')
const linked = '# Index\n\n[Jump][target]\n\n## Destination\n\n[target]: #destination\n'
replace(linked)
const linkedEditor = $('.tiptap').editor
linkedEditor.commands.insertContentAt(linkedEditor.state.doc.content.size,
  {type:'paragraph',content:[{type:'text',text:'More'}]})
assert.match(edits.at(-1), /^\[target\]: #destination$/m)
replace(edits.at(-1))
assert.ok($('a[href="#destination"]'))
session.readOnly=true
replace(source)
assert.equal($('.tiptap').getAttribute('contenteditable'),'false')
assert.ok($('button[aria-label=Bold]').disabled)
$('.tiptap').editor.destroy()
console.log('Visual editor smoke test passed')
