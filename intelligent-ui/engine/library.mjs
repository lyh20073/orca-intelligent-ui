import {linkSync,unlinkSync,lstatSync,mkdirSync,readFileSync,writeFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {createHash} from 'node:crypto'
import {compile,render} from './compiler.mjs'
import {dir,basic,normalize,original,checkDir,pathFor,entries,read,aliases,load,componentSource} from './component-files.mjs'
export {aliases,load}

export const keywords={
  pipeline:'架构 泳道 管线 路由 数据流 pipeline architecture stages routes',
  outline:'结构 导览 目录 章节 回答 overview agenda sections',
  'detail-list':'折叠 明细 依据 证据 展开 details evidence disclosure',
  stepper:'步骤 分步 演示 推导 step by step walkthrough',
  'annotated-diagram':'标注 示意图 编号 注释 callout annotations',
  'dependency-matrix':'前置 受阻 依赖矩阵 条件 prerequisite blockers matrix',
  heatmap:'热力图 矩阵 扫描 matrix heat map grid',
  scatter:'散点 分布 观测 scatter points observations',
  'error-band':'置信区间 误差带 不确定性 errorband confidence interval uncertainty',
  timeline:'时间轴 并行 事件 区间 milestone schedule timeline',
  'task-tracker':'任务 追踪 进度 机器人 代理 状态 待办 task tracker agent bot status update',
  'team-tracker':'团队 多机器人 协作 任务 汇总 成员 team tracker fleet bots status summary',
  checklist:'清单 勾选 待办 核对 进度 tasks',tabs:'分类 标签页 切换 browse categories',comparison:'对照 对比 比较 差异 变化 差值 compare diff',
  progress:'进度 评分 量表 条形图 分段 连续 占比',entry:'列表 详情 说明 卡片',hub:'节点 关系图 中心 辐射',layers:'拓扑 层级 分支 汇集 树形',
  stars:'推荐 评分 星级',steps:'阶段 时间线 顺序 流程',matrix:'矩阵 叠层 张量 网格',plane:'坐标 拖动 二维 选取',interval:'位置 偏移 单段',
  'interval-relation':'滑窗 重叠 步长 间隙 覆盖 window overlap','ratio-product':'面积 占比 矩形 area',
  'workspace-checkup':'工作区 总览 检查 体检 理解 优化 show me my workspace checkup overview',
  'workspace-workflow-hierarchy':'协作 层级 汇报 委派 审批 交接 workflow hierarchy owner intent delegation approval',
  'workspace-context-audit':'指令 上下文 审计 规则 冲突 重复 加载 生效 context audit markdown rules precedence collision',
  'workspace-dependency-map':'依赖 影响 移除 共享 下游 dependency map impact shared breaks',
  'workspace-permission-map':'权限 边界 读取 写入 发布 消费 外发 permission map read write publish spend external',
  'workspace-completion-evidence':'完成 证据 验收 测试 部署 确认 completion evidence done verified user proof',
  'workspace-run-diff':'上次 成功 对照 差异 变化 排查 run diff last good changed comparison',
  'workspace-resource-monitor':'资源 监控 磁盘 内存 缓存 进程 resource monitor disk memory cpu cache',
  'workspace-automation-timeline':'自动化 排程 时间轴 夜间 重叠 时区 automation timeline schedule overnight overlap timezone',
  'workspace-work-history':'工作 历史 工时 活动 覆盖 返工 work history time week activity coverage rework',
  'workspace-handoff-delays':'交接 等待 队列 瓶颈 卡顿 耗时 handoff delays stall queue pickup confirmation',
  'workspace-cost-usage':'模型 额度 成本 费用 估算 限额 cost model usage allowance pool charges estimates',
  'workspace-decision-backlog':'决策 积压 等待 阻塞 解锁 审批 decision backlog waiting unblock downstream',
  'workspace-cleanup':'清理 候选 分支 重复 闲置 保留 workspace cleanup abandoned branches duplicate idle preserve'}
export function reuse(id,params,trackerPreferences) {
  return render(load(id),params,trackerPreferences)
}
// Expand only descriptive terms. A parameter like "capacity" alone does not imply packing.
const relatedTerms=[
  [/顺延|装填|装箱|分页|溢出|跨排|\b(?:spillover|packing|pagination|overflow)\b/,'顺延 装填 容量 排布 分页 装箱 跨排 溢出 页满 换页 换行 移到下一行 物品超过一排的容量时把剩余物品放到下一排 前面插入元素使后续位置后移 spillover packing pagination overflow'],
  [/映射|重排|置换|去向|\b(?:mapping|permutation|reorder)\b/,'映射 重排 置换 来源 去向 排列 mapping permutation reorder placement'],
  [/传播|扩散|波前|\b(?:propagation|diffusion|wavefront)\b/,'传播 扩散 波前 波及范围 propagation diffusion wavefront'],
  [/滑窗|滑动窗口|重叠|\b(?:sliding window|overlap)\b/,'滑窗 滑动窗口 重叠 边界 覆盖 sliding window overlap boundary coverage'],
  [/连通|拓扑|换乘|接点|\b(?:connectivity|topology|junction)\b/,'连通性 拓扑 换乘 接点 路径 connectivity topology junction transfer'],
  [/反馈|回路|闭环|\b(?:feedback|closed loop)\b/,'反馈 回路 闭环 feedback closed loop'],
  [/瓶颈|积压|排队|队列|\b(?:bottleneck|backlog|queue|queuing)\b/,'瓶颈 排队 队列 积压 吞吐 bottleneck queue backlog throughput']
]
// Keep search hints out of executable inputs, exports and older clients' JSX parsers.
const hintKeys=['purpose','concepts','contexts','limits','layout','input','changes','avoid','pairs']
const hintFile=(file,source)=>file+'.'+createHash('sha256').update(normalize(source)).digest('hex')+'.json'
function checkHints(info){
  assert(info && typeof info==='object' && !Array.isArray(info),'Invalid discovery hints')
  for(const [key,value] of Object.entries(info)){
    assert(hintKeys.includes(key) && typeof value==='string' && value.length<=72 &&
      value.split('|').every(part=>/^[\p{L}\p{N}][\p{L}\p{N} -]*$/u.test(part.trim())) &&
      !/(?:\d{6}|\d{4}-\d{1,2}-\d{1,2}|[a-z0-9-]{32}|password|secret|token|api[ -]?key|密钥|密码|口令|身份证|客户|手机号|(?:project|meeting|customer|client|会议)\s)/i.test(value),
      'Use short generic discovery terms separated by |')
  }
  return info
}
function readHints(file,source){
  try{
    const path=hintFile(file,source)
    const stat=lstatSync(path,{throwIfNoEntry:false})
    if(stat?.isFile() && stat.size<=2048)return checkHints(JSON.parse(readFileSync(path,'utf8')))
  }catch{ /* Bad optional hints must not hide a valid template. */ }
  return {}
}
// Probe the same compiler rules that a parent <Use> will encounter. A
// slider inside a child does not imply a writable binding in its parent.
export function describe(id,ui,source,defaults,hints,preferences,bundled=false){
  const {title}=ui.p
  const {purpose,concepts,contexts}=hints
  const description=[id,title,purpose,concepts,contexts].join(' ').toLowerCase().replaceAll('-',' ')
  const related=bundled?[]:relatedTerms.filter(([pattern])=>pattern.test(description)).map(([,terms])=>terms)
  const controls=new Set(),view=new Set()
  function visit(node){
    if(['Choice','Slider','Toggle','Button','Tabs','Checklist','Plane','Fold','Reset'].includes(node.tag))controls.add(node.tag)
    if(['Diagram','Plot','Graph','Band','Network','Comparison','Matrix','Metric','Table','Heatmap','Timeline','Steps','Plane','TaskTracker','Flow','Sequence','Text'].includes(node.tag))view.add(node.tag)
    if(node.page)visit(node.page.ui)
    for(const child of node.children??[])if(child?.tag)visit(child)
  }
  visit(ui)
  const bindings=[]
  for(const [key,value] of Object.entries(defaults)){
    if(typeof value!=='number')continue
    try{
      compile(source,{},true,undefined,{[key]:true},preferences)
      bindings.push(key)
    }catch{ /* Static-only arguments, e.g. initial state and bounds. */ }
  }
  const types=[...new Set(Object.values(defaults).map(v=>typeof v))]
  return {purpose:title,concepts:related.map(t=>t.split(' ')[0]).join('|')||null,contexts:null,
    layout:[...view].slice(0,6).join('|')||null,input:types.join('|')||null,
    changes:null,limits:null,avoid:null,pairs:null,...hints,
    controls:[...controls],bindings,related,declared:Object.keys(hints).sort()}
}
function discover(id,ui,source,defaults,preferences){
  return describe(id,ui,source,defaults,readHints(pathFor(id),source),preferences)
}
const categories=['general','tracking','workspace']
function readCatalog(){
  try{
    const rows=JSON.parse(readFileSync(new URL('./catalog.json',import.meta.url),'utf8'))
    assert(Array.isArray(rows) && rows.length && rows.every(row=>
      typeof row?.id==='string' && row.id && typeof row.title==='string' && row.title &&
      categories.includes(row.category) && Array.isArray(row.requires) &&
      row.discovery && typeof row.discovery.purpose==='string' &&
      ['controls','bindings','related','declared'].every(k=>Array.isArray(row.discovery[k])&&row.discovery[k].every(v=>typeof v==='string')) &&
      hintKeys.every(key=>row.discovery[key]==null||typeof row.discovery[key]==='string') &&
      row.params && typeof row.params==='object' && !Array.isArray(row.params)))
    return rows
  }catch{
    throw Error('Built-in catalog missing or invalid. Reinstall Intelligent UI. 内置组件目录缺失或损坏，请重新安装 Intelligent UI。')
  }
}
let index
export function list(query='',limit=64,tier,trackerPreferences,category) {
  assert(!tier || tier==='basic' || tier==='advanced','Unknown tier')
  assert(!category || categories.includes(category),'Unknown category')
  index??=readCatalog()
  const matches=[],personal=new Set(entries())
  const key=query.trim().toLowerCase()
  const terms=[...new Set(key.split(/\s+/))]
  const bundled=key.startsWith('basic:')
  function add(tier,title,use,params,group,words='',discovery){
    const fields=[use,title,...Object.keys(params),words]
    if(discovery)fields.push(discovery.purpose,discovery.concepts,discovery.contexts,discovery.layout,discovery.input,discovery.changes,...discovery.controls,...discovery.related)
    const indexText=fields.filter(Boolean).join(' ').toLowerCase()
    if(terms.every(term=>indexText.includes(term)))
      matches.push({tier,title,...(group===undefined?{}:{category:group}),...(discovery&&{discovery}),example:{use,params:structuredClone(params)}})
  }
  for(const row of index){
    const {id,title,params,requires}=row
    let use=bundled?'basic:'+id:id
    if(personal.has(id)&&!bundled){
      use='basic:'+id
      try{
        if(normalize(read(id,basic))===normalize(read(id,dir))){
          personal.delete(id)
          use=id
        }
      }catch{ /* Invalid local files must not hide the bundled version. */ }
    }
    if(tier==='advanced'||category&&category!==row.category||requires.some(k=>[false,null].includes(trackerPreferences?.[k])))continue
    add('basic',title,use,params,row.category,row.keywords,structuredClone(row.discovery))
  }
  if(tier!=='basic'&&!category&&!bundled)for(const id of personal){
    try{
      const source=read(id,dir)
      if(original(id,source))continue
      const {ui,defaults}=compile(source,{},false,undefined,undefined,trackerPreferences)
      add('advanced',ui.p.title,id,defaults,undefined,'',discover(id,ui,source,defaults,trackerPreferences))
    }catch(error){
      if(error.code!=='TRACKER_PREFERENCE')console.error('Skipped invalid component',JSON.stringify(id))
    }
  }
  if(!tier&&!category&&!bundled)matches.sort((a,b)=>a.example.use.localeCompare(b.example.use,'en'))
  if(matches.length>limit)console.error('Showing '+limit+' of '+matches.length+'. Narrow the search with --list keyword.')
  return matches.slice(0,limit)
}

export function search({query='',tier,category,full=!!query.trim()}={},preferences){
  const items=list(query.trim(),Infinity,tier,preferences,category)
  const exact=items.find(x=>x.example.use===query.trim())
  return (exact?[exact]:items).map(({tier,title,example,discovery})=>full?
    {tier,title,example,...(discovery&&{discovery})}:{tier,title,use:example.use})
}
export function listArgs(args,preferences){
  const positional=[]
  let category,full
  for(let i=0;i<args.length;i++){
    if(args[i]==='--full')full=true
    else if(args[i]==='--category'){category=args[++i];assert(category,'Expected category')}
    else positional.push(args[i])
  }
  assert(positional.length<=2,'Expected --list [keyword] [basic|advanced] [--category general|tracking|workspace] [--full]')
  return search({query:positional[0],tier:positional[1],category,full},preferences)
}
export async function recommend({query,similar=false,category,tier,...options},preferences){
  assert(typeof query==='string'&&query.trim()&&query.length<=160&&typeof similar==='boolean','Use a short generic query')
  query=query.trim()
  const rows=list(query.startsWith('basic:')?'basic:':'',Infinity,tier,preferences,category)
  for(const row of rows)if(row.tier==='basic')row.keywords=keywords[row.example.use.replace(/^basic:/,'')]
  const {rank}=await import('./discovery.mjs')
  if(similar){
    const row=rows.find(r=>r.example.use===query)
    assert(row,'Unknown template')
    return rank(rows,[row.discovery.purpose,row.discovery.concepts,row.discovery.contexts].filter(Boolean).join(' '),options,row)
  }
  const parts=query.split('+').map(s=>s.trim())
  assert(parts.length<=3&&parts.every(Boolean),'Use up to three non-empty aspects')
  if(parts.length===1)return rank(rows,query,options)
  const groups=[]
  for(const part of parts)groups.push(await rank(rows,part,options))
  const found=groups.filter(g=>g.hits.length)
  // Group choices remain available for individual parts of a compound question.
  const choices=[
    {kind:'draw',layout:'同屏并排',build:'Grid + Use or Diagram',when:'统一编号或刻度，同时对照各部分'},
    {kind:'draw',layout:'共享焦点',build:'State + Choice + Show',when:'保留全貌，切换对象时联动各处细节'}
  ]
  return {choices,action:!found.length?'create':found.length<groups.length?'extend':
    new Set(found.map(g=>g.hits[0].use)).size>1?'compose':'adapt',groups}
}
export async function discoveryArgs(args,preferences){
  const {parseOptions,reuseCount}=await import('./discovery.mjs')
  if(args[0]==='--check-design'){
    const [_,id,file,flag]=args
    assert(id&&args.length<=4&&(!flag||flag==='--offline'),'Use --check-design id [generic.jsx] [--offline]')
    return checkDesign(id,readFileSync(!file||file==='-'?0:file,'utf8'),preferences,flag==='--offline')
  }
  if(args[0]==='--review'){
    assert(args.length===1)
    return list('',Infinity,'advanced',preferences).map(({example:{use},discovery})=>{
      const count=reuseCount(read(use,dir))
      return {use,count,review:count>=3,missing:hintKeys.filter(k=>!discovery.declared.includes(k))}
    }).sort((a,b)=>b.count-a.count)
  }
  return recommend({...parseOptions(args.slice(1)),similar:args[0]==='--similar'},preferences)
}
export async function checkDesign(id,source,preferences,offline=false){
  const draft=save(id,source,preferences,true,true)
  if(draft.status==='kept')return draft
  const {rank}=await import('./discovery.mjs')
  const result=await rank(list('',Infinity,undefined,preferences),draft.discovery.purpose,{offline},draft)
  return {status:'candidate',...result}
}
export function save(id,source,trackerPreferences,automatic=false,preview=false) {
  const file=pathFor(id)
  source=normalize(source)
  const hints={}
  const {ui,defaults}=compile(source,{},false,root=>{
    const attrs=root.openingElement.attributes
    for(let i=attrs.length-1;i>=0;i--){
      const attr=attrs[i],key=attr.name?.name
      if(!hintKeys.includes(key))continue
      assert(!Object.hasOwn(hints,key),'Duplicate discovery field')
      hints[key]=attr.value?.value
      source=source.slice(0,attr.start).trimEnd()+source.slice(attr.end)
      attrs.splice(i,1)
    }
    checkHints(hints)
  },undefined,trackerPreferences)
  assert(Object.keys(defaults).length,'Define reusable Param values first')
  if(automatic){
    // Heuristics cannot establish provenance. Reject contextual defaults rather than storing a reply.
    const generic=/^(?:[A-Z]|Item|Example|Sample|Title|Label|Value|Group|Step|Option|Start|End|示例|项目|标题|标签|数值|步骤|选项|起点|终点)(?: ?[A-Z0-9])?$/i
    const safe=v=>typeof v==='boolean'||(typeof v==='number'&&Math.abs(v)<=1000)||
      (typeof v==='string'&&v.split('|').every(x=>generic.test(x.trim())))
    assert(Object.values(defaults).every(safe)&&
      !/(?:[a-f0-9]{8}-[a-f0-9]{4}-|\d{6,}|\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|[A-Za-z0-9_-]{32,}|(?:^|[\s"'=])(?:~?\/(?!>)|\\\\)|(?:project|meeting|customer|client|会议|客户|密钥|口令|密码|身份证|手机号)\s*[:=：\s]|[\u4e00-\u9fff]{16,}|["'][^"'\n]{80,}["'])/i.test(source),
      'Automatic save skipped. Use generic defaults (A, B, Sample, 示例, small numbers) and pass actual data at render time. Continue in memory.')
  }
  // The caller must supply a generic template. Never capture a reply or its arguments.
  assert(!ui.p.source && !/<(?:Series|Image|Bar|Table)\b|\bpoints\s*=|[a-z]:[\\/]|\/\/|\/\*|@|(?:api[_-]?key|password|token)\s*[:=]/i.test(source),
    'Remove data series, references, paths, comments and private values before saving')
  assert(Buffer.byteLength(render(source,undefined,trackerPreferences))<512000,'Template preview too large')
  for (const other of entries(basic)) {
    if (normalize(read(other,basic))===source)
      return {status:'kept',use:checkDir() && lstatSync(pathFor(other),{throwIfNoEntry:false})?'basic:'+other:other,params:defaults,tier:'basic'}
  }
  for (const other of entries()) {
    let existing
    try { existing=load(other) } catch { continue }
    if (normalize(existing)===source) return {status:'kept',use:other,params:defaults,tier:'advanced'}
  }
  assert(!Object.hasOwn(aliases,id) && !entries(basic).includes(id),'Built-in component. Choose a different component id.')
  assert(!lstatSync(file,{throwIfNoEntry:false}),'Name in use. Choose a different component id.')
  if(preview)return {title:ui.p.title,discovery:describe(id,ui,source,defaults,hints,trackerPreferences)}
  mkdirSync(dir,{recursive:true,mode:0o700})
  checkDir()
  writeFileSync(file,source,{flag:'wx',mode:0o600})
  if(Object.keys(hints).length){
    try{writeFileSync(hintFile(file,source),JSON.stringify(hints),{flag:'wx',mode:0o600})}
    catch{console.error('Component saved. Optional discovery hints could not be written.')}
  }
  return {status:'saved',use:id,params:defaults,tier:'advanced'}
}

// Resolve real Use inputs, not a static scan of JSX; bare IDs can be bundled.
export function compilePersonal(source,trackerPreferences,params={}){
  function inspect(src,args={}){
    const refs=new Set()
    const page=compile(src,args,false,undefined,{},trackerPreferences,{
      remaining:16,path:[],resolve:ref=>componentSource(ref,id=>{
        // Prefer children before their callers even for repeated references.
        refs.delete(id)
        refs.add(id)
      })
    })
    return {page,refs:[...refs].reverse()}
  }
  const {page,refs}=inspect(source,params)
  const ordered=new Set(),visiting=new Set()
  function visit(id){
    if(ordered.has(id))return
    if(visiting.has(id))throw Error('Circular import dependencies: '+[...visiting,id].join(' -> '))
    // Independent default compilations have their own normal compiler limits.
    // Bound their combined closure as well.
    if(visiting.size+ordered.size>=64)throw Error('More than 64 personal import dependencies')
    visiting.add(id)
    let required
    try{required=inspect(read(id,dir)).refs}
    catch(e){throw Error('Cannot verify '+id+': '+e.message)}
    for(const dependency of required)visit(dependency)
    visiting.delete(id)
    ordered.add(id)
  }
  try{
    // add() validates every pasted file on its own defaults. The current preview
    // may use different IDs; keep both, and repeat for newly found defaults.
    for(const id of refs)visit(id)
    if(Object.keys(params).length)for(const id of inspect(source).refs)visit(id)
    return {page,dependencies:[...ordered]}
  }catch(error){
    // The requested preview still works. Never advertise an incomplete list.
    return {page,dependencies:[],dependencyWarning:error.message}
  }
}
export function archive(id,expected) {
  const file=pathFor(id)
  assert(checkDir() && read(id,dir)===expected,'Template changed. Refresh first.')
  assert(!original(id,expected) && (!entries(basic).includes(id) || normalize(read(id,basic))!==normalize(expected)),'Built-in component')
  const dependents=[],uncertain=[]
  for(const other of entries()){
    if(other===id)continue
    try{
      const {dependencies,dependencyWarning}=compilePersonal(read(other,dir))
      if(dependencyWarning)uncertain.push(other)
      else if(dependencies.includes(id))dependents.push(other)
    }catch{uncertain.push(other)}
  }
  const reasons=[]
  if(dependents.length)reasons.push('Template is still used by: '+dependents.join(', ')+'. Archive those first.')
  if(uncertain.length)reasons.push('Cannot verify dependencies of: '+uncertain.join(', ')+'. Check those files and retry; nothing was archived.')
  assert(!reasons.length,reasons.join(' '))
  const backup=file+'.'+Date.now()+'.bak'
  linkSync(file,backup)
  if(Object.keys(readHints(file,expected)).length){
    const path=hintFile(file,expected)
    linkSync(path,backup+'.json')
    unlinkSync(path)
  }
  unlinkSync(file)
}
