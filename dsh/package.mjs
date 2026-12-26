import {files} from '../deploy.mjs'
import {dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {client} from './client.mjs'
import {registerUpdates} from './updates.mjs'
import {compilerBundle,catalog} from './catalog.mjs'

const read=f=>readFileSync(new URL(f,import.meta.url),'utf8').replaceAll('\r\n','\n')
const docs=read('../intelligent-ui/references/jsx.md')
const css=read('../intelligent-ui/engine/theme.css').replace('body{',':host{').replace('main,','section,').replace('@media(', '@container (')+`
  :host{display:block;width:100%;container-type:inline-size;--background:transparent;--foreground:var(--dsw-alias-label-primary,inherit);
    --muted-foreground:var(--dsw-alias-label-secondary,currentColor);
    --muted:color-mix(in srgb,currentColor 7%,transparent);--border:color-mix(in srgb,currentColor 24%,transparent)}
  button[aria-pressed=true]{background:#15645f;color:white;border-color:#15645f}
  section{width:min(100%,65% + 220px,960px);margin-inline:auto;padding:clamp(8px,1.5cqi,16px);
    gap:clamp(10px,1.2cqi,14px);font-size:clamp(14px,1.4cqi,16px)}
  section>h2{font-size:1.2em}
  section:has(>.iui-export[hidden])>h2{padding-inline-end:0}
  section:has(.flow,.network){max-width:840px}
  .flow,.network,figcaption{font-size:.9375em}
  figure:has(>svg,>.plane){width:min(100%,640px);margin-inline:auto}
`

export function buildDsh(dest,manifest,{mobile=false}={}) {
  const write=(file,data)=>writeFileSync(new URL(file,dest),data)
  const bundle=`window.__ModuleLoader__.load({id:"dsh-intelligent-ui",factory:require=>{
${compilerBundle}
return (${client})(require('react'),compile,templates,demos,aliases,${JSON.stringify(css)},mount,evaluate,drawPlot,drawRelation,${mobile?'()=>{}':registerUpdates},${JSON.stringify(manifest.version)})
}});`
  mkdirSync(dest,{recursive:true})
  for(const f of files.filter(f=>/^(basic|engine|vendor|references\/(?:use-cases|workspace-checkup))\//.test(f))) {
    mkdirSync(dirname(fileURLToPath(new URL(f,dest))),{recursive:true})
    write(f,read('../intelligent-ui/'+f))
  }
  write('package.json',JSON.stringify(manifest,null,2)+'\n')
  for(const f of ['host.mjs','cordis.patch.yml','library.mjs']) write(f,read(f).replace('../intelligent-ui/scripts/orca-preferences.mjs','./scripts/orca-preferences.mjs'))
  for(const f of ['LICENSE-acorn','LICENSE-jsx']) write(f,read('../intelligent-ui/vendor/'+f))
  mkdirSync(new URL('scripts/',dest),{recursive:true})
  write('scripts/orca-preferences.mjs',read('../intelligent-ui/scripts/orca-preferences.mjs'))
  write('LICENSE',read('../LICENSE'))
  const reference=docs.slice(docs.indexOf('- Diagram 中'),docs.indexOf('- 在用户允许'))+docs.slice(docs.indexOf('## 组合基础组件'))
  write('SKILL.md',read('SKILL.md').replace('## 基础组件',()=>['## 基础组件','',...catalog].join('\n'))+'\n'+read('../intelligent-ui/references/jsx.en.md')+'\n'+reference.replace('跟随 Orca 主题','在同一图中保持一致').replace('，最终页面小于 512000 字节',''))
  write('client.js',bundle)
}
