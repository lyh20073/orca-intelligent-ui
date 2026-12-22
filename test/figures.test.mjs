import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {copyFileSync,mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs'
import {compile} from '../intelligent-ui/engine/compiler.mjs'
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
