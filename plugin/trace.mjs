import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {join,resolve} from 'node:path'
import {homedir} from 'node:os'
import {fileURLToPath} from 'node:url'
import {panel,anchors,settings,cli} from '../intelligent-ui/scripts/orca-boards.mjs'

const uuid=x=>typeof x==='string'&&/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(x)
const digest=(...parts)=>createHash('sha256').update(JSON.stringify(parts)).digest('hex')
const slots=['question','progress','proof']

// Local Orca 1.4.319 adapter. Fail closed on schema changes. Never resume a provider or send input.
export async function linked(row,run=cli){
  if(row.id.startsWith('kanso:')&&(!row.source||row.source==='kanso')){
    assert(settings().kanso)
    const id=row.id.slice(6)
    const {result}=await run('plugin','dev','request','0xskars.todo-kanso','todos.get','--data',JSON.stringify({id}))
    assert(result?.id===id&&(!row.ref||result.ref===row.ref)&&Array.isArray(result.sessions))
    const links=result.sessions.filter(s=>s&&!s.remote&&!s.server&&(!s.hostId||s.hostId==='local')&&(!s.hostEnvironmentId||s.hostEnvironmentId==='local')&&
      ['codex','antigravity'].includes(s.agent)&&uuid(s.sessionId)&&typeof s.workspaceId==='string'&&s.workspaceId)
    if(links.some(s=>s.workspaceId.startsWith('identity:')||s.workspaceId.startsWith('wt2:'))){
      const {worktrees}=await run('worktree','list')
      for(const s of links){
        const matches=worktrees.filter(w=>w.identity?.key===s.workspaceId.replace(/^identity:/,'')&&(!w.hostId||w.hostId==='local'))
        if(matches.length===1)s.workspaceId=matches[0].id||s.workspaceId
      }
    }
    return links.map(({workspaceId,agent,sessionId})=>({workspaceId,agent,sessionId}))
  }
  assert(settings().orca&&row.source==='orca'&&!row.ambiguousRef&&Number.isSafeInteger(row.itemNumber))
  const {item}=await run('bot','item','show',String(row.itemNumber))
  assert(item.number===row.itemNumber&&row.id==='orca-item:'+(item.uid||item.id))
  return uuid(item.chat?.id)?[{orcaSessionId:item.chat.id}]:[]
}

export function resolveLinks(db,links){
  const sessions=new Map()
  for(const s of links){
    const fields="session_id AS id,json_extract(record_json,'$.provider') AS agent,json_extract(record_json,'$.location.workspaceId') AS workspace"
    const base="SELECT "+fields+" FROM agent_session_records WHERE json_extract(record_json,'$.location.executionHostId')='local' AND "
    const rows=s.orcaSessionId?db.prepare(base+'session_id=?').all(s.orcaSessionId):
      db.prepare(base+"json_extract(record_json,'$.provider')=? AND json_extract(record_json,?)=? LIMIT 2")
        .all(s.agent,'$.providerHandleChain[#-1].handle.'+(s.agent==='codex'?'threadId':'nativeId'),s.sessionId)
    if(rows.length!==1||!uuid(rows[0].id)||!rows[0].workspace||s.workspaceId&&s.workspaceId!==rows[0].workspace)continue
    const chat=rows[0]
    sessions.set(chat.id,{...chat,key:digest(chat.id),at:Number.isFinite(s.at)?s.at:null})
  }
  return [...sessions.values()]
}

// Explicit, bounded preview of visible root messages. Never load tools, hidden content or transcripts.
export function messages(db,id,page=0,pin){
  assert(Number.isSafeInteger(page)&&page>=0&&page<10000)
  const sql=`SELECT j.epoch,j.item_id AS item,j.revision,j.message_role AS role,j.ordinal,
    json_extract(j.payload_json,'$.observedAt') AS time,
    substr(json_extract(j.payload_json,'$.body.blocks[0].text'),1,160) AS sample
    FROM journal_items j JOIN journal_chat_state c ON j.session_id=c.session_id AND j.epoch=c.epoch
    WHERE j.session_id=? AND j.kind='message' AND j.root=1 AND j.hidden=0
    AND ((j.message_role='user' AND j.prompt=1) OR (j.message_role='assistant' AND j.assistant_prose=1))
    AND json_extract(j.payload_json,'$.body.blocks[0].type')='text'`
  const rows=pin?db.prepare(sql+' AND j.epoch=? AND j.item_id=? AND j.revision=?').all(id,pin.epoch,pin.item,pin.revision):
    db.prepare(sql+' ORDER BY j.ordinal DESC LIMIT 12 OFFSET ?').all(id,page*12)
  // Count visible top-level prompts in this epoch, not provider turns or tool calls.
  const count=db.prepare("SELECT count(*) AS n FROM journal_items WHERE session_id=? AND epoch=? AND ordinal<=? AND hidden=0 AND root=1 AND kind='message' AND message_role='user' AND prompt=1")
  return rows.map(m=>({...m,promptIndex:count.get(id,m.epoch,m.ordinal).n,key:digest(id,m.epoch,m.item,m.revision)}))
}

// Fetch only on demand. Never return lastAssistantMessage or start a session.
async function place(id,run){
  const r=await run('agent','show','orca_session_id:'+id)
  if(r.orcaSessionId!==id||!Array.isArray(r.places)||r.places.length!==1)return null
  const p=r.places[0]
  return p?.hostId==='local'&&p.orcaSessionId===id&&p.kind===r.kind&&p.worktreeId&&p.agent?p:null
}

export async function locate(chat,run,activate){
  const result={id:'orca_session_id:'+chat.id}
  const p=await place(chat.id,run).catch(()=>null)
  if(!p||p.worktreeId!==chat.workspace||p.agent!==chat.agent)return result
  result.label=[p.workspace,p.title].filter(v=>typeof v==='string').join(' · ').slice(0,180)
  const handle=p.terminalHandle??p.terminal
  if(p.kind==='terminal'&&typeof handle==='string'&&/^term_[a-z0-9_-]+$/i.test(handle)){
    result.target='terminal'
    if(activate==='terminal'){
      const reply=await run('terminal','switch','--terminal',handle)
      result.confirmed=reply.focused===true||reply.switched===true
    }
  }else if(p.kind==='chat'&&typeof p.worktreeId==='string'&&p.worktreeId.includes('::')&&!p.worktreeId.startsWith('folder:')){
    result.target='workspace'
    if(activate==='workspace'){
      const reply=await run('worktree','activate','--worktree','id:'+p.worktreeId)
      result.confirmed=reply.activated===true
    }
  }
  return result
}

export async function trace(q,run=cli){
  const {op,task,slot}=q
  assert(!process.env.ORCA_PAIRING_CODE&&(!process.env.ORCA_ENVIRONMENT||process.env.ORCA_ENVIRONMENT==='local'))
  const row=panel({action:'traceRow',key:q.key,team:q.team,cached:q.cached,archived:q.archived,rev:q.rev,task})
  assert(settings().orca)
  const {current,rev}=anchors(task)
  if(op==='remove')return {rev:anchors(task,{slot,value:null,rev:q.pinRev}).rev}
  const links=await linked(row,run)
  const root=process.env.ORCA_USER_DATA_PATH||join(homedir(),'AppData/Roaming/orca')
  let db,chat
  async function database(){
    if(!db){
      const {DatabaseSync}=await import('node:sqlite').catch(()=>{
        throw Error('Linked chat previews and legacy links require Node 22.13+ with SQLite enabled.')
      })
      db=new DatabaseSync(join(root,'agent-session-domain.db'),{readOnly:true})
    }
    return db
  }
  try{
    // Orca items already carry host IDs. Kanso provider IDs need a verified local mapping.
    let chats
    if(links.length===1&&links[0].orcaSessionId){
      const id=links[0].orcaSessionId
      const p=await place(id,run).catch(()=>null)
      if(p)chats=[{id,key:digest(id),agent:p.agent,workspace:p.worktreeId}]
    }
    chats??=links.length?resolveLinks(await database(),links):[]
    if(op==='list')return {chats:chats.map(({key,agent,at})=>({key,agent,at})),rev,save:settings().save,
      pins:slots.filter(s=>current[s]).map(s=>({slot:s,chat:current[s].chat,time:current[s].time}))}
    chat=chats.find(c=>c.key===q.chat)
    assert(chat)
    const pin=op==='view'?current[slot]:null
    if(op==='view')assert(pin&&pin.chat===chat.key)
    if(['preview','view','pin'].includes(op)){
      const verified=resolveLinks(await database(),links).find(c=>c.key===chat.key)
      assert(verified&&verified.workspace===chat.workspace&&verified.agent===chat.agent)
    }
    if(op==='preview'||op==='view'){
      const rows=messages(await database(),chat.id,q.page,pin)
      if(pin)assert(rows.length===1)
      return {rows:rows.map(({key,time,role,sample,promptIndex})=>({key,time,role,sample,promptIndex}))}
    }
    if(op==='pin'){
      const m=messages(await database(),chat.id,q.page).find(x=>x.key===q.message)
      assert(m&&(slot==='progress'||m.role===(slot==='question'?'user':'assistant')))
      const {epoch,item,revision,time}=m
      return {rev:anchors(task,{slot,value:{chat:chat.key,epoch,item,revision,time},rev:q.pinRev}).rev}
    }
    assert(op==='locate'||op==='workspace'||op==='terminal')
  }finally{db?.close()}
  return locate(chat,run,op)
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{console.log(JSON.stringify(await trace(JSON.parse(process.argv[2]))))}
  catch(error){
    if(error.message==='Linked chat previews and legacy links require Node 22.13+ with SQLite enabled.')
      console.error('sqlite-unavailable')
    process.exitCode=1
  }
}
