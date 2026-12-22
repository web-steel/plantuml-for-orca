export const styles = `
body { margin:0; color:var(--orca-foreground); background:var(--orca-background);
  font:15px/1.65 system-ui; overflow-wrap:anywhere }
main { max-width:960px; margin:auto; padding:24px clamp(14px,4vw,48px) 80px }
h1,h2,h3 { line-height:1.25; margin:1.3em 0 .6em }
main > section:first-child > :first-child { margin-top:0 }
blockquote { border-left:3px solid #8886; margin-left:0; padding-left:1em }
table { display:block; overflow:auto; border-collapse:collapse }
th,td { border:1px solid #8886; padding:.4em .8em }
pre,code { background:#8882; border-radius:5px; font:13px/1.6 ui-monospace,monospace }
pre { overflow:auto; padding:14px }
code { padding:.15em .3em }
pre code { background:none; padding:0 }
figure { margin:1.4em 0; border:1px solid #8885; border-radius:10px; overflow:hidden }
header,details { padding:9px 14px; font-size:13px }
header { display:flex; align-items:center; gap:6px; background:#8881; flex-wrap:wrap }
header span { margin-right:auto; opacity:.7 }
button { font:inherit; color:inherit; background:none; border:1px solid #8885;
  min-width:30px; border-radius:5px; cursor:pointer }
button:hover { background:#8883 }
button:disabled { opacity:.45 }
summary { cursor:pointer; width:fit-content }
.canvas,.error { padding:18px; text-align:center; overflow:auto }
.canvas:has(img) { background:white }
img { display:block; margin:auto; max-width:100% }
.error { background:#ed87351c }
.link { text-decoration:underline dotted }
`
