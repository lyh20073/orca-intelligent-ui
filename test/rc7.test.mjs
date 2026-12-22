import test from 'node:test'
import assert from 'node:assert/strict'
import {spawnSync} from 'node:child_process'
import {mkdtempSync,readFileSync,rmSync,mkdirSync,writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {load} from '../intelligent-ui/engine/library.mjs'
import {compile} from '../intelligent-ui/engine/compiler.mjs'
import {applyState} from '../intelligent-ui/scripts/figure.mjs'
import {splitReply,guidedOutline} from '../intelligent-ui/engine/reply.mjs'

const block='~~~ui\n<UI title="Body"><Text>OK</Text></UI>\n~~~\n'
const draft='## 1. Scope\n~~~js\n## Ignore\n~~~\n## Causes\n'+block+'## Risks\n'
function fixture(t){
  const home=mkdtempSync(join(tmpdir(),'iui-policy-'))
  t.after(()=>rmSync(home,{recursive:true,force:true}))
  const dir=join(home,'.agents','intelligent-ui')
  mkdirSync(dir,{recursive:true})
  const env={...process.env,HOME:home,USERPROFILE:home,ORCA_CHAT_SCRATCH_DIR:home}
  delete env.ORCA_USER_DATA_PATH
  return {home,env,save:values=>writeFileSync(join(dir,'answer-preferences.json'),JSON.stringify(values)),
    run:(input,...flags)=>spawnSync(process.execPath,['intelligent-ui/scripts/render.mjs',...flags],{env,input,encoding:'utf8',windowsHide:true})}
}
test('answer settings independently gate the agent guidance and program, with manual overrides',t=>{
  const {save,run}=fixture(t)
  for(const organizeAnswers of [true,false])for(const answerOutline of [true,false])for(const designFirst of [true,false]){
    save({organizeAnswers,answerOutline,designFirst})
    const policy=JSON.parse(run('','--policy').stdout)
    assert.equal(policy.designFirst,designFirst)
    assert.equal(policy.instructions.includes('--save-designed'),designFirst)
    assert.equal(policy.instructions.includes('group by'),organizeAnswers)
    assert.equal(policy.instructions.includes('outline'),answerOutline)
    const out=run(draft,'--reply','--compact','--guided')
    assert.equal(out.status,0,out.stderr)
    assert.equal(out.stdout.includes('Answer outline'),answerOutline)
    assert.equal(out.stdout.match(/::orca-visual/g).length,answerOutline?2:1)
    assert.match(out.stdout,/Body/)
  }
  assert.equal(run('{"use":"outline"}').status,0)
  save({answerOutline:'yes'})
  assert.equal(JSON.parse(run('','--policy').stdout).instructions,'')
})
test('outlines exclude fenced code and skip short or repeated outlines',()=>{
  const headings=[]
  const parts=splitReply(draft,headings)
  assert.deepEqual(headings,['Scope','Causes','Risks'])
  const spec=JSON.parse(guidedOutline(headings,parts))
  assert.equal(spec.params.s3,'3 · Risks')
  assert(!guidedOutline(headings,['',JSON.stringify({params:{},edit:'x'}),'']))
  assert(!guidedOutline(headings.slice(0,2),parts))
  assert(!guidedOutline(headings,['',JSON.stringify(spec),'']))
})
test('second batch uses global retry numbers',t=>{
  const {run}=fixture(t)
  const r=run(block+block,'--reply','--compact','--offset','8','--only','10','--updates')
  assert.equal(r.status,0,r.stderr)
  assert.deepEqual(JSON.parse(r.stdout).map(x=>x.figure),[10])
  assert.notEqual(run(block,'--reply','--compact','--offset','8','--only','1').status,0)
})
test('met prerequisites do not block, invalid and incomplete state cannot imply a decision',()=>{
  const params=JSON.parse(readFileSync('test/fixtures/relations.json','utf8'))
  const data=JSON.parse(params.relations)
  const build=()=>compile(load('basic:workspace-decision-backlog'),{...params,relations:JSON.stringify(data)})
  data.links[1].state='met'
  const page=build()
  assert.equal(page.controls.selected.ids[1],'scope')
  applyState(page,{selected:'scope','$edge:selected':'scope>send'})
  assert.throws(()=>applyState(build(),{selected:'scope','$edge:selected':'approval>send'}),/Invalid state/)
  assert.throws(()=>compile(load('basic:workspace-decision-backlog'),{...params,relations:JSON.stringify(data),waitingCount:3}),/waitingCount/)
  data.links[1].state='unknown'
  assert(JSON.stringify(build().ui).includes('"complete":false'))
  data.links[1].state='verified'
  assert.throws(build,/relations.state/)
  for(const l of data.links)delete l.state
  assert(JSON.stringify(build().ui).includes('"complete":false'))
})

test('design-first saves one personal component at a time, composes both libraries and respects opt-out',t=>{
  const {run,save,home}=fixture(t)
  const part='<UI title="Indicator"><Param name="v" value={2}/><Metric label="Count" value={v}/></UI>'
  save({organizeAnswers:false,answerOutline:false})
  assert.equal(JSON.parse(run('','--policy').stdout).designFirst,true)
  for(const value of ['Fictional Project Willow meeting 27','2026-12-23','项目甲客户','1234567']){
    const rejected=run(part.replace('{2}',JSON.stringify(value)),'--save-designed','private-example')
    assert.notEqual(rejected.status,0)
    assert.match(rejected.stderr,/Automatic save skipped/)
  }
  assert(!run('','--list').stdout.includes('private-example'))
  const first=run(part,'--save-designed','indicator')
  assert.equal(first.status,0,first.stderr)
  assert.equal(JSON.parse(first.stdout).tier,'advanced')
  assert.equal(JSON.parse(run(part,'--save-designed','again').stdout).use,'indicator')
  const group='<UI title="Pair"><Param name="num" value={3}/><Row><Use id="indicator" v={num}/><Use id="basic:metric"/></Row></UI>'
  const pair=run(group,'--save-designed','pair-card')
  assert.equal(pair.status,0,pair.stderr)
  const both=JSON.parse(run('','--list').stdout)
  assert(both.some(x=>x.use==='pair-card')&&both.some(x=>x.use==='metric'))
  const draft='<UI title="Combined"><Use id="personal:pair-card" num={5}/></UI>'
  const rendered=run(draft)
  assert.equal(rendered.status,0,rendered.stderr)
  save({organizeAnswers:true,answerOutline:true,designFirst:false})
  assert.notEqual(run(part,'--save-designed','off').status,0)
  assert.equal(run(draft).status,0)
  assert.equal(run(part,'--save','explicit').status,0)
  const dir=join(home,'.agents','intelligent-ui','components')
  writeFileSync(join(dir,'loop.jsx'),'<UI title="Loop"><Use id="loop"/></UI>')
  assert.match(run('<UI title="Test"><Use id="loop"/></UI>').stderr,/Circular/)
  assert.notEqual(run('<UI title="Test"><Use id="personal:../file"/></UI>').status,0)
  assert.notEqual(run('<UI title="Test">'+'<Use id="pair-card"/>'.repeat(6)+'</UI>').status,0)
})
