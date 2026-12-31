import test from 'node:test'
import assert from 'node:assert/strict'
import {spawn,spawnSync} from 'node:child_process'
import {createInterface} from 'node:readline'
import {fileURLToPath} from 'node:url'
import {cpSync,readFileSync,mkdtempSync,rmSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import './build.mjs'

const plugin=new URL('../dist/antigravity-intelligent-ui/',import.meta.url)
const initUI=['initialize',{protocolVersion:'2025-11-25',capabilities:{extensions:{'io.modelcontextprotocol/ui':{}}}}]
const antigravityEnv={...process.env,ORCA_AGENT_SESSION_ID:'',ORCA_CHAT_SCRATCH_DIR:'',ORCA_STRUCTURED_SESSION:'',INTELLIGENT_UI_ORCA:''}
function run(requests,markers={}){
  const env={...antigravityEnv,...markers}
  const {command,args}=JSON.parse(readFileSync(new URL('mcp_config.json',plugin))).mcpServers.figures
  assert.equal(command,'node')
  const input=requests.map(([method,params],id)=>JSON.stringify({jsonrpc:'2.0',id:method.startsWith('notifications/')?undefined:id,method,params})).join('\n')+'\n'
  const {status,stdout,stderr}=spawnSync(process.execPath,args.map(s=>s.replace('${PLUGIN_ROOT}',fileURLToPath(plugin))),{input,env,encoding:'utf8'})
  assert.equal(status,0,stderr)
  return stdout.trim().split('\n').map(line=>JSON.parse(line))
}
const render=source=>['tools/call',{name:'visual_render',arguments:{source,summary:'Check tickets and ID before leaving.'}}]

test('Antigravity discovers an inline resource with a plain-text fallback',()=>{
  const [init,tools,resource,figure,unknown]=run([
    initUI,
    ['notifications/initialized'],['tools/list'],['resources/read',{uri:'ui://intelligent-ui/figure.html'}],
    render('<UI title="Trip"><Use id="checklist" items="Tickets|ID"/></UI>'),
    ['resources/read',{uri:'file:///private'}]
  ])
  assert.ok(init.result.capabilities.resources)
  const tool=tools.result.tools.find(t=>t.name==='visual_render')
  const view=resource.result.contents[0]
  assert.equal(tool._meta.ui.resourceUri,view.uri)
  assert.equal(view.mimeType,'text/html;profile=mcp-app')
  assert.equal(view._meta.ui.prefersBorder,false)
  assert.match(view.text,/ui\/notifications\/tool-result/)
  assert.doesNotMatch(view.text,/::orca-visual|127\.0\.0\.1|<script src=/)
  assert.equal(figure.result.structuredContent.page.ui.children[0].page.ui.children[0].tag,'Checklist')
  assert.equal(figure.result.content[0].text,'Check tickets and ID before leaving.')
  assert.equal(unknown.error.code,-32602)
})

test('Antigravity and Orca MCP share personal discovery without exposing metadata in JSX',t=>{
  const home=mkdtempSync(join(tmpdir(),'iui-discovery-'))
  t.after(()=>rmSync(home,{recursive:true,force:true}))
  const env={...process.env,HOME:home,USERPROFILE:home,ORCA_CHAT_SCRATCH_DIR:home}
  const input='<UI title="Layout" contexts="装填|图册"><Param name="n" value={2}/><Text>{n}</Text></UI>'
  const save=spawnSync(process.execPath,[fileURLToPath(new URL('library.mjs',plugin)),'--save-designed','layout'],{env,input,encoding:'utf8'})
  assert.equal(save.status,0,save.stderr)
  const query={name:'visual_list',arguments:{query:'pagination'}}
  const [hit]=run([['tools/call',query]],{HOME:home,USERPROFILE:home})
  const [item]=JSON.parse(hit.result.content[0].text)
  assert.equal(item.id,'layout')
  assert.equal(item.discovery.contexts,'装填|图册')
  const request=JSON.stringify({jsonrpc:'2.0',id:1,method:'tools/call',params:query})
  const out=spawnSync(process.execPath,['intelligent-ui/scripts/mcp.mjs'],{env,input:request+'\n',encoding:'utf8'})
  assert.equal(out.status,0,out.stderr)
  assert.deepEqual(JSON.parse(JSON.parse(out.stdout).result.content[0].text)[0].discovery,item.discovery)
  assert(!readFileSync(join(home,'.agents','intelligent-ui','components','layout.jsx'),'utf8').includes('contexts'))
})

test('visual_list recovers from a missing or damaged catalog without restarting MCP',async t=>{
  const home=mkdtempSync(join(tmpdir(),'iui-catalog-'))
  t.after(()=>rmSync(home,{recursive:true,force:true}))
  const cwd=join(home,'plugin')
  cpSync(plugin,cwd,{recursive:true})
  const file=join(cwd,'engine','catalog.json')
  const valid=readFileSync(file)
  rmSync(file)
  const child=spawn(process.execPath,['server.mjs'],{cwd,env:{...antigravityEnv,HOME:home,USERPROFILE:home}})
  const closed=new Promise(resolve=>child.once('close',resolve))
  const lines=createInterface({input:child.stdout})[Symbol.asyncIterator]()
  let id=0
  async function list(){
    child.stdin.write(JSON.stringify({jsonrpc:'2.0',id:++id,method:'tools/call',params:{name:'visual_list'}})+'\n')
    return JSON.parse((await lines.next()).value).result
  }
  try{
    for(const broken of [undefined,'{','{}','[{}]','[]']){
      if(broken!==undefined)writeFileSync(file,broken)
      const result=await list()
      assert.equal(result.isError,true)
      assert.match(result.content[0].text,/reinstall/i)
      assert(!result.content[0].text.includes(home))
    }
    writeFileSync(file,valid)
    assert.equal(JSON.parse((await list()).content[0].text).length,44)
  }finally{
    child.stdin.end()
    await closed
  }
})

test('the catalog and rendered figures accept only restricted component declarations',t=>{
  const home=mkdtempSync(join(tmpdir(),'iui-catalog-'))
  t.after(()=>rmSync(home,{recursive:true,force:true}))
  const isolated=requests=>run(requests,{HOME:home,USERPROFILE:home})
  const [list]=isolated([['tools/call',{name:'visual_list'}]])
  const catalog=JSON.parse(list.result.content[0].text)
  assert.equal(catalog.length,44)
  assert(catalog.every(item=>!item.params))
  const [match]=isolated([['tools/call',{name:'visual_list',arguments:{query:'checklist'}}]])
  assert.equal(JSON.parse(match.result.content[0].text)[0].params.checked,'none')
  const [none]=isolated([['tools/call',{name:'visual_list',arguments:{query:'unknown'}}]])
  assert.deepEqual(JSON.parse(none.result.content[0].text),[])
  const [ranked]=isolated([['tools/call',{name:'visual_list',arguments:{query:'滑动窗口',recommend:true,offline:true,control:'Slider'}}]])
  const choices=JSON.parse(ranked.result.content[0].text).choices
  assert.equal(choices[0].use,'interval-relation')
  assert(choices.some(option=>option.kind==='draw'))
  const bilingual=[
    ['Show me my workspace','workspace-checkup'],
    ['工作区','workspace-checkup'],
    ['overnight','workspace-automation-timeline'],
    ['返工','workspace-work-history'],
    ['context audit','workspace-context-audit'],
    ['权限','workspace-permission-map'],
    ['handoff','workspace-handoff-delays'],
    ['清理','workspace-cleanup'],
    ['last good','workspace-run-diff'],
    ['decision backlog','workspace-decision-backlog'],
    ['task tracker','task-tracker']
  ]
  const responses=isolated(bilingual.map(([query])=>['tools/call',{name:'visual_list',arguments:{query}}]))
  bilingual.forEach(([query,expected],i)=>{
    const hits=JSON.parse(responses[i].result.content[0].text)
    assert(hits.some(item=>item.id===expected),`Antigravity visual_list("${query}") missing ${expected}`)
  })
  for(const result of isolated([initUI,...catalog.map(({id})=>render('<UI title="Demo"><Use id="'+id+'"/></UI>'))]).slice(1))
    assert.ok(result.result.structuredContent.page)
  for(const result of isolated(['<script/>','<Use id="../private"/>','<Use id="personal-only"/>'].map(s=>render('<UI title="Test">'+s+'</UI>'))))
    assert.ok(result.result.isError)
})

test('Orca exposes no Antigravity tool, resource or direct call even to a UI client',()=>{
  for(const env of [{ORCA_CHAT_SCRATCH_DIR:'/chat'},{ORCA_AGENT_SESSION_ID:'abc'},{ORCA_STRUCTURED_SESSION:'1'},{INTELLIGENT_UI_ORCA:'1'}]){
    const [init,tools,resources,read,list,figure]=run([initUI,['tools/list'],['resources/list'],
      ['resources/read',{uri:'ui://intelligent-ui/figure.html'}],['tools/call',{name:'visual_list'}],
      render('<UI title="Trip"><Text>Tickets</Text></UI>')],env)
    assert.deepEqual(init.result.capabilities,{})
    assert.equal(init.result.instructions,undefined)
    assert.deepEqual(tools.result.tools,[])
    assert.deepEqual(resources.result.resources,[])
    for(const denied of [read,list,figure])assert.equal(denied.error.code,-32602)
  }
})

test('CLI and incompatible UI clients receive only the summary',()=>{
  for(const ui of [undefined,true,[],{mimeTypes:['text/plain']}]){
    const [init,resources,figure]=run([['initialize',{capabilities:{extensions:{'io.modelcontextprotocol/ui':ui}}}],['resources/list'],
      render('<UI title="Trip"><Text>Tickets</Text></UI>')])
    assert.deepEqual(init.result.capabilities,{tools:{}})
    assert.deepEqual(resources.result.resources,[])
    assert.deepEqual(figure.result,{content:[{type:'text',text:'Check tickets and ID before leaving.'}]})
  }
})
