// Host-side only. No server URL, paths or model identifiers are supplied by a tool call.
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {lstatSync,mkdirSync,readFileSync,writeFileSync,appendFileSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {dir,normalize} from './component-files.mjs'

const hash=s=>createHash('sha256').update(s).digest('hex')
const base=dirname(dir)
function localFile(name,write=false){
  const root=join(base,'discovery-v1')
  for(const part of [base,root]){
    if(write)mkdirSync(part,{recursive:true,mode:0o700})
    if(!lstatSync(part,{throwIfNoEntry:false})?.isDirectory())return
  }
  const file=join(root,name)
  const stat=lstatSync(file,{throwIfNoEntry:false})
  if(stat&&(!stat.isFile()||stat.nlink!==1))return
  return {file,stat}
}

// Only count distinct, successfully compiled personal templates per delivered figure.
// Each byte represents one reuse. No names, times, chat IDs or arguments are logged.
const key=source=>'uses-'+hash(normalize(source))
export function recordReuse(sources){
  for(const name of new Set(sources.map(key))){
    try{
      const entry=localFile(name,true)
      if(entry&&(!entry.stat||entry.stat.size<1000000))appendFileSync(entry.file,'+', {mode:0o600})
    }catch{ /* Optional bookkeeping must never suppress a figure. */ }
  }
}
export function reuseCount(source){
  try{return localFile(key(source))?.stat?.size??0}catch{return 0}
}

const model='qwen3-embedding:0.6b'
const valid=v=>Array.isArray(v)&&v.length===1024&&v.every(Number.isFinite)&&Math.abs(Math.hypot(...v)-1)<0.02
function cached(id){
  try{
    const entry=localFile(id)
    if(entry?.stat?.size<=32768){
      const value=JSON.parse(readFileSync(entry.file,'utf8'))
      if(valid(value))return value
    }
  }catch{ /* A miss is safe, even after an interrupted write. */ }
}
async function vectors(query,docs){
  const signal=AbortSignal.timeout(15000)
  async function request(path,input){
    const response=await fetch('http://127.0.0.1:11434/api/'+path,{
      signal,redirect:'error',...(input&&{method:'POST',headers:{'content-type':'application/json'},
        body:JSON.stringify({model,input,truncate:false})})
    })
    if(!response.ok)throw Error('Local embedding unavailable')
    return response.json()
  }
  const installed=(await request('tags')).models.find(m=>m.name===model)
  if(!installed||!/^[a-f0-9]{64}$/.test(installed.digest))return
  const keys=docs.map(doc=>'vec-'+hash(installed.digest+'\n'+doc))
  const values=keys.map(cached)
  const missing=docs.flatMap((_,i)=>values[i]?[]:[i])
  // Never cache the query. A changed description or model automatically invalidates a vector.
  const input=[query,...missing.map(i=>docs[i])]
  const result=[]
  for(let i=0;i<input.length;i+=24){
    const batch=input.slice(i,i+24)
    const {embeddings}=await request('embed',batch)
    assert(Array.isArray(embeddings)&&embeddings.length===batch.length&&embeddings.every(valid))
    result.push(...embeddings)
  }
  for(const [j,i] of missing.entries()){
    values[i]=result[j+1]
    try{
      const entry=localFile(keys[i],true)
      if(entry&&!entry.stat)writeFileSync(entry.file,JSON.stringify(values[i]),{mode:0o600,flag:'wx'})
    }catch{ /* Read-only homes and concurrent writers can use memory only. */ }
  }
  return {hits:docs.length-missing.length,scores:values.map(v=>v.reduce((sum,x,i)=>sum+x*result[0][i],0))}
}

// Only controlled descriptors go to the loopback model. A legacy title may
// contain arbitrary data, so it can match locally but is never embedded.
function document(row){
  const d=row.discovery
  return [row.tier==='basic'||d.purpose!==row.title?d.purpose:null,
    d.concepts,d.contexts,d.layout,d.input,d.changes,...d.related].filter(Boolean).join(' ').replaceAll('|',' ')
}
function words(text){
  const parts=text.toLowerCase().match(/[\p{Script=Han}]+|[\p{L}\p{N}]+/gu)??[]
  return [...new Set(parts.flatMap(p=>/^\p{Script=Han}/u.test(p)&&p.length>2?
    Array.from({length:p.length-1},(_,i)=>p.slice(i,i+2)):[p]))]
}
const has=(s,v)=>s?.toLowerCase().includes(v.toLowerCase())
const filters={
  control:(d,v)=>d.controls.includes(v),
  bind:(d,v)=>v==='*'?d.bindings.length>0:d.bindings.includes(v),
  input:(d,v)=>has(d.input,v),
  layout:(d,v)=>has(d.layout,v),
  change:(d,v)=>has(d.changes,v),
  exclude:(d,v)=>!has(d.avoid,v)&&!has(d.limits,v)
}
export const recommendationSchema=Object.fromEntries(Object.keys(filters).map(k=>[k,{type:'string',minLength:1,maxLength:72}]))
export function parseOptions(args){
  const options={query:args[0]}
  for(let i=1;i<args.length;i++){
    if(args[i]==='--offline'){options.offline=true;continue}
    const key=args[i].slice(2)
    assert(args[i].startsWith('--')&&Object.hasOwn(filters,key)&&!Object.hasOwn(options,key),'Unknown or duplicate filter')
    options[key]=args[++i]
  }
  return options
}

// These are drawing strategies, not storage categories. One query may
// suggest several directions. Never turn a sketch into a fictitious use ID.
const sketches=[
  [/位置|排布|装填|装箱|映射|顺延|跨排|分页|另起一页|空隙|覆盖|区间|窗口|错开|重叠|placement|packing|interval|window|overlap|spillover/i,
    ['双排同尺度','Band + Diagram','对齐刻度，堆叠前后两排，标出新增与挤出的格子'],
    ['去向连线','Metric/Badge + Diagram','保留编号，从来源连到实际落点，直接标出结果']],
  [/路径|依赖|连接|关系|交接|传播|流向|拓扑|路由|节点|经过|route|flow|network|dependency|graph/i,
    ['路径追踪','Graph + Badge','静态高亮关键路径，标出中断处与判词'],
    ['依赖矩阵','Diagram + Grid','行列使用同一组编号，分别标明有向连接和空位']],
  [/时间|阶段|进度|过程|步骤|先后|次序|顺序|演变|时段|timeline|step|time|sequence/i,
    ['并行时间轴','Timeline + Legend','统一起点和单位，对照先后或并发'],
    ['双态同屏并排','Grid + Diagram','对齐前后两态，标明发生变化的步骤与结果']],
  [/数值|数[量据]|分布|相关|比例|趋势|采样|测量|温度|误差|统计|scatter|heatmap|ratio|value|trend/i,
    ['同轴观测','Plot + Legend','保留原始样本和单位，比较分布或趋势'],
    ['分组对照','Band target + Metric','按同一尺度并排对照各组，标出阈值和关键差值']],
  [/./s,
    ['同屏对照','Grid + Box','固定参照物，并排展示两种状态，标出关键差异'],
    ['整体与局部','Metric/Badge + Diagram','首屏直接显示答案，突出关键位置并配结论卡']]
]
function alternatives(query,hits){
  const choices=[],seen=new Set()
  for(const h of hits){
    const layout=h.discovery.layout
    if(!layout||seen.has(layout))continue
    seen.add(layout)
    choices.push({kind:'template',use:h.use,layout})
    if(choices.length===2)break
  }
  const focus=hits[0]?.discovery.concepts||''
  const route=sketches.find(([pattern])=>pattern.test(query))
  const styles=route!==sketches.at(-1)?route:sketches.find(([pattern])=>pattern.test(focus||query))
  for(const [layout,build,when] of styles.slice(1)){
    if(choices.length>=3)break
    if(!seen.has(layout))choices.push({kind:'draw',layout,build,when})
  }
  return choices
}

export async function rank(rows,query,options={},similar){
  const {offline=false,...conditions}=options
  assert(typeof offline==='boolean'&&Object.entries(conditions).every(([k,v])=>Object.hasOwn(filters,k)&&
    typeof v==='string'&&v.trim()&&v.length<=72),'Invalid discovery filters')
  const candidates=rows.filter(r=>r!==similar&&r.discovery&&Object.entries(conditions).every(([k,v])=>filters[k](r.discovery,v)))
  const exact=!similar&&rows.find(r=>r.example.use===query)
  const docs=candidates.map(document)
  let vector
  if(!exact&&candidates.length&&!offline&&process.env.IUI_EMBEDDING!=='off'&&
     (similar||/^[\p{L}\p{N}\s?？.,，。、-]+$/u.test(query)&&!/\d{6}|password|secret|token|api.?key|密钥|密码|手机号|身份证/i.test(query))){
    try{vector=await vectors(similar?document(similar):query,docs)}catch{ /* Offline fallback. */ }
  }
  const tokens=words(query).filter(t=>!['the','of','and','how','to','a','in','is','for','are','on'].includes(t))
  const hits=[]
  for(const [i,r] of candidates.entries()){
    const d=r.discovery,use=r.example.use
    if(exact&&r!==exact)continue
    if(!similar&&d.avoid?.split('|').some(phrase=>has(query,phrase)))continue
    const fields=[use,r.title,r.keywords,...Object.keys(r.example.params),docs[i]].filter(Boolean)
    const direct=fields.some(field=>has(field,query))
    const count=tokens.filter(t=>fields.some(f=>has(f,t))).length
    const lexical=direct?1:count/Math.max(tokens.length,1)
    const cosine=vector?.scores[i]??0
    // This model can rank a paraphrase with no common words. The cutoff
    // is a recall heuristic, not a probability or a guarantee of suitability.
    if(!direct&&(count<2||lexical<0.25)&&cosine<0.49)continue
    const score=exact?1:vector?0.38*lexical+0.62*Math.max(0,cosine):lexical
    hits.push({use,title:r.title,score:+score.toFixed(3),lexical:+lexical.toFixed(3),
      ...(vector&&{cosine:+cosine.toFixed(3)}),discovery:d})
  }
  hits.sort((a,b)=>b.score-a.score||a.use.localeCompare(b.use,'en'))
  // Keep weak semantic leads out of the shortlist when a much stronger match exists.
  const shortlist=hits.filter(h=>h.score>=hits[0].score*0.69).slice(0,5)
  return {choices:alternatives(query,shortlist),engine:vector?model:'offline',cacheHits:vector?.hits??0,
    action:!hits.length?'create':!similar&&(exact||hits[0].lexical===1&&hits[0].discovery.limits)?'reuse':'adapt',hits:shortlist}
}
