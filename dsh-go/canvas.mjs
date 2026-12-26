import {mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import {compilerBundle} from '../dsh/catalog.mjs'

const html=`<!doctype html>
<html lang="zh"><head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Intelligent UI</title>
<link rel="stylesheet" href="theme.css">
<script defer src="preview.js"></script>
</head><body>
<details open>
  <summary>粘贴或编辑 intelligent-ui 代码块</summary>
  <textarea aria-label="Intelligent UI" rows="6" spellcheck="false" autocapitalize="off"></textarea>
  <button type="button">显示图解</button>
</details>
<p role="status"></p>
<main></main>
</body></html>`

const css=`
:root[data-dsh-theme=dark]{color-scheme:dark}
body{--background:var(--dsh-bg);--foreground:var(--dsh-ink);--muted-foreground:var(--dsh-ink-secondary);
  --muted:var(--dsh-surface-card);--border:var(--dsh-border);--chart-1:var(--dsh-primary);
  max-width:960px;margin:auto;padding:12px}
body>details,body>p:not(:empty){margin-bottom:14px}
body>details summary{line-height:44px;cursor:pointer}
body>details textarea{display:block;width:100%;font:16px monospace;background:var(--surface);
  color:inherit;border:1px solid var(--rule);padding:8px;margin-bottom:8px}
body>details button{min-height:44px}`

function preview(){
  const editor=document.querySelector('details')
  const field=editor.querySelector('textarea')
  const button=editor.querySelector('button')
  const status=document.querySelector('body>p')
  const main=document.querySelector('main')
  const bridge=window.dshCanvas
  let dispose,token,early,en
  function language(locale){
    document.documentElement.lang=locale
    en=!locale.startsWith('zh')
    editor.querySelector('summary').textContent=en?'Paste or edit an intelligent-ui block':'粘贴或编辑 intelligent-ui 代码块'
    button.textContent=en?'Show figure':'显示图解'
  }
  function show(source){
    token=undefined
    field.value=source
    dispose?.()
    dispose=undefined
    main.replaceChildren()
    try{
      const code=source.trim().match(/^```intelligent-ui[ \t]*\r?\n([\s\S]*?)\r?\n```$/i)?.[1]??source
      const figure=parseFigure(code,compile,templates,demos,aliases)
      // The host sandbox disallows downloads. Embedded mode omits the export toolbar and title.
      const title=document.createElement('h2')
      title.textContent=figure.ui.p.title
      main.append(title)
      dispose=mount(figure,evaluate,drawPlot,drawRelation,main,true,undefined,en)
      status.textContent=''
      editor.open=false
    }catch(error){
      main.replaceChildren()
      editor.open=true
      status.textContent=(en?'Unable to display figure · ':'图解未能显示 · ')+String(error.message).slice(0,512)
    }
  }
  function accept(data){
    if(token && data?.token===token && typeof data.source==='string') show(data.source)
  }
  language(navigator.language)
  button.onclick=()=>show(field.value)
  field.oninput=()=>{token=undefined}
  if(!bridge)return
  let initialized=false
  bridge.onPatch(({data})=>{
    if(initialized)accept(data)
    else early=data
  })
  bridge.onInit(({params={},data,locale})=>{
    initialized=true
    if(locale)language(locale)
    if(typeof params.source==='string')show(params.source)
    else if(typeof params.token==='string'){
      token=params.token
      status.textContent=en?'Waiting for the figure. If offline, paste the block above.':'正在加载图解。若连接中断，可在上方粘贴图块。'
      accept(data)
      accept(early)
    }
    early=undefined
  })
  bridge.ready()
}

export function buildCanvas(dest){
  const dir=new URL('canvas/',dest)
  mkdirSync(dir,{recursive:true})
  const theme=readFileSync(new URL('../intelligent-ui/engine/theme.css',import.meta.url),'utf8')
  writeFileSync(new URL('index.html',dir),html)
  writeFileSync(new URL('theme.css',dir),theme+css)
  writeFileSync(new URL('preview.js',dir),`(()=>{'use strict';\n${compilerBundle}\n;(${preview})()})()`)
}
