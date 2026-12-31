import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {lstatSync,readdirSync,readFileSync,realpathSync} from 'node:fs'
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

// Metadata describes evidence, never executable instructions or file access grants.
export function tracking(value={}){
  assert(value&&typeof value==='object'&&!Array.isArray(value)&&Buffer.byteLength(JSON.stringify(value))<=8192,'Invalid tracking metadata')
  for(const key of Object.keys(value))assert(['name','topics','sources'].includes(key),'Unknown tracking field')
  const text=x=>typeof x==='string'&&x.trim()&&x.length<=512&&!/[\x00-\x1f]/.test(x)
  if(value.name!==undefined)assert(text(value.name),'Invalid figure name')
  if(value.topics!==undefined)assert(Array.isArray(value.topics)&&value.topics.length<=64&&value.topics.every(text),'Invalid topics')
  if(value.sources!==undefined){
    assert(Array.isArray(value.sources)&&value.sources.length<=24,'Expected up to 24 sources')
    for(const row of value.sources)assert(row&&text(row.ref)&&Object.values(row).every(text),'Use a source ref and short text fields')
  }
  return value
}

const validFile=file=>typeof file==='string'&&/^ui-[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.html$/.test(file)
// Cross-chat discovery must not unpack unrelated recipes or their source metadata.
export function candidates(dir,query=''){
  assert(typeof query==='string'&&query.length<=512,'Invalid file filter')
  const rows=[]
  let skipped=0
  for(const file of readdirSync(dir).filter(validFile)){
    if(!file.includes(query))continue
    const stat=lstatSync(join(dir,file),{throwIfNoEntry:false})
    if(!stat?.isFile()||stat.nlink!==1||stat.size>=512000){skipped++;continue}
    rows.push({file,at:stat.mtimeMs})
  }
  rows.sort((a,b)=>b.at-a.at)
  return {matches:rows.length,skipped,figures:rows.slice(0,32)}
}

export function history(dir,query=''){
  assert(typeof query==='string'&&query.length<=512,'Invalid history filter')
  const rows=[],parents=new Set()
  let skipped=0
  for(const file of readdirSync(dir).filter(validFile)){
    try{
      const data=inspect(dir,file)
      const {parent,title,revision,root,track}=data
      if(parent)parents.add(parent)
      rows.push({file,title,root,revision,parent,track,at:lstatSync(join(dir,file)).mtimeMs})
    }catch{skipped++}
  }
  // Keep every branch tip. A late edit to an old figure never hides a newer sibling.
  const key=query.toLowerCase()
  const tips=rows.filter(r=>!parents.has(r.file)&&(!key||[r.file,r.title,r.root,JSON.stringify(r.track)].some(x=>x.toLowerCase().includes(key))))
    .sort((a,b)=>b.at-a.at)
  return {matches:tips.length,skipped,figures:tips.slice(0,32)}
}

// Only explicit CLI requests can import from a named local Orca chat. Verify the
// host's scratch naming convention against the active session before using it.
export function referencedChat(dir,id){
  const env=process.env
  const uuid=s=>typeof s==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(s)
  assert(uuid(id)&&uuid(env.ORCA_AGENT_SESSION_ID)&&env.ORCA_USER_DATA_PATH&&!env.ORCA_PAIRING_CODE&&
    (!env.ORCA_ENVIRONMENT||env.ORCA_ENVIRONMENT==='local'),'Expected explicit local Orca session ID')
  const root=join(env.ORCA_USER_DATA_PATH,'chat-scratch')
  const folder=s=>join(root,createHash('sha256').update(s.toLowerCase()).digest('hex').slice(0,32))
  const target=folder(id)
  assert(lstatSync(root).isDirectory()&&lstatSync(dir).isDirectory()&&
    realpathSync(dir)===realpathSync(folder(env.ORCA_AGENT_SESSION_ID))&&lstatSync(target).isDirectory(),'Cannot verify Orca scratch mapping')
  return target
}

export function inspect(dir,file){
  assert(validFile(file),'Expected a current chat figure ID')
  const path=join(dir,file),stat=lstatSync(path)
  assert(stat.isFile()&&stat.nlink===1&&stat.size<512000,'Invalid figure')
  const html=readFileSync(path,'utf8')
  const part=html.match(/<!--iui-1:([a-zA-Z0-9+/=]+)-->/)
  assert(part,'Figure has no editable recipe')
  const data=JSON.parse(inflateRawSync(Buffer.from(part[1],'base64'),{maxOutputLength:384*1024}))
  assert(data.scope===scope(dir,file)&&typeof data.source==='string','Wrong figure or chat')
  const {source,params,state,parent}=data
  const title=data.title??JSON.parse(html.match(/"ui":\{"tag":"UI","p":\{[^}]*?"title":("(?:[^"\\]|\\.)*")/)?.[1]??'"Figure"')
  assert(typeof title==='string'&&(!parent||validFile(parent))&&(!data.root||validFile(data.root)),'Invalid figure metadata')
  assert(Number.isSafeInteger(data.revision??1)&&(data.revision??1)>0,'Invalid revision')
  return {source,params,state,parent,title,track:tracking(data.track),root:data.root??file,revision:data.revision??1,lang:data.lang??null}

}
export function patch(base,spec){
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
  return {source,params,state,track:tracking(spec.track??base.track),root:base.root,revision:base.revision+1,parent:spec.edit}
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
      const raw=values[name],ids=page.controls[key]?.ids
      const value=ids&&typeof raw==='string'?ids.indexOf(raw):raw
      assert(valid(value),'Invalid state for '+name)
      page.initial[key]=value
    }
    for(const [key,{min,max,step}] of Object.entries(page.controls))
      allow(key,v=>Number.isFinite(v)&&v>=min&&v<=max&&Math.abs((v-min)/step-Math.round((v-min)/step))<1e-7)
    const bool=v=>typeof v==='boolean'
    function walk({tag,p,children,page:nested}){
      if(tag==='Use')return visit(nested,prefix+(child++)+':')
      if(tag==='Graph'&&p.edgeKey){
        allow(p.edgeKey,v=>v===''||p.edges.some(([a,b])=>v===p.ids[a]+'>'+p.ids[b]&&page.initial[p.bind]===p.indices[a]))
      }
      if(tag==='Guide')allow(p.key,v=>Number.isInteger(v)&&v>=0&&v<children.length)
      if(tag==='Graph'&&p.layout==='pipeline'){
        allow(p.key,v=>Number.isInteger(v)&&v>=0&&v<p.nodes.length)
        allow(p.key+'route',v=>Number.isInteger(v)&&v>=0&&v<(p.rows?.length??1))
      }
      if(tag==='Checklist'){
        allow(p.key,v=>typeof v==='string'&&v.length===p.items.length&&!/[^01]/.test(v))
        allow(p.key+'pending',bool)
      }else if(tag==='Comparison')allow(p.key,bool)
      else if(['Heatmap','Timeline','Tabs'].includes(tag)){
        const count=tag==='Heatmap'?p.rows.length*p.columns.length:(p.options??p.items).length
        allow(p.key,v=>Number.isInteger(v)&&v>=(tag==='Tabs'?0:-1)&&v<count)
      }
      for(const item of children??[])if(item?.tag)walk(item)
    }
    walk(page.ui)
  }
  visit(page,'')
  assert(!remaining.size,'Unknown or private state key')
}
