import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,readFileSync} from 'node:fs'
import {join} from 'node:path'
import {tmpdir} from 'node:os'
import {task,view} from '../intelligent-ui/scripts/orca-boards.mjs'

function isolated(t,fn){
  const home=mkdtempSync(join(tmpdir(),'iui-source-'))
  t.after(()=>rmSync(home,{recursive:true,force:true}))
  const env={...process.env,HOME:home,USERPROFILE:home,ORCA_USER_DATA_PATH:home,ORCA_ENVIRONMENT:'local',ORCA_PAIRING_CODE:''}
  execFileSync(process.execPath,['--input-type=module','-'],{env,input:`
    import assert from 'node:assert/strict'
    import {readFileSync,writeFileSync} from 'node:fs'
    import {join} from 'node:path'
    import {homedir} from 'node:os'
    import {panel,task,save,settings,boards} from './intelligent-ui/scripts/orca-boards.mjs'
    import {trace,linked} from './plugin/trace.mjs'
    import {DatabaseSync} from 'node:sqlite'
    const home=homedir()
    assert.equal(home,process.env.ORCA_USER_DATA_PATH)
    const folder=join(home,'.agents/intelligent-ui/boards')
    const b={key:'overview',at:1,rows:[task({id:'one',title:'Example',status:'doing'})],failed:[],coverage:[]}
    await (${fn})()
  `,stdio:['pipe','inherit','inherit']})
}

test('full project identity, including Unicode, survives tracker limits',()=>{
  const prefix='项目'.repeat(30)
  const rows=['A','B'].map(id=>task({id,title:id,status:'doing',project:prefix+id}))
  for(const row of rows)assert.equal(view({key:'overview',at:1,rows},{project:row.project}).total,1)
  assert.equal(view({key:'overview',at:1,rows},{project:prefix}).total,0)
  assert.throws(()=>task({id:'c',title:'Test',status:'doing',project:prefix.repeat(20)}))
})

test('isolate malformed snapshots, keep old ambiguous labels out of filters and respect source terminal states',t=>isolated(t,async()=>{
  b.rows[0].project='x'.repeat(60)
  save(b,null)
  const p=panel({team:true})
  assert(p.legacyProject&&p.projects.length===0)
  panel({action:'complete',team:true,task:p.checks[1].task,rev:p.completionRev,value:true})
  b.rows[0].status='canceled'
  save({...b,fullProjects:true},p.rev)
  const next=panel({team:true})
  assert(next.checks[1].disabled&&!next.checks[1].checked)
  assert.equal(next.projects[0],b.rows[0].project)
  const file=join(folder,'overview.json')
  for(const bad of ['{',JSON.stringify({...b,rev:next.rev,schema:1,rows:[null]})]){
    writeFileSync(file,bad)
    assert.equal(boards().errors.length,1)
    assert.throws(()=>save(b,next.rev))
    assert.equal(readFileSync(file,'utf8'),bad)
  }
}))

test('only verified local links and visible messages can be bookmarked, updated and recalled',t=>isolated(t,async()=>{
  save(b,null)
  const p=panel({team:true})
  const query={task:p.checks[1].task,key:b.key,team:true,rev:p.rev}
  const sid='00000000-0000-4000-a000-000000000001'
  const thread='00000000-0000-4000-a000-000000000002'
  const session={workspaceId:'identity:wt2:local:key',sessionId:thread,agent:'codex'}
  let sessions=[session]
  const run=async cmd=>cmd==='worktree'?{worktrees:[{id:'w',identity:{key:'wt2:local:key'}}]}:
    {result:{id:'one',sessions:sessions.map(x=>({...x}))}}
  const db=new DatabaseSync(join(home,'agent-session-domain.db'))
  db.exec('CREATE TABLE agent_session_records(session_id,record_json);CREATE TABLE journal_chat_state(session_id,epoch);CREATE TABLE journal_items(session_id,epoch,item_id,ordinal,revision,message_role,kind,root,hidden,prompt,assistant_prose,payload_json)')
  const record={provider:'codex',providerHandleChain:[{handle:{threadId:thread}}],location:{workspaceId:'w',executionHostId:'local'}}
  db.prepare('INSERT INTO agent_session_records VALUES(?,?)').run(sid,JSON.stringify(record))
  db.prepare('INSERT INTO journal_chat_state VALUES(?,1)').run(sid)
  for(const [i,role] of ['user','assistant','user','system'].entries())
    db.prepare('INSERT INTO journal_items VALUES(?,1,?,?,1,?,\'message\',1,?,1,1,?)').run(sid,'m'+i,i,role,i===2?1:0,JSON.stringify({observedAt:10,body:{blocks:[{type:'text',text:'Private excerpt'}]}}))
  const call=(op,args={})=>trace({...query,op,...args},run)
  const list=await call('list')
  assert.equal(list.chats.length,1)
  const chat=list.chats[0].key
  const {rows}=await call('preview',{chat})
  assert.equal(rows.length,2)
  assert.equal(rows[1].promptIndex,1)
  const mark={slot:'question',chat,message:rows[1].key,pinRev:null}
  await assert.rejects(call('pin',{...mark,message:rows[0].key}))
  const {rev}=await call('pin',mark)
  await assert.rejects(call('pin',mark))
  assert(!readFileSync(join(folder,'anchors.json'),'utf8').includes('Private excerpt'))
  assert.equal((await call('view',mark)).rows.length,1)
  db.exec('UPDATE journal_items SET hidden=1')
  await assert.rejects(call('view',mark))
  await call('remove',{slot:'question',pinRev:rev})
  assert.equal((await call('list')).pins.length,0)
  sessions=[{...session,workspaceId:'wrong'}]
  await assert.rejects(call('preview',{chat}))
  sessions=[session]
  db.prepare('INSERT INTO agent_session_records VALUES(?,?)').run(thread,JSON.stringify(record))
  assert.equal((await call('list')).chats.length,0)
  await assert.rejects(call('list',{rev:'stale'}))
  await assert.rejects(linked({id:'orca-item:old',itemNumber:42,source:'orca'},async()=>({item:{number:42,uid:'new',chat:{id:sid}}})))
  settings({key:'kanso',value:false,rev:null})
  await assert.rejects(call('list'))
  db.close()
}))

test('host, packaged panel, skill and MCP versions agree',async()=>{
  const read=f=>readFileSync(f,'utf8')
  const v=JSON.parse(read('orca-plugin.json')).version
  assert.equal((await import('../intelligent-ui/scripts/mcp-app.mjs')).version,v)
  assert(read('plugin/panel.html').includes('Intelligent UI v'+v))
  assert(!read('plugin/panel.html').includes('@@version@@'))
  assert.equal(JSON.parse(read('intelligent-ui/package-lock.json')).packages[''].version,v)
})

test('local navigation verifies public CLI places again, never starts a session',async()=>{
  const {locate}=await import('../plugin/trace.mjs')
  const chat={id:'00000000-0000-4000-a000-000000000001',workspace:'r::/path with spaces',agent:'codex'}
  const p={orcaSessionId:chat.id,hostId:'local',agent:chat.agent,kind:'chat',worktreeId:chat.workspace,lastAssistantMessage:'secret'}
  let places=[p]
  const calls=[]
  const run=async(...args)=>{
    if(args[0]==='agent'){
      assert.deepEqual(args,['agent','show','orca_session_id:'+chat.id])
      return {orcaSessionId:chat.id,kind:p.kind,places}
    }
    calls.push(args)
    return {activated:true,focused:true}
  }
  const info=await locate(chat,run)
  assert.equal(info.target,'workspace')
  assert(!JSON.stringify(info).includes('secret'))
  for(places of [[],[p,p],[{...p,hostId:'remote'}],[{...p,worktreeId:'other'}],[{...p,orcaSessionId:'other'}]]){
    assert.equal((await locate(chat,run,'workspace')).target,undefined)
  }
  assert.deepEqual(calls,[])
  places=[p]
  assert.equal((await locate(chat,run,'workspace')).confirmed,true)
  p.kind='terminal'
  p.terminalHandle='term_123'
  await locate(chat,run,'workspace')
  await locate(chat,run,'terminal')
  assert.deepEqual(calls,[['worktree','activate','--worktree','id:'+chat.workspace],['terminal','switch','--terminal','term_123']])
  assert.doesNotMatch(readFileSync('plugin/trace.mjs','utf8'),/app\.asar|runtime\/client|session\.tabs|agentSession\.reveal/)
})

test('public CLI lists and locates a chat even when SQLite is unavailable',t=>{
  const home=mkdtempSync(join(tmpdir(),'trace-no-sqlite-'))
  t.after(()=>rmSync(home,{recursive:true,force:true}))
  execFileSync(process.execPath,['--no-experimental-sqlite','--input-type=module','-'],{
    env:{...process.env,HOME:home,USERPROFILE:home,ORCA_USER_DATA_PATH:home,ORCA_ENVIRONMENT:'local',ORCA_PAIRING_CODE:''},
    input:`
      import assert from 'node:assert/strict'
      import {save,panel} from './intelligent-ui/scripts/orca-boards.mjs'
      import {trace} from './plugin/trace.mjs'
      const key='overview', id='00000000-0000-4000-a000-000000000001'
      const row={id:'orca-item:sample',source:'orca',itemNumber:1,title:'Example',status:'planned',at:1}
      save({key,at:1,rows:[row],failed:[],coverage:[]},null)
      const {rev,checks}=panel({team:true})
      const place={orcaSessionId:id,kind:'chat',hostId:'local',worktreeId:'test::example',agent:'codex'}
      const run=async(cmd)=>cmd==='bot'?{item:{number:1,uid:'sample',chat:{id}}}:{orcaSessionId:id,kind:'chat',places:[place]}
      const call=(op,options={})=>trace({key,rev,team:true,task:checks['1'].task,op,...options},run)
      const {chats}=await call('list')
      assert.equal(chats.length,1)
      const chat=chats[0].key
      assert.equal((await call('locate',{chat})).target,'workspace')
      await assert.rejects(call('preview',{chat}),/Node 22.13/)
    `,encoding:'utf8'})
})
