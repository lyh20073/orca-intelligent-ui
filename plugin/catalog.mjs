import {readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {files} from '../deploy.mjs'
import {keywords} from '../intelligent-ui/engine/library.mjs'
import {compile} from '../intelligent-ui/engine/compiler.mjs'

const root=new URL('../intelligent-ui/',import.meta.url)
function catalog(){
  return files.filter(f=>f.startsWith('basic/')).sort().map(file=>{
    const id=file.slice(6,-4)
    const source=readFileSync(new URL(file,root),'utf8')
    const {ui,defaults}=compile(source)
    assert(Object.keys(defaults).length,file+' needs reusable parameters')
    const requires=['singleTaskTracker','teamTaskTracker'].filter(key=>{
      try{compile(source,{},false,undefined,undefined,{[key]:false});return false}
      catch(e){if(e.code==='TRACKER_PREFERENCE')return true;throw e}
    })
    const category=requires.length?'tracking':id.startsWith('workspace-')?'workspace':'general'
    return {id,title:ui.p.title,category,keywords:keywords[id]??'',params:defaults,requires}
  })
}
export function buildCatalog(){
  const rows=catalog()
  writeFileSync(new URL('engine/catalog.json',root),JSON.stringify(rows,null,2)+'\n')
  return rows
}
