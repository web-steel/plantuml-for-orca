export const styles = `
body {
  margin:0; color:var(--orca-foreground); background:var(--orca-background);
  font:14px/1.7 var(--orca-font-sans, system-ui); overflow-wrap:anywhere;
  --line:var(--orca-border, #8885); --quiet:var(--orca-muted-foreground, #888);
  --shade:color-mix(in srgb, var(--orca-foreground) 8%, transparent);
}
.ProseMirror {
  outline:none; min-height:calc(100vh - 42px); box-sizing:border-box;
  font-family:var(--editor-font,var(--orca-font-sans,system-ui));
  font-size:var(--editor-size,14px); font-weight:var(--editor-weight,400);
  line-height:var(--editor-leading,1.7); white-space:pre-wrap; position:relative;
  font-variant-ligatures:none;
}
main {
  --rail:clamp(278px, 30%, 308px);
  max-width:60em; margin-left:max(32px, min(50% - 30em, 100% - 60em - var(--rail)));
  margin-right:32px; padding:24px 0 96px; font-size:var(--editor-size,14px);
}
:is(h1,h2,h3,h4,h5,h6) { line-height:1.3; font-weight:600; margin:1.5em 0 .5em }
.ProseMirror > :first-child { margin-top:0 }
h1 { font-size:1.85em; font-weight:700; letter-spacing:-.02em }
h2 { font-size:1.4em }
h3 { font-size:1.15em }
h4 { font-size:1em }
h5 { font-size:.92em; color:var(--quiet) }
p,ul,ol,blockquote { margin:.75em 0 }
blockquote {
  border-left:3px solid var(--line); color:var(--quiet); padding:.5em 1em;
  border-radius:0 6px 6px 0; background:color-mix(in srgb, var(--orca-foreground) 2%, transparent);
}
ul,ol { padding-left:1.5em }
ul { list-style:disc }
li { margin:.15em 0 }
li > p { margin:0 }
ul[data-type=taskList] { padding:0; list-style:none }
ul[data-type=taskList] > li { display:flex; gap:6px; align-items:flex-start }
li > label { display:flex; align-items:center; height:1.55em; user-select:none }
li > label input { accent-color:var(--orca-primary); cursor:pointer }
li > div { flex:1; min-width:0 }
li[data-checked=true] > div > p { text-decoration:line-through; color:var(--quiet) }
table { width:100%; border-collapse:collapse; margin:1em 0; font-size:.95em }
th,td { border:1px solid var(--line); text-align:left; vertical-align:top; padding:8px 14px }
th { background:color-mix(in srgb, var(--orca-foreground) 4%, transparent); font-weight:600 }
tr:nth-child(odd) td { background:color-mix(in srgb, var(--orca-foreground) 1.5%, transparent) }
code,pre { font-family:var(--editor-font,var(--orca-font-mono, monospace)) }
code { padding:.2em .4em; border-radius:5px; background:var(--shade); font-size:.88em }
p code { white-space:break-spaces }
pre { overflow:auto; padding:14px 18px; line-height:1.55; border-radius:8px }
pre code { background:none; padding:0 }
hr { border:none; border-top:1px solid var(--line); margin:1.5em 0 }
a { color:var(--orca-primary); text-decoration:underline; text-decoration-color:color-mix(in srgb,currentColor 40%,transparent) }

figure { margin:1.4em 0; border:1px solid var(--line); border-radius:10px; overflow:hidden }
header,details { padding:9px 14px; font-size:13px }
header { display:flex; align-items:center; gap:6px; background:#8881; flex-wrap:wrap }
header span { margin-right:auto; opacity:.7 }
button { font:inherit; color:inherit; background:none; border:1px solid var(--line);
  min-width:30px; border-radius:5px; cursor:pointer }
button:hover { background:#8883 }
button:disabled { opacity:.45 }
summary { cursor:pointer; width:fit-content }
.canvas,.error { padding:18px; text-align:center; overflow:auto }
.canvas:has(img) { background:white }
img { display:block; margin:auto; max-width:100% }
.error { background:#ed87351c }


.strip,form {
  position:sticky; top:0; z-index:4; display:flex; align-items:center; gap:2px;
  min-height:40px; padding:0 12px; overflow-x:auto; scrollbar-width:thin;
  background:var(--orca-background); border-bottom:1px solid var(--line);
}
nav { display:flex; align-items:center; gap:2px; min-width:0; flex:1; overflow-x:auto; scrollbar-width:thin }
.render-status { flex:none; margin-left:8px; color:var(--quiet); font-size:12px }
nav button,nav select,form button {
  flex:none; height:28px; min-width:28px; padding:0 7px; color:var(--quiet);
  background:transparent; border:1px solid transparent; border-radius:8px;
  font:600 12px var(--orca-font-sans,system-ui); cursor:pointer;
}
nav > i { flex:none; width:1px; height:18px; background:var(--line); margin:0 4px }
nav > span { white-space:nowrap }
nav button:is([aria-pressed=true],:hover),nav select:hover,form button:hover {
  background:var(--orca-accent); border-color:var(--line); color:var(--orca-foreground)
}
nav option, form input { background:var(--orca-background); color:var(--orca-foreground) }
form { top:41px; z-index:3 }
form input { padding:6px; border:1px solid var(--line); border-radius:6px; flex:1 }
:is(h1,h2,h3,h4,h5,h6) { scroll-margin-top:64px }
a[href^="#"] { cursor:pointer }
.ProseMirror p { white-space:pre-wrap }
.ProseMirror pre { background:var(--orca-muted); white-space:pre-wrap }
.ProseMirror [contenteditable=false]:not(.canvas) { user-select:none }
.ProseMirror .selectedCell { background:var(--orca-accent) }
.ProseMirror .ProseMirror-selectednode { outline:2px solid var(--orca-ring) }
.ProseMirror :is(td,th) p { margin:0 }
.image-label { color:var(--quiet); background:var(--shade); padding:.2em .5em }
.diagram { white-space:normal }
.diagram header { background:var(--orca-muted) }
.diagram pre { max-height:60vh; overflow:auto }
`
