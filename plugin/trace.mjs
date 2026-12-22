import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {join,resolve,dirname} from 'node:path'
import {homedir} from 'node:os'
import {pathToFileURL,fileURLToPath} from 'node:url'
import {setTimeout as pause} from 'node:timers/promises'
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
    return links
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

async function reveal(chat,root){
  const bin=process.env.ORCA_CLI_COMMAND
  assert(bin&&process.platform==='win32')
  const {RuntimeClient}=await import(pathToFileURL(join(dirname(bin),'../app.asar.unpacked/out/cli/runtime/client.js')))
  const client=new RuntimeClient(root,6000,null,null)
  const call=async(method,params)=>{
    const r=await client.call(method,params)
    assert(r.ok)
    return r.result
  }
  const r=await call('agentSession.reveal',{sessionId:chat.id})
  assert(r.ok&&r.sessionId===chat.id&&r.agent===chat.agent&&r.workspaceId===chat.workspace)
  if(r.workspaceId==='global-floating-terminal')return {opened:true,floating:true}
  const worktree=r.workspaceId
  assert((await call('worktree.activate',{worktree,navigation:'host'})).activated)
  const list=()=>call('session.tabs.list',{worktree})
  const tabs=(await list()).tabs.filter(t=>t.sessionId===chat.id)
  assert(tabs.length===1)
  const tabId=tabs[0].id
  for(let i=0;i<2;i++){
    await pause(180)
    await call('session.tabs.activate',{worktree,tabId,navigation:'host',intent:'user',notifyClients:true})
    await pause(420)
    if((await list()).activeTabId===tabId)return {opened:true}
  }
  throw Error('Tab changed')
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
  const {DatabaseSync}=await import('node:sqlite')
  const db=new DatabaseSync(join(root,'agent-session-domain.db'),{readOnly:true})
  let chat
  try{
    const chats=resolveLinks(db,links)
    if(op==='list')return {chats:chats.map(({key,agent,at})=>({key,agent,at})),rev,save:settings().save,
      pins:slots.filter(s=>current[s]).map(s=>({slot:s,chat:current[s].chat,time:current[s].time}))}
    chat=chats.find(c=>c.key===q.chat)
    assert(chat)
    const pin=op==='view'?current[slot]:null
    if(op==='view')assert(pin&&pin.chat===chat.key)
    if(op==='preview'||op==='view'){
      const rows=messages(db,chat.id,q.page,pin)
      if(pin)assert(rows.length===1)
      return {rows:rows.map(({key,time,role,sample,promptIndex})=>({key,time,role,sample,promptIndex}))}
    }
    if(op==='pin'){
      const m=messages(db,chat.id,q.page).find(x=>x.key===q.message)
      assert(m&&(slot==='progress'||m.role===(slot==='question'?'user':'assistant')))
      const {epoch,item,revision,time}=m
      return {rev:anchors(task,{slot,value:{chat:chat.key,epoch,item,revision,time},rev:q.pinRev}).rev}
    }
    assert(op==='open')
  }finally{db.close()}
  return reveal(chat,root)
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  try{console.log(JSON.stringify(await trace(JSON.parse(process.argv[2]))))}
  catch{process.exitCode=1}
}
