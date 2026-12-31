import {existsSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {files} from '../deploy.mjs'
import {profiles} from './profiles.mjs'
import {keywords,describe} from '../intelligent-ui/engine/library.mjs'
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
    const profile=profiles[id]
    assert(profile && Object.values(profile).every(Boolean) && profiles[profile.pairs],id+' needs a complete profile and companion')
    const discovery=describe(id,ui,source,defaults,profile,undefined,true)
    return {id,title:ui.p.title,category,keywords:keywords[id]??'',params:defaults,requires,discovery}
  })
}
export function buildCatalog(){
  const rows=catalog()
  // Parallel host builds share this file. Avoid taking a write lock on an up-to-date catalog.
  const path=new URL('engine/catalog.json',root),data=JSON.stringify(rows,null,2)+'\n'
  if(!existsSync(path)||readFileSync(path,'utf8')!==data)writeFileSync(path,data)
  return rows
}
