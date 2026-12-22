// Orca refuses symlinks in a development folder, including npm's .bin.
// Build and test in a disposable directory containing only plugin sources.
import { cpSync, copyFileSync, mkdtempSync, rmSync, mkdirSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, join } from 'node:path'
import { execFileSync } from 'node:child_process'

const dir = mkdtempSync(join(tmpdir(), 'plantuml-editor-'))
const jar = process.env.PLANTUML_JAR || resolve('.orca/plantuml.jar')
function run(bin, args) {
  execFileSync(bin, args, {cwd:dir, stdio:'inherit', env:{...process.env, PLANTUML_JAR:jar}})
}
try {
  for (const file of ['package.json','package-lock.json','tsconfig.json','smoke.mjs','worker.mjs']) {
    copyFileSync(file,join(dir,file))
  }
  mkdirSync(join(dir,'editor'))
  for (const file of ['orca-plugin.json', 'editor/index.html']) {
    copyFileSync(file,join(dir,file))
  }
  for (const file of ['main','diagram','toolbar','blocks','document','navigation','styles']) {
    copyFileSync('editor/'+file+'.ts',join(dir,'editor',file+'.ts'))
  }
  if (!existsSync('.orca/types')) throw Error('Run orca plugin types . --json first.')
  cpSync('.orca/types',join(dir,'.orca/types'),{recursive:true})
  run('npm',['ci','--ignore-scripts','--no-fund','--no-audit'])
  run('tsc',['-p','.'])
  run('bun',['build','editor/main.ts','--target=browser','--minify','--outfile=editor/bundle.js'])
  run('node',['smoke.mjs'])
  copyFileSync(join(dir,'editor/bundle.js'),'editor/bundle.js')
} finally {
  rmSync(dir,{recursive:true,force:true})
}
