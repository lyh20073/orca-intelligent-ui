import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {lstatSync,readFileSync,realpathSync} from 'node:fs'
import {join} from 'node:path'
import {deflateRawSync,inflateRawSync} from 'node:zlib'

// Keep a declarative recipe in the original chat file. Never load its scripts or follow paths.
function scope(dir,file){
  return createHash('sha256').update(realpathSync(dir)+'/'+file).digest('hex')
}
export function recipe(dir,file,data){
  const raw=JSON.stringify({...data,scope:scope(dir,file)})
  assert(Buffer.byteLength(raw)<=384*1024,'Edit exceeds recipe size limit')
  return '<!--iui-1:'+deflateRawSync(raw).toString('base64')+'-->'
}
export function inspect(dir,file){
  assert(typeof file==='string'&&/^ui-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.html$/.test(file),'Expected a current chat figure ID')
  const path=join(dir,file),stat=lstatSync(path)
  assert(stat.isFile()&&stat.nlink===1&&stat.size<512000,'Invalid figure')
  const part=readFileSync(path,'utf8').match(/<!--iui-1:([a-zA-Z0-9+/=]+)-->/)
  assert(part,'Figure has no editable recipe')
  const data=JSON.parse(inflateRawSync(Buffer.from(part[1],'base64'),{maxOutputLength:384*1024}))
  assert(data.scope===scope(dir,file)&&typeof data.source==='string','Wrong figure or chat')
  return {source:data.source,params:data.params,state:data.state}
}
export function patch(dir,spec){
  const base=inspect(dir,spec.edit)
  let source=base.source
  const changes=spec.changes??[]
  assert(Array.isArray(changes)&&changes.length<=24,'Expected up to 24 exact replacements')
  for(const c of changes){
    assert(typeof c?.find==='string'&&c.find&&typeof c.replace==='string'&&Object.keys(c).length===2,'Use find and replace strings')
    const i=source.indexOf(c.find)
    assert(i>=0&&i===source.lastIndexOf(c.find),'Match one unique JSX fragment')
    source=source.slice(0,i)+c.replace+source.slice(i+c.find.length)
    assert(Buffer.byteLength(source)<=128*1024,'JSX exceeds 128 KiB')
  }
  for(const x of [spec.state,spec.params])assert(x===undefined||x&&typeof x==='object'&&!Array.isArray(x),'Expected an object')
  const params={...base.params,...spec.params}
  const state=changes.length?(spec.state??{}):{...base.state,...spec.state}
  return {source,params,state}
}

// Only explicit controls and selection indices are portable. Exclude tracker searches and text.
export function applyState(page,values){
  const remaining=new Set(Object.keys(values))
  function visit(page,prefix){
    let child=0
    const keys=page.copyKeys=[]
    function allow(key,valid){
      keys.push(key)
      const name=prefix+key
      if(!remaining.delete(name))return
      const value=values[name]
      assert(valid(value),'Invalid state for '+name)
      page.initial[key]=value
    }
    for(const [key,{min,max,step}] of Object.entries(page.controls))
      allow(key,v=>Number.isFinite(v)&&v>=min&&v<=max&&Math.abs((v-min)/step-Math.round((v-min)/step))<1e-7)
    const bool=v=>typeof v==='boolean'
    function walk({tag,p,children,page:nested}){
      if(tag==='Use')return visit(nested,prefix+(child++)+':')
      if(tag==='Checklist'){
        allow(p.key,v=>typeof v==='string'&&v.length===p.items.length&&!/[^01]/.test(v))
        allow(p.key+'pending',bool)
      }else if(tag==='Comparison')allow(p.key,bool)
      else if(['Heatmap','Timeline','Tabs'].includes(tag)){
        const count=tag==='Heatmap'?p.rows.length*p.columns.length:(p.options??p.items).length
        allow(p.key,v=>Number.isInteger(v)&&v>=0&&v<count)
      }
      for(const item of children??[])if(item?.tag)walk(item)
    }
    walk(page.ui)
  }
  visit(page,'')
  assert(!remaining.size,'Unknown or private state key')
}
