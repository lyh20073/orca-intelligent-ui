import {createHash,randomUUID} from 'node:crypto'
import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {copyFileSync,mkdirSync,mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {compile,render} from '../intelligent-ui/engine/compiler.mjs'
import {runInNewContext} from 'node:vm'
import {drawPlot} from '../intelligent-ui/engine/plot.mjs'
import {evaluate} from '../intelligent-ui/engine/expressions.mjs'
import {withDownloads} from '../intelligent-ui/scripts/chat-download.mjs'
import {load,search} from '../intelligent-ui/engine/library.mjs'
import {applyState,inspect} from '../intelligent-ui/scripts/figure.mjs'

const ui=body=>'<UI title="A">'+body+'</UI>'
const plot=(body,log='')=>ui('<Plot xMin={0} xMax={8} yMin={1} yMax={10} '+log+'>'+body+'</Plot>')
const scatter='<Scatter label="A" points={[[2,3],[1,4],[1,6]]}/>'
const band='<ErrorBand label="B" points={[[1,3,1,4],[2,5,4,6]]}/>'

test('four scientific templates support parameters, nested composition and numeric constraints',()=>{
  for(const id of ['heatmap','timeline','error-band','scatter']){
    assert.equal(search({query:id})[0].example.use,id)
    compile(ui('<Use id="'+id+'"/>'))
  }
  compile(plot(scatter+band,'logY'))
  assert.throws(()=>compile(plot(scatter.replace('Scatter','Series'))))
  assert.throws(()=>compile(plot(band.replace('1,3,1','1,3,4'))))
  assert.throws(()=>compile(plot(band.replace('1,3,1','1,3,0'),'logY')))
  assert.throws(()=>compile(plot(band.replace('2,5','1,5'))))
  assert.throws(()=>compile(load('heatmap'),{values:'[[1]]'}))
  assert.throws(()=>compile(load('heatmap'),{values:'[[1,null]]',rows:'A',columns:'B|C'}))
  assert.throws(()=>compile(load('timeline'),{items:'Bad|2|1'}))
  compile(load('timeline'),{items:'A|-1|0;B|0|0'})
  compile(load('heatmap'),{values:'[[-1,-1]]',rows:'A',columns:'B|C'})
  compile(load('scatter'),{points:JSON.stringify(Array(500).fill([2,3]))})
  assert.throws(()=>compile(load('scatter'),{points:JSON.stringify(Array(2501).fill([2,3]))}))
})

function fixture(t){
  const dir=mkdtempSync(join(tmpdir(),'iui-edit-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const env={...process.env,ORCA_CHAT_SCRATCH_DIR:dir,USERPROFILE:dir,HOME:dir}
  delete env.ORCA_USER_DATA_PATH
  const run=(input,...flags)=>spawnSync(process.execPath,['intelligent-ui/scripts/render.mjs',...flags],{
    env,encoding:'utf8',input:typeof input==='string'?input:JSON.stringify(input),windowsHide:true})
  const render=data=>{
    const r=run(data)
    assert.equal(r.status,0,r.stderr)
    return r.stdout.match(/file="([^"]+)"/)[1]
  }
  return {dir,run,render}
}

test('edit a single chat recipe without mutating history or accepting foreign references',t=>{
  const {dir,run,render}=fixture(t)
  const edit=render({use:'timeline',params:{items:'Test|0|1'}})
  const original=readFileSync(join(dir,edit))
  const next=render({edit,params:{label:'Revised'}})
  assert.notEqual(next,edit)
  assert.deepEqual(inspect(dir,next).params,{items:'Test|0|1',label:'Revised'})
  assert.deepEqual(readFileSync(join(dir,edit)),original)
  const other=fixture(t)
  copyFileSync(join(dir,edit),join(other.dir,edit))
  assert.notEqual(other.run({edit,params:{label:'Not allowed'}}).status,0)
  assert.notEqual(run({edit:'../'+edit}).status,0)
  const id=render(plot(scatter+band))
  const changed=render({edit:id,changes:[{find:band,replace:'<Curve label="ref" y={x}/>'}]})
  assert.equal(inspect(dir,changed).source,plot(scatter+'<Curve label="ref" y={x}/>'))
  for(const find of ['label','no match'])assert.notEqual(run({edit:id,changes:[{find,replace:''}]}).status,0)
  assert.notEqual(run({edit:id,changes:[{find:band,replace:'<script/>'}]}).status,0)
  assert.equal(readdirSync(dir).length,4)
})

test('copy only whitelisted controls and nested selections, validate before reuse',t=>{
  const {dir,render,run}=fixture(t)
  const source=ui('<State name="k" initial={2}/><Slider bind="k" label="Step" min={0} max={10} step={2}/><Use id="checklist"/>')
  const edit=render(source)
  const state={k:4,'0:$2':'101'}
  const next=render({edit,state})
  assert.deepEqual(inspect(dir,next).state,state)
  const html=readFileSync(join(dir,next),'utf8')
  assert(html.includes('"k":4')&&html.includes('"$2":"101"'))
  for(const bad of [{k:3},{k:12},{'0:$2':'0012'},{pi:0},{secret:'x'}])assert.notEqual(run({edit,state:bad}).status,0)
  const tracker=compile(load('task-tracker'))
  applyState(tracker,{})
  assert.deepEqual(tracker.copyKeys,[])
})

test('atomic batches stay atomic, partial retries write only the selected missing figures',t=>{
  const {run,dir}=fixture(t)
  const fences=items=>items.map(v=>'~~~ui\n'+v+'\n~~~').join('\n')
  const good=plot(band),bad=ui('<Bogus/>')
  const input=fences([good,bad,good])
  const args=['--reply','--compact','--json-errors']
  assert.notEqual(run(input,...args).status,0)
  assert.equal(readdirSync(dir).length,0)
  const r=run(input,...args,'--partial')
  assert.equal(r.status,1)
  assert.equal(JSON.parse(r.stderr).figure,2)
  assert.equal(r.stdout.trim().split('\n').length,2)
  const before=readdirSync(dir)
  assert.equal(before.length,2)
  const retry=run(fences([bad,good,bad]),...args,'--only','2')
  assert.equal(retry.status,0,retry.stderr)
  assert.equal(readdirSync(dir).length,3)
  assert(before.every(f=>readdirSync(dir).includes(f)))
  assert.notEqual(run(input,...args,'--only','4').status,0)
})

test('history groups revisions, supports custom JSX and leaves unchanged figures on disk',t=>{
  const {render,run,dir}=fixture(t)
  const track={name:'Latency',topics:['experiment A'],sources:[{ref:'sample.csv',fields:'x,y',filter:'group A'}]}
  const edit=render({jsx:ui('<Text>Custom</Text>'),track})
  const other=render({use:'timeline'})
  const input=[{edit},{edit:other,params:{unit:'s'}}].map(x=>'~~~ui\n'+JSON.stringify(x)+'\n~~~').join('\n')
  const r=run(input,'--reply','--compact','--updates')
  assert.equal(r.status,0,r.stderr)
  const results=JSON.parse(r.stdout)
  assert.deepEqual(results[0],{figure:1,file:edit,status:'unchanged'})
  assert.match(results[1].directive,/^::orca-visual/)
  assert.equal(readdirSync(dir).length,3)
  const change=word=>render({edit,changes:[{find:'Custom',replace:word}]})
  const a=change('A'),b=change('B')
  const index=JSON.parse(run('','--figures','sample.csv').stdout)
  assert.equal(index.matches,2)
  assert.deepEqual(index.figures.map(f=>f.file).sort(),[a,b].sort())
  assert(index.figures.every(f=>f.revision===2&&f.root===edit&&f.parent===edit))
  assert.deepEqual(inspect(dir,a).track,track)
  assert.notEqual(render({edit:a,force:true}),a)
  assert.notEqual(run({edit:a,track:{sources:[{ref:'x',fields:['a']}]}}).status,0)
  assert.notEqual(run({edit:a,fromChat:'foreign'}).status,0)
})

test('explicit local chat fork validates scope, copies declarations only and starts fresh history',t=>{
  const {dir}=fixture(t)
  const sid=randomUUID(),other=randomUUID()
  function chat(id){
    const root=join(dir,'chat-scratch',createHash('sha256').update(id).digest('hex').slice(0,32))
    mkdirSync(root,{recursive:true})
    const env={...process.env,HOME:dir,USERPROFILE:dir,ORCA_CHAT_SCRATCH_DIR:root,ORCA_USER_DATA_PATH:dir,
      ORCA_ENVIRONMENT:'local',ORCA_PAIRING_CODE:'',ORCA_AGENT_SESSION_ID:id}
    const run=(data,...args)=>spawnSync(process.execPath,['intelligent-ui/scripts/render.mjs',...args],{env,input:JSON.stringify(data),encoding:'utf8',windowsHide:true})
    return {run,root,env}
  }
  const src=chat(sid),dst=chat(other)
  const id=r=>{assert.equal(r.status,0,r.stderr);return r.stdout.match(/file="([^"]+)"/)[1]}
  const first=id(src.run({use:'timeline'}))
  const edit=id(src.run({edit:first,track:{name:'Private source'},state:{'$2':1}}))
  assert.notEqual(dst.run({edit}).status,0)
  assert.equal(JSON.parse(dst.run({},'--figures').stdout).matches,0)
  const candidates=JSON.parse(dst.run({},'--from-chat',sid,'--figures').stdout).figures
  assert(candidates.some(x=>x.file===edit))
  assert(candidates.every(x=>Object.keys(x).sort().join(',')==='at,file'))
  assert(!JSON.stringify(candidates).includes('Private source'))
  const fork=id(dst.run({edit,params:{label:'Local'}},'--from-chat',sid))
  const data=inspect(dst.root,fork)
  assert.equal(data.root,fork)
  assert.deepEqual(data.track,{})
  assert.deepEqual(data.state,{})
  assert.equal(data.params.label,'Local')
  assert.equal(readdirSync(src.root).length,2)
  assert.notEqual(dst.run({edit},'--from-chat','../'+sid).status,0)
  dst.env.ORCA_AGENT_SESSION_ID=sid
  assert.notEqual(dst.run({edit},'--from-chat',sid).status,0)
})

test('cursor readout keeps x and y paired for unsorted scatter data with duplicate x',()=>{
  const source=ui('<State name="x0" initial={2}/><Slider label="X" bind="x0" min={1} max={3}/>'+
    '<Plot xMin={0} xMax={4} yMin={0} yMax={40} bind="x0">'+
    '<Scatter label="Observed" points={[[3,30],[1,10],[2,20],[2,21]]}/></Plot>')
  const {p,children}=compile(source).ui.children.find(el=>el.tag==='Plot')
  const make=selected=>{
    const nodes=[],updates=[]
    const element=(_,tag,textContent)=>{
      const node={tag,textContent,clientWidth:500,style:{},setAttribute(){},replaceChildren(){}}
      nodes.push(node)
      return node
    }
    drawPlot({},p,children,{element,updates,state:{x0:selected},read:v=>v,evaluate,format:String,color:()=>'',drag(){},cleanup:[]})
    updates[0]()
    return nodes.find(node=>node.tag==='b').textContent
  }
  const before=globalThis.ResizeObserver
  globalThis.ResizeObserver=class{observe(){}}
  try{assert.deepEqual([1,2,3].map(make),['10','20','30'])}
  finally{globalThis.ResizeObserver=before}
})

test('chat download serializes only point identifiers and replays before export',()=>{
  const file='ui-01234567-89ab-4def-89ab-0123456789ab.html'
  const input=plot(scatter+band)
  const html=withDownloads(render(input),file,{port:38500,key:'k'.repeat(64),chat:'a'.repeat(32)})
  const replay=html.slice(html.lastIndexOf(';(function chatDownload'),html.lastIndexOf('</script>'))
  const selected={textContent:'Observed · 2, 3',dataset:{iuiPointSelection:'0:2'}}
  const links=[],listeners=new Map(),exported=[]
  const dot={dataset:{iuiPoint:'0:2'},dispatchEvent(event){assert.equal(event.type,'click');selected.textContent='Observed · 2, 3'}}
  const region={querySelector:()=>selected,querySelectorAll:()=>[dot]}
  const bar={addEventListener:(ev,f)=>listeners.set(ev,f),querySelectorAll:()=>['PNG','SVG'].map(textContent=>({
    textContent,replaceWith:el=>links.push(el),click:()=>exported.push([textContent,selected.textContent])
  }))}
  const root={classList:{add(){}},style:{}}
  const document={
    documentElement:{lang:'en'},body:{prepend(){}},
    createElement:()=>({style:{}}),
    querySelector:s=>s==='.iui-export'?bar:root,
    querySelectorAll:s=>s.includes('.point-detail')?[region]:[]
  }
  runInNewContext(replay,{document,innerWidth:420,window:{self:1,top:2}})
  listeners.get('click')()
  assert.deepEqual(JSON.parse(decodeURIComponent(links[0].href.split('#')[1])),[420,[],[],[[0,'0:2']]])
  assert(!links[0].href.includes('Observed'))
  for(const {href} of links){
    const url=new URL(href)
    selected.textContent=''
    runInNewContext(replay,{document,window:{self:1,top:1},location:url,
      MouseEvent:class{constructor(type){this.type=type}},requestAnimationFrame:cb=>cb()})
  }
  assert.deepEqual(exported,[['PNG','Observed · 2, 3'],['SVG','Observed · 2, 3']])
})
