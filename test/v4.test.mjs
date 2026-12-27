import {test} from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,readFileSync,mkdirSync,readdirSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {deploy} from '../deploy.mjs'
import {compile} from '../intelligent-ui/engine/compiler.mjs'

const manifest=JSON.parse(readFileSync('orca-plugin.json','utf8'))
function fixture(t) {
  const home=mkdtempSync(join(tmpdir(),'visual v4-'))
  t.after(()=>rmSync(home,{recursive:true,force:true}))
  return {...process.env,HOME:home,USERPROFILE:home,ORCA_CHAT_SCRATCH_DIR:''}
}
test('worker can install, preview, import and archive, preserving a backup',t=>{
  const env=fixture(t)
  execFileSync(process.execPath,['--input-type=module','-e',`
    import activate from './plugin/worker.mjs'
    import assert from 'node:assert/strict'
    import {readFileSync,readdirSync} from 'node:fs'
    import {homedir} from 'node:os'
    const methods={}
    activate({panels:{handle:(name,fn)=>methods[name]=fn}})
    assert.equal((await methods.install()).value,'Installed V4')
    const catalog=(await methods.catalog()).value
    assert.equal(catalog.version,JSON.parse(readFileSync('orca-plugin.json','utf8')).version)
    assert.equal(catalog.downloadError,null)
    assert.equal(catalog.downloads,true)
    assert.equal((await methods.downloads('false')).ok,false)
    const {endpoint}=await import('./intelligent-ui/scripts/chat-download.mjs')
    const chat='a'.repeat(32)
    const initial=await endpoint(chat)
    assert.equal((await methods.downloads(false)).value,false)
    assert.equal(await endpoint(chat),null)
    assert.equal((await methods.downloads(true)).value,true)
    assert.deepEqual(await endpoint(chat),initial)
    assert.match(catalog.node,/^v[0-9]+[.]/)
    assert(catalog.samples.includes('linked-controls'))
    assert.equal(catalog.samples.length,catalog.enumLabels.length)
    assert.equal(JSON.parse(readFileSync('orca-plugin.json','utf8')).contributes.settings[0].default,catalog.samples[0])
    for(const id of catalog.samples) assert((await methods.preview({id,sample:true})).ok)
    assert(!(await methods.preview({id:'../deploy',sample:true})).ok)
    const en=(await methods.catalog({lang:'en'})).value
    assert.equal(en.items.length,44)
    for(const item of en.items){
      const {page}=(await methods.preview({id:item.example.use,basic:true,lang:'en'})).value
      assert.equal(item.title,page.ui.p.title)
      assert.doesNotMatch(JSON.stringify(page),/[一-鿿]/)
    }
    for(const id of en.samples){
      const {page}=(await methods.preview({id,sample:true,lang:'en'})).value
      assert.doesNotMatch(JSON.stringify(page),/[一-鿿]/)
    }
    const heading={id:'heading',basic:true,lang:'en',params:{caption:'已完成'}}
    assert.match(JSON.stringify((await methods.preview(heading)).value.page),/已完成/)
    const {reuse}=await import('./intelligent-ui/engine/library.mjs')
    assert.match(reuse('interval-relation'),/区间关系/)
    assert.doesNotMatch(reuse('interval-relation'),/<select|orca.settings/)
    const id='window',source=readFileSync('intelligent-ui/basic/interval-relation.jsx','utf8').replace('区间关系','个人区间')
    assert((await methods.add({id,source})).ok)
    const preview=(await methods.preview({id})).value
    assert.equal(preview.page.initial.shift,2)
    assert.deepEqual((await methods.preview({id,lang:'en'})).value,preview)
    assert(!(await methods.archive({id,source:'stale'})).ok)
    assert((await methods.archive({id,source:preview.source})).ok)
    assert.equal((await methods.catalog()).value.items.length,catalog.items.length)
    const dir=homedir()+'/.agents/intelligent-ui/components/'
    const [backup]=readdirSync(dir)
    assert(backup.endsWith('.bak'))
    assert.equal(readFileSync(dir+backup,'utf8'),preview.source)
    const restored=await methods.add({id,source:preview.source})
    assert(restored.ok)
    assert.deepEqual((await methods.preview({id})).value,preview)
  `],{env,windowsHide:true})
})
test('personal exports list dependencies in import order and archive does not break composed templates',t=>{
  const env=fixture(t)
  execFileSync(process.execPath,['--input-type=module','-e',`
    import activate from './plugin/worker.mjs'
    import assert from 'node:assert/strict'
    const methods={}
    activate({panels:{handle:(name,fn)=>methods[name]=fn}})
    const parts={
      piece:'<UI title="Piece"><Param name="label" value="Sample"/><Text>{label}</Text></UI>',
      layer:'<UI title="Layer"><Param name="label" value="Sample"/><Use id="personal:piece" label={label}/></UI>',
      panel:'<UI title="Panel"><Param name="label" value="Sample"/><Use id="personal:layer" label={label}/><Use id="piece" label={label}/><Use id="heading"/></UI>'
    }
    const add=id=>methods.add({id,source:id==='piece'?parts[id].replace('<UI ','<UI concepts="装箱" '):parts[id]})
    const remove=id=>methods.archive({id,source:parts[id]})
    assert.equal((await add('panel')).ok,false)
    for(const id of Object.keys(parts))assert.equal((await add(id)).ok,true)
    const p=(await methods.preview({id:'panel'})).value
    assert.equal((await methods.preview({id:'piece'})).value.source,parts.piece)
    assert.equal(p.source,parts.panel)
    assert.deepEqual(p.dependencies,['piece','layer'])
    const blocked=await remove('piece')
    assert.equal(blocked.ok,false)
    assert.match(blocked.error,/layer, panel/)
    assert((await methods.preview({id:'panel'})).ok)
    assert.equal((await remove('panel')).ok,true)
    assert.equal((await remove('layer')).ok,true)
    assert.equal((await remove('piece')).ok,true)
    const {readdirSync}=await import('node:fs')
    const {dir}=await import('./intelligent-ui/engine/component-files.mjs')
    assert(readdirSync(dir).some(f=>f.startsWith('piece.jsx.')&&f.endsWith('.bak.json')))
  `],{env,windowsHide:true})
})
// Run each side against its own HOME; no source-library files can satisfy an import.
function personalWorker(env,fn,data){
  const program=`
    import activate from './plugin/worker.mjs'
    import assert from 'node:assert/strict'
    import {readFileSync} from 'node:fs'
    const m={}
    activate({panels:{handle:(name,fn)=>m[name]=fn}})
    const result=await (${fn})(m,JSON.parse(readFileSync(0,'utf8')))
    console.log(JSON.stringify(result??null))
  `
  return JSON.parse(execFileSync(process.execPath,['--input-type=module','-e',program],{
    env,input:JSON.stringify(data),encoding:'utf8',windowsHide:true
  }))
}
test('catalog is JSON-safe before serialization with existing and newly added personal components',t=>{
  personalWorker(fixture(t),async m=>{
    const {mkdirSync,writeFileSync}=await import('node:fs')
    const {homedir}=await import('node:os')
    const {list,load}=await import('./intelligent-ui/engine/library.mjs')
    const dir=homedir()+'/.agents/intelligent-ui/components/'
    const read=async(lang='zh')=>{
      const reply=await m.catalog({lang})
      assert.equal(reply.ok,true)
      // Compare the raw worker reply, including properties JSON.stringify would silently drop.
      assert.deepEqual(reply,JSON.parse(JSON.stringify(reply)))
      return reply.value.items
    }
    const basic=await read()
    assert.equal(basic.length,44)
    assert.deepEqual(new Set(basic.map(x=>x.category)),new Set(['general','tracking','workspace']))
    assert.equal(load('area-ratio'),load('basic:ratio-product'))
    assert.equal(load('window-overlap'),load('basic:interval-relation'))
    mkdirSync(dir,{recursive:true})
    const source=title=>'<UI title="'+title+'"><Param name="label" value="A"/><Text>{label}</Text></UI>'
    for(const id of ['area-ratio','window-overlap'])writeFileSync(dir+id+'.jsx',source(id))
    assert.equal((await m.install()).ok,true)
    const all=await read()
    assert.deepEqual(all.filter(x=>x.tier==='basic'),basic)
    const personal=all.filter(x=>x.tier==='advanced')
    assert.deepEqual(personal.map(x=>x.example.use),['area-ratio','window-overlap'])
    for(const item of personal){
      assert(!Object.hasOwn(item,'category'))
      assert.equal((await m.preview({id:item.example.use})).value.source,source(item.title))
    }
    assert.equal((await m.add({id:'new-item',source:source('New item')})).ok,true)
    const updated=await read('en')
    assert.equal(updated.length,47)
    assert(updated.some(x=>x.example.use==='new-item'&&x.title==='New item'))
    assert(list('',Infinity,undefined,undefined,'general').every(x=>x.tier==='basic'))
  },null)
})
test('exported dependency order imports into a blank personal library with nested default and overridden IDs',t=>{
  const leaf=name=>'<UI title="'+name+'"><Param name="label" value="Sample"/><Text>{label}</Text></UI>'
  const parts={
    'seed-a':leaf('Seed A'),'seed-b':leaf('Seed B'),
    router:'<UI title="Router"><Param name="which" value="personal:seed-a"/><Use id={which}/></UI>',
    'piece-a':'<UI title="Piece A"><Param name="label" value="A"/><Use id="router" which="personal:seed-b"/></UI>',
    'piece-b':leaf('Piece B'),'piece-c':leaf('Piece C'),
    layer:'<UI title="Layer"><Param name="which" value="personal:piece-a"/><Use id={which}/></UI>',
    panel:'<UI title="Panel"><Param name="which" value="personal:piece-b"/><Use id="personal:layer" which={which}/><Use id="layer" which={which}/><Use id="heading"/></UI>',
    unused:leaf('Unused')
  }
  const files=personalWorker(fixture(t),async(m,parts)=>{
    for(const [id,source] of Object.entries(parts))assert.equal((await m.add({id,source})).ok,true,id)
    const filesFor=async params=>{
      const {value:{dependencies,dependencyWarning,source}}=await m.preview({id:'panel',params})
      assert.equal(dependencyWarning,undefined)
      assert.equal(new Set(dependencies).size,dependencies.length)
      const files=[]
      for(const id of dependencies)files.push({id,source:(await m.preview({id})).value.source})
      return [...files,{id:'panel',source}]
    }
    return [await filesFor(),await filesFor({which:'personal:piece-c'})]
  },parts)
  for(const [i,order] of files.entries()){
    const ids=order.map(x=>x.id)
    const expected=['router','seed-a','seed-b','piece-a','piece-b','layer','panel',...(i?['piece-c']:[])]
    assert.deepEqual([...ids].sort(),expected.sort())
    for(const [first,last] of [['seed-a','router'],['router','piece-a'],['seed-b','piece-a'],['piece-a','layer'],[i?'piece-c':'piece-b','layer'],['layer','panel']]){
      // Independent leaves need no particular ordering.
      assert(ids.indexOf(first)<ids.indexOf(last),first+' before '+last)
    }
    personalWorker(fixture(t),async(m,{order,i})=>{
      for(const file of order){
        const added=await m.add(file)
        assert.equal(added.value?.status,'saved',file.id+': '+added.error)
      }
      const preview=async which=>(await m.preview({id:'panel',params:which?{which}:undefined})).value.page.ui.children[0].page.ui.children[0].page.ui.p.title
      assert.equal(await preview(),'Piece B')
      if(i)assert.equal(await preview('personal:piece-c'),'Piece C')
      const {page}= (await m.preview({id:'layer'})).value
      assert.equal(page.ui.children[0].page.ui.p.title,'Piece A')
    },{order,i})
  }
})
test('archive names unverified files as well as confirmed dependents and does not move the target',t=>{
  personalWorker(fixture(t),async(m)=>{
    const {mkdirSync,writeFileSync,readdirSync}=await import('node:fs')
    const {dir}=await import('./intelligent-ui/engine/component-files.mjs')
    const {join}=await import('node:path')
    const source='<UI title="Leaf"><Param name="name" value="A"/><Text>{name}</Text></UI>'
    assert((await m.add({id:'leaf',source})).ok)
    assert((await m.add({id:'uses-leaf',source:'<UI title="Uses"><Param name="name" value="A"/><Use id="leaf" name={name}/></UI>'})).ok)
    writeFileSync(join(dir,'broken.jsx'),'<UI')
    mkdirSync(join(dir,'unreadable.jsx')) // not a readable component, independent of OS permissions
    const before=readdirSync(dir)
    const blocked=await m.archive({id:'leaf',source})
    assert.equal(blocked.ok,false)
    assert.match(blocked.error,/still used by: uses-leaf/)
    assert.match(blocked.error,/Cannot verify dependencies of: broken, unreadable/)
    assert.deepEqual(readdirSync(dir),before)
    assert((await m.preview({id:'leaf'})).ok)
  },null)
})
test('mutually dependent standalone defaults report an unverifiable order without hiding a valid preview',t=>{
  personalWorker(fixture(t),async(m)=>{
    const {writeFileSync}=await import('node:fs')
    const {dir}=await import('./intelligent-ui/engine/component-files.mjs')
    const {join}=await import('node:path')
    assert((await m.add({id:'leaf',source:'<UI title="Leaf"><Param name="which" value="A"/><Text>Leaf</Text></UI>'})).ok)
    for(const [id,other] of [['first','second'],['second','first']]){
      // These existing local files compile separately when both are present.
      writeFileSync(join(dir,id+'.jsx'),'<UI title="Choice"><Param name="which" value="personal:'+other+'"/><Use id={which} which="personal:leaf"/></UI>')
    }
    assert((await m.add({id:'parent',source:'<UI title="Parent"><Param name="name" value="A"/><Use id="first" which="personal:leaf"/></UI>'})).ok)
    const {value:{page,dependencyWarning,dependencies}}=await m.preview({id:'parent'})
    assert.equal(page.ui.p.title,'Parent')
    assert.match(dependencyWarning,/Circular import dependencies: first -> second -> first/)
    assert.deepEqual(dependencies,[])
  },null)
})
test('manifest MCP command isolates chats, refuses paths and works without the source tree',t=>{
  const env=fixture(t)
  deploy(env.HOME)
  const a=join(env.HOME,'first'),b=join(env.HOME,'second')
  mkdirSync(a);mkdirSync(b)
  const [server]=manifest.contributes.mcpServers
  const render=source=>({method:'tools/call',params:{name:'visual_render',arguments:{source}}})
  const request=({method,params},id)=>JSON.stringify({jsonrpc:'2.0',id,method,params})
  function call(dir,name){
    const fig=render('<UI title="'+name+'"><Text>safe</Text></UI>')
    const input=[{method:'initialize',params:{protocolVersion:'2025-06-18'}},{method:'tools/list'},
      {method:'tools/call',params:{name:'visual_list'}},fig,
      {...fig,params:{...fig.params,arguments:{...fig.params.arguments,dir:b}}},
      render('<script/>'),render('fake\n```\n```ui'),render('<UI title="Test"><Bar/></UI>')].map(request).join('\n')+'\n'
    const out=execFileSync(process.execPath,server.args,{input,cwd:env.HOME,env:{...env,ORCA_CHAT_SCRATCH_DIR:dir},encoding:'utf8'})
    const rows=out.trim().split('\n').map(line=>JSON.parse(line).result)
    const skill=JSON.parse(readFileSync('intelligent-ui/package.json','utf8'))
    assert.equal(rows[0].serverInfo.version,skill.version)
    assert.equal(skill.version.split('.').slice(0,2).join('.'),manifest.version.split('.').slice(0,2).join('.'))
    assert.equal(rows[0].protocolVersion,'2025-06-18')
    if(!dir){
      assert.deepEqual(rows[1].tools,[])
      assert.equal(rows[0].instructions,undefined)
      assert(rows.slice(2).every(row=>row.isError))
      return
    }
    assert.equal(rows[1].tools.length,2)
    assert(JSON.parse(rows[2].content[0].text).some(x=>x.tier==='basic'))
    assert(rows.slice(4).every(row=>row.isError))
    assert(JSON.parse(rows[2].content[0].text).every(x=>x.use && !x.example))
    assert.match(rows.at(-1).content[0].text,/Allowed parents: Plot/)
    const [file]=readdirSync(dir)
    assert.equal(rows[3].content[0].text,'::orca-visual{file="'+file+'" title="'+name+'"}')
    assert(readFileSync(join(dir,file),'utf8').includes(name))
  }
  call(a,'only-first')
  call(b,'only-second')
  call('','no-chat')
  for(const dir of [a,b])assert.equal(readdirSync(dir).length,1)
})

test('sidebar recovers only restricted JSX, without installing or saving',async t=>{
  const {default:activate}=await import('../plugin/worker.mjs')
  const methods={}
  activate({panels:{handle:(name,fn)=>methods[name]=fn}})
  const jsx='<UI title="one"><Text>hello</Text></UI>'
  const block='~~~ui\n'+jsx+'\n~~~\n'
  const recover=text=>methods.recover({text})
  assert.equal((await recover(jsx)).value[0].ui.p.title,'one')
  const both=await recover('intro\n'+block+'next\n'+block.replace('one','two'))
  assert.deepEqual(both.value.map(p=>p.ui.p.title),['one','two'])
  for(const text of ['no draft',block.repeat(9),'<script/>',jsx.replace('hello','{process.exit()}'),block+'~~~ui\n','x'.repeat(524288)])
    assert.equal((await recover(text)).ok,false)
})

test('basic references are bounded, scoped and available in an offline install',async t=>{
  const ui=body=>'<UI title="Test">'+body+'</UI>'
  const source=ui('<Param name="n" value={4}/><Grid><Use id="ratio-product" start={n}/><Use id="ratio-product" start={32}/></Grid>')
  const [a,b]=compile(source,{n:17}).ui.children[0].children
  assert.equal(a.page.initial.a,17)
  assert.equal(b.page.initial.a,32)
  const env=fixture(t)
  deploy(env.HOME)
  const script=join(env.HOME,'.agents/skills/intelligent-ui/scripts/render.mjs')
  const out=execFileSync(process.execPath,[script],{input:source,encoding:'utf8',env:{...env,ORCA_CHAT_SCRATCH_DIR:env.HOME}})
  assert.match(out,/::orca-visual/)
  const bad=[
    '<Use id="../private"/>','<Use id="constructor"/>','<Use id="wave"/>','<Use id="heading" arbitrary={1}/>',
    '<Use id="metric" amount={process.exit()}/>','<Use id="heading"/>'.repeat(17),
    '<Image label="bad" src="https://example.org/a.png"/>','<Image label="bad" src="data:image/svg+xml;base64,abcd"/>',
    '<Icon name="unknown"/>','<Matrix label="bad" pattern="01|1"/>','<Matrix label="bad" pattern="01" layers={100}/>',
    '<Network layout="hub" label="n"><Node label="a"/></Network>','<Layer><Node label="a"/></Layer>',
    '<Stars label="bad" value={6}/>','<Band start={8} label="bad" value={3} max={10}/>',
    '<State name="n" initial={0}/><Slider bind="n" label="n" min={0} max={10} step={3} ticks/>'
  ]
  for(const fragment of bad)assert.throws(()=>compile(ui(fragment)),fragment)
  for(const width of [-1,0,1.5,12])assert.throws(()=>compile(readFileSync('intelligent-ui/basic/interval-relation.jsx','utf8'),{width}))
  assert.doesNotThrow(()=>compile(ui('<Image label="sample" src="data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII="/>')))
})

test('4.4 visual vocabulary enforces geometry, parameter types and bounded data',async()=>{
  const ui=body=>'<UI title="Test">'+body+'</UI>'
  const plot=body=>'<Plot xMin={0} xMax={3} yMin={0} yMax={10}>'+body+'</Plot>'
  const state='<State name="k" initial={1}/><Toggle label="K" bind="k"/>'
  const page=compile(readFileSync('test/fixtures/interactive.jsx','utf8'))
  assert.deepEqual(page.ui.children.find(c=>c.tag==='Use').links.amount,['*',['get','step'],2])
  assert.doesNotThrow(()=>compile(ui('<Graph nodes="A|B" edges="1>2;2>1;1>1" label="Loop"/>')))
  assert.doesNotThrow(()=>compile(ui(plot('<Area label="A" points={[[0,1],[1,3]]}/>'))))
  assert.throws(()=>compile(ui('<Toggle label="t" onclick="go"/>')),/Allowed attributes: bind label/)
  assert.throws(()=>compile(ui('<Bar/>')),/Allowed parents: Plot/)
  for(const body of [
    state+'<Use id="metric" caption={k}/>',state+'<Use id="metric" typo={k}/>',
    state+'<Use id="ratio-product" start={k}/>',state.replace('initial={1}','initial={2}'),
    '<Graph nodes="A|B" edges="1>3" label="G"/>','<Sequence nodes="A|B" edges="0>2" label="S"/>',
    '<Table label="T" columns="A|B" rows="1|2;3"/>',
    plot('<Area label="A" y={x} points={[[1,2],[2,1]]}/>'),
    plot('<Bar label="A" points={[[1,2],[2,1]]}/><Bar label="B" points={[[0,2],[2,1]]}/>'),
    plot('<Bar label="A" points={[[2,2],[1,1]]}/>'),
    plot('<Area label="A" y={window.open()}/>')
  ])assert.throws(()=>compile(ui(body)),body)
  const english=readFileSync('intelligent-ui/references/jsx.en.md','utf8')
  assert(english.includes(readFileSync('test/fixtures/interactive.jsx','utf8').trim()))
})

test('interactive components validate data and keep local state independent',()=>{
  const figure=body=>compile('<UI title="Preview">'+body+'</UI>')
  const listTag='<Checklist label="Pack" items="A|B|C" checked="101"/>'
  const tabs='<Tabs label="Details" options="Items|Result" initial={1}>'+listTag+'<Text>Done</Text></Tabs>'
  const page=figure(listTag+tabs+'<Comparison label="Cost" columns="Item|A|B" rows="Fee|4|3" delta/>')
  const keys=page.ui.children.map(item=>item.p.key)
  assert.deepEqual(keys.map(key=>page.initial[key]),['101',1,false])
  assert(!keys.includes(page.ui.children[1].children[0].p.key))
  const child=figure('<Use id="checklist" items="A|B"/>').ui.children[0].page
  assert.equal(child.initial[child.ui.children[0].p.key],'00')
  for(const invalid of [
    listTag.replace('101','10'),listTag.replace('101','1x1'),listTag.replace('A|B','A|'),
    tabs.replace('{1}','{2}'),tabs.replace('Items|Result','A|B|C'),
    '<Tabs label="T" options="A|B" panels="a;b"><Text>C</Text></Tabs>',
    '<Comparison label="C" columns="Item|A|B" rows="Cost|4"/>',
    '<Comparison label="C" columns="A|B" rows="a|b"/>'
  ])assert.throws(()=>figure(invalid))
})
