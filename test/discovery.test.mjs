import test from 'node:test'
import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import {mkdtempSync,rmSync,readFileSync,writeFileSync,existsSync,mkdirSync,readdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {buildCatalog} from '../plugin/catalog.mjs'

const engine='./intelligent-ui/scripts/render.mjs'
function fixture(t){
  const home=mkdtempSync(join(tmpdir(),'iui-discovery-'))
  t.after(()=>rmSync(home,{recursive:true,force:true}))
  const env={...process.env,HOME:home,USERPROFILE:home,ORCA_CHAT_SCRATCH_DIR:home,IUI_EMBEDDING:'off'}
  delete env.ORCA_USER_DATA_PATH
  const run=(args,input)=>execFileSync(process.execPath,args,{input,env,encoding:'utf8',stdio:'pipe',windowsHide:true}).trim()
  return {home,run,cli:(args,input)=>JSON.parse(run([engine,...args],input))}
}

test('each built-in has a verified profile, static bounds do not accept external state',t=>{
  const {cli,run}=fixture(t)
  const rows=buildCatalog()
  assert.equal(rows.length,44)
  for(const {discovery:d} of rows){
    for(const key of ['purpose','concepts','contexts','limits','layout','input','changes','avoid','pairs'])assert(d[key])
    assert(rows.some(x=>x.id===d.pairs))
  }
  run(['--input-type=module','-'],`
    import {list,recommend} from './intelligent-ui/engine/library.mjs'
    import assert from 'node:assert/strict'
    for(const item of list('',Infinity,'basic')){
      const {choices}=await recommend({query:item.example.use,offline:true})
      assert.equal(choices[0].use,item.example.use)
      assert(choices.length>=2&&choices.length<=3)
    }`)
  assert.equal(cli(['--list','滑动窗口 重叠'])[0].example.use,'interval-relation')
  const ask=(...args)=>cli(['--recommend',...args])
  assert.equal(ask('滑动窗口','--control','Slider').hits[0].use,'interval-relation')
  assert.deepEqual(ask('interval-relation','--bind','step').hits,[])
  assert.deepEqual(ask('interval-relation','--exclude','不等宽').hits,[])
  assert.equal(ask('metric','--bind','amount').action,'reuse')
  assert.equal(ask('metric+scatter').action,'compose')
  assert.equal(ask('metric+scatter').choices.length,2)
  const windows=ask('滑动窗口','--control','Slider')
  assert.deepEqual(windows.choices.map(c=>c.layout),['双排同尺度','去向连线'])
  assert.equal(ask('metric+zzyyxx').action,'extend')
  assert.equal(ask('zzyyxx').action,'create')
  assert.deepEqual([...new Set(rows.map(r=>r.category))].sort(),['general','tracking','workspace'])
  for(const args of [['zzyyxx'],['metric'],['滑动窗口'],['排布','--control','Impossible'],['对比'],['依赖'],['时间'],['数值']]){
    const {choices,hits}=ask(...args)
    assert(choices.length>=2&&choices.length<=3)
    assert.equal(new Set(choices.map(c=>c.layout)).size,choices.length)
    assert(choices.some(c=>c.kind==='draw'))
    for(const entry of choices){
      if(entry.kind==='template')assert(hits.some(h=>h.use===entry.use))
      else assert(!entry.use&&entry.build&&entry.when)
    }
  }
  assert(!ask('不等宽的区间').hits.some(x=>x.use==='interval-relation'))
  assert.throws(()=>ask('metric','--bind'))
  assert.throws(()=>ask('metric','--url','https://invalid.example'))
})

test('preflight is read-only, old files are not rewritten, duplicate and review paths preserve user work',t=>{
  const {home,run,cli}=fixture(t)
  const dir=join(home,'.agents','intelligent-ui','components')
  const src='<UI title="Sample" purpose="移动" concepts="装箱" layout="双排" input="数值" changes="顺延" avoid="多页" pairs="metric"><Param name="cap" value={4}/><Metric label="A" value={cap}/></UI>'
  assert.equal(cli(['--check-design','bins','-','--offline'],src).status,'candidate')
  assert(!existsSync(dir))
  assert.throws(()=>cli(['--check-design','bins'],'<UI title="A" layout="https://not-allowed"><Param name="k" value={1}/></UI>'))
  assert.equal(cli(['--save-designed','bins'],src).status,'saved')
  assert.equal(cli(['--check-design','other'],src).use,'bins')
  assert.equal(cli(['--check-design','copy'],src.replace('Sample','Another')).hits[0].use,'bins')
  const file=join(dir,'bins.jsx')
  const raw=readFileSync(file,'utf8')
  assert(!raw.includes('purpose='))
  const old=join(dir,'old.jsx')
  writeFileSync(old,raw.replace('Sample','装填顺延'))
  const oldInfo=cli(['--list','old'])[0].discovery
  assert.equal(oldInfo.contexts,null)
  assert.deepEqual(oldInfo.declared,[])
  assert.equal(readFileSync(old,'utf8'),raw.replace('Sample','装填顺延'))
  assert.equal(cli(['--similar','old']).hits[0].use,'bins')
  const draft='~~~ui\n<UI title="Test"><Use id="bins"/><Use id="personal:bins"/></UI>\n~~~\n'
  const reply=[engine,'--reply','--compact']
  run(reply,draft)
  reply.push('--record-reuse')
  assert.throws(()=>run(reply,draft+'~~~ui\n<UI>\n~~~\n'))
  assert(cli(['--review']).every(x=>!x.count))
  for(let i=0;i<3;i++)run(reply,draft)
  const [row]=cli(['--review'])
  assert.equal(row.count,3)
  assert(row.review)
  assert(row.missing.includes('limits'))
  writeFileSync(file,raw.replace('Sample','Revised'))
  assert(cli(['--review']).every(x=>!x.count))
  assert.equal(cli(['--list','bins'])[0].discovery.avoid,null)
})

test('loopback embeddings use a document-only cache with invalidation, strict filters and safe fallback',t=>{
  const {home,run}=fixture(t)
  const dir=join(home,'.agents','intelligent-ui','components')
  mkdirSync(dir,{recursive:true})
  writeFileSync(join(dir,'legacy.jsx'),'<UI title="HiddenTitle"><Param name="n" value="PrivateValue"/><Text>HiddenBody</Text></UI>')
  run(['--input-type=module','-'],`
    import assert from 'node:assert/strict'
    import {recommend} from './intelligent-ui/engine/library.mjs'
    delete process.env.IUI_EMBEDDING
    let revision='a',batch=0
    const query='unseenconcept'
    global.fetch=async(url,opt)=>{
      assert(url.startsWith('http://127.0.0.1:11434/api/'))
      assert.equal(opt.redirect,'error')
      if(url.endsWith('/tags'))return Response.json({models:[{name:'qwen3-embedding:0.6b',digest:revision.repeat(64)}]})
      const {input}=JSON.parse(opt.body)
      assert(!/HiddenTitle|PrivateValue|HiddenBody/.test(opt.body))
      batch+=input.length
      return Response.json({embeddings:input.map(s=>{
        const v=Array(1024).fill(0)
        v[s===query||s.includes('滑动窗口')?0:1]=1
        return v
      })})
    }
    const first=await recommend({query})
    assert.equal(first.hits[0].use,'interval-relation')
    assert.equal(first.hits[0].cosine,1)
    assert.equal(batch,46)
    batch=0
    assert.equal((await recommend({query})).cacheHits,45)
    assert.equal(batch,1)
    revision='b'
    assert.equal((await recommend({query})).cacheHits,0)
    assert.equal((await recommend({query,control:'Choice'})).hits.length,0)
    assert.equal((await recommend({query:'task-tracker'},{singleTaskTracker:false})).hits.some(h=>h.use==='task-tracker'),false)
    global.fetch=async()=>Response.json({embeddings:[[NaN]]})
    assert.equal((await recommend({query:'滑动窗口'})).engine,'offline')
    global.fetch=async()=>{throw Error('down')}
    assert.equal((await recommend({query:'滑动窗口'})).hits[0].use,'interval-relation')
  `)
  const folder=join(dir,'..','discovery-v1')
  for(const file of readdirSync(folder)){
    assert.match(file,/^vec-[a-f0-9]{64}$/)
    assert.doesNotMatch(readFileSync(join(folder,file),'utf8'),/unseenconcept|Hidden|Private/)
  }
})
