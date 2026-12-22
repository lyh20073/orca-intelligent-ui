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
  return {save:values=>writeFileSync(join(dir,'answer-preferences.json'),JSON.stringify(values)),
    run:(input,...flags)=>spawnSync(process.execPath,['intelligent-ui/scripts/render.mjs',...flags],{env,input,encoding:'utf8',windowsHide:true})}
}
test('answer settings independently gate the agent guidance and program, with manual overrides',t=>{
  const {save,run}=fixture(t)
  for(const organizeAnswers of [true,false])for(const answerOutline of [true,false]){
    save({organizeAnswers,answerOutline})
    const policy=JSON.parse(run('','--policy').stdout)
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
