export const styles = `
body {
  margin:0; color:var(--orca-foreground); background:var(--orca-editor-surface,var(--surface));
  font:14px/1.7 var(--orca-font-sans, system-ui); overflow-wrap:anywhere;
  --surface:var(--orca-background); --link:#0969da;
  --line:var(--orca-border, #8885); --quiet:var(--orca-muted-foreground, #888);
  --shade:color-mix(in srgb, var(--orca-foreground) 8%, transparent);
}
.dark body {
  --surface:color-mix(in srgb,var(--orca-background) 91%,var(--orca-foreground));
  --link:#58a6ff;
}
.ProseMirror {
  outline:none; min-height:calc(100vh - 42px); box-sizing:border-box;
  font-family:var(--orca-font-sans,system-ui);
  font-size:inherit; font-weight:400; line-height:1.7; white-space:pre-wrap; position:relative;
}
main {
  --rail:max(clamp(252px,28%,308px), clamp(220px,24%,250px) + 58px);
  max-width:60em; margin-left:max(27px, min(50% - 30em, 100% - 60em - var(--rail)));
  margin-right:27px; padding:24px 0 96px; font-size:var(--reading-size,14px);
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
ul[data-type=taskList] > li > label {
  display:flex; flex:none; align-items:center; height:1lh; user-select:none; cursor:pointer;
}
ul[data-type=taskList] > li > label input { margin:0; accent-color:var(--orca-primary); cursor:pointer }
ul[data-type=taskList] > li > div { flex:1; min-width:0 }
ul[data-type=taskList] > li > div > :first-child { margin-top:0 }
ul[data-type=taskList] > li > div > :last-child { margin-bottom:0 }
ul[data-type=taskList] ul[data-type=taskList] { margin:.15em 0 }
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
a { color:var(--orca-text-link,var(--link)); text-underline-offset:.25em; text-decoration:underline; text-decoration-color:color-mix(in srgb,currentColor 40%,transparent) }

figure { margin:1.4em 0; border:1px solid var(--line); border-radius:10px; overflow:hidden }
.diagram header,.diagram details { padding:9px 14px; font-size:13px }
header { display:flex; align-items:center; gap:6px; background:#8881; flex-wrap:wrap }
header span { margin-right:auto; opacity:.7 }
button { font:inherit; color:inherit; background:none; border:1px solid var(--line);
  min-width:30px; border-radius:5px; cursor:pointer }
button:hover { background:#8883 }
button:disabled { opacity:.45 }
.diagram :is(.save-diagram,.delete-diagram):not([hidden]) {
  display:inline-grid; place-items:center; min-height:24px; padding:2px 6px;
}
.diagram :is(.save-diagram,.delete-diagram) svg { width:16px; height:16px }
.diagram .save-error { padding:8px 14px; color:var(--orca-destructive,#d54d4d) }
.diagram .delete-diagram:not(:disabled):is(:hover,:focus-visible) {
  color:var(--orca-destructive,#d54d4d); border-color:currentColor;
  background:color-mix(in srgb,currentColor 10%,transparent);
}
summary { cursor:pointer; width:fit-content }
.setup { font-size:14px; background:#8881 }
.setup button { display:block; margin:12px auto 0; padding:6px 14px; font-weight:600; color:var(--orca-text-link,var(--link)) }
.canvas,.error,.setup { padding:18px; text-align:center; overflow:auto }
.canvas:has(img) { background:white; touch-action:pan-x pan-y }
img { display:block; margin:auto; max-width:100% }
.error { background:#ed87351c }


.strip,form {
  position:sticky; top:0; z-index:4; display:flex; align-items:center; gap:2px;
  min-height:35px; box-sizing:border-box; padding:3px 9px; overflow-x:auto; scrollbar-width:thin;
  background:var(--orca-background); border-bottom:1px solid var(--line);
}
nav { display:flex; align-items:center; gap:6px; min-width:0; flex:1; overflow-x:auto; scrollbar-width:thin }
.render-status { flex:none; margin-left:8px; color:var(--quiet); font-size:12px }
nav button,form button {
  flex:none; height:28px; min-width:28px; padding:0 7px; color:var(--quiet);
  background:transparent; border:1px solid transparent; border-radius:8px;
  font:600 12px var(--orca-font-sans,system-ui); cursor:pointer;
}
nav > i { flex:none; width:1px; height:18px; background:var(--line); margin:0 -2px }
nav > i:last-of-type { margin-left:auto }
nav button:is([aria-pressed=true],[aria-expanded=true],:hover),form button:hover {
  background:var(--orca-accent); border-color:var(--line); color:var(--orca-foreground)
}
form input { background:var(--orca-background); color:var(--orca-foreground) }
form { top:35px; z-index:3 }
form input { padding:6px; border:1px solid var(--line); border-radius:6px; flex:1 }
:is(h1,h2,h3,h4,h5,h6) { scroll-margin-top:64px }
a[href^="#"] { cursor:pointer }
.ProseMirror p { white-space:normal }
.ProseMirror pre { background:var(--orca-muted); white-space:pre-wrap }
.ProseMirror [contenteditable=false]:not(.canvas) { user-select:none }
.ProseMirror .selectedCell { background:var(--orca-accent) }
.ProseMirror .ProseMirror-selectednode { outline:2px solid var(--orca-ring) }
.ProseMirror :is(td,th) p { margin:0 }
.image-label { color:var(--quiet); background:var(--shade); padding:.2em .5em }
.diagram { white-space:normal }
.diagram header { background:var(--orca-muted) }
.diagram pre { max-height:60vh; overflow:auto }

nav button { width:32px; padding:0; display:inline-flex; align-items:center; justify-content:center }
nav button svg,.more svg { width:16px; height:16px; flex:none }
nav button[aria-label="Insert PlantUML diagram"] { width:auto; padding:0 7px }
.more {
  position:fixed; z-index:6; width:min(208px,95vw); max-height:calc(100vh - 48px);
  overflow:auto; padding:6px; box-sizing:border-box; border:1px solid var(--line); border-radius:12px;
  color:var(--orca-popover-foreground,var(--orca-foreground)); background:var(--orca-popover,var(--orca-card));
  box-shadow:0 12px 28px #0004; font:13px/1.4 var(--orca-font-sans,system-ui);
}
.more button { width:100%; display:flex; align-items:center; gap:9px; height:27px; padding:0 10px; border:none }
.more button:is(:hover,:focus-visible,[aria-pressed=true]) { background:var(--orca-accent) }
.more svg,.more small { color:var(--quiet) }
.more small { display:block; font-size:11px; font-weight:600; padding:5px 10px }
.more hr { margin:6px -6px }
.fold { margin:.75em 0; padding-left:1.25em }
.fold > summary { margin-left:-1.25em; font-weight:600 }
@media(max-width:720px) { .render-status { display:none } }
`
