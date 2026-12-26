import {copyFileSync,readFileSync,renameSync,writeFileSync} from 'node:fs'
import {buildDsh} from '../dsh/package.mjs'
import {templates,demos} from '../dsh/catalog.mjs'
import {aliases} from '../intelligent-ui/engine/library.mjs'
import desktop from '../dsh/package.json' with {type:'json'}
import {buildCanvas} from './canvas.mjs'

const dest=new URL('../dist/dsh-go-intelligent-ui/',import.meta.url)
const file=name=>new URL(name,dest)
const {private:unused,...manifest}=desktop
manifest.version='4.15.2-go.1'
manifest.description='Intelligent UI · DSH Go 原生图解、离线画布与 Harness 网页版'
manifest.dshGo={
  v:1,title:'Intelligent UI',icon:'chart',capabilities:['canvas'],
  contributes:{
    'message.fences':[{id:'figure',languages:['intelligent-ui'],label:'Intelligent UI',icon:'chart',backends:['*']}],
    canvases:[{id:'preview',title:{zh:'交互图解',en:'Figures'},icon:'chart',root:'canvas',backends:['*'],
      entry:'index.html',placement:['session.tab','plugin'],presentation:'page'}]
  }
}
buildDsh(dest,manifest,{mobile:true})
renameSync(file('host.mjs'),file('web-host.mjs'))
for(const name of ['host.mjs','native.mjs','../dsh/parse.mjs','README.md'])
  copyFileSync(new URL(name,import.meta.url),file(name.split('/').at(-1)))
writeFileSync(file('catalog.json'),JSON.stringify({templates,demos,aliases}))
const guide=readFileSync(new URL('mobile.md',import.meta.url),'utf8')
const skill=readFileSync(file('SKILL.md'),'utf8')
writeFileSync(file('SKILL.md'),skill.replace(/^---\n[\s\S]*?\n---\n/,header=>header+guide+'\n'))
await buildCanvas(dest)
