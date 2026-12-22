import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {compile,render} from '../intelligent-ui/engine/compiler.mjs'
import {load} from '../intelligent-ui/engine/library.mjs'
import {drawRelation} from '../intelligent-ui/engine/relations.mjs'

const read=path=>readFileSync(path,'utf8')
const relationDemo=JSON.parse(read('test/fixtures/relations.json'))
const decisionSource=load('basic:workspace-decision-backlog')

function descendants(node){
  return node.children.flatMap(child=>[child,...descendants(child)])
}
function visibleText(node){
  if(node.hidden)return ''
  return [node.textContent??'',...node.children.map(visibleText)].join(' ').trim().replace(/\s+/g,' ')
}
function mountHtml(html){
  let focused=null
  const makeElement=tag=>({
    tag,className:'',type:'',value:'',checked:false,hidden:false,open:false,
    children:[],attributes:{},
    style:{vars:{},setProperty(k,v){this.vars[k]=String(v)}},
    classList:{
      add(c){if(!this._set)this._set=new Set();this._set.add(c)},
      toggle(c,on){if(!this._set)this._set=new Set();if(on)this._set.add(c);else this._set.delete(c)},
      has(c){return !!this._set?.has(c)}
    },
    getBoundingClientRect:()=>({width:0,height:0,left:0,top:0}),
    querySelectorAll(selector){return descendants(this).filter(n=>n.matches(selector))},
    append(...nodes){for(const n of nodes)this.children.push(n)},
    setAttribute(k,v){this.attributes[k]=String(v)},
    getAttribute(k){return this.attributes[k]},
    removeAttribute(k){delete this.attributes[k]},
    focus(){focused=this},
    get lastElementChild(){return this.children.at(-1)},
    matches(selector){
      return selector.split(',').some(part=>{
        const p=part.trim()
        return p.startsWith('.')?this.className.split(' ').includes(p.slice(1)):this.tag===p
      })
    },
    click(){
      if(this.tag==='input'&&this.type==='checkbox'){this.checked=!this.checked;this.onchange?.()}
      else this.onclick?.()
    }
  })
  const main=makeElement('main')
  const script=html.match(/<script\b[^>]*>([\s\S]+)<\/script>/)?.[1]
  assert(script,'Missing runtime script')
  runInNewContext(script,{
    document:{
      title:'',hidden:false,querySelector:()=>main,
      createElement:makeElement,createElementNS:(_,tag)=>makeElement(tag),
      addEventListener(){}
    },
    ResizeObserver:class{observe(){}disconnect(){}},
    window:{addEventListener(){}}
  },{timeout:2000})
  return {main,getFocused:()=>focused}
}

function mountDirectRelation(tag,p,en=false){
  let focused=null
  const makeElement=tagName=>({
    tag:tagName,className:'',type:'',hidden:false,open:false,children:[],attributes:{},
    style:{vars:{},setProperty(k,v){this.vars[k]=String(v)}},
    classList:{
      add(c){if(!this._set)this._set=new Set();this._set.add(c)},
      toggle(c,on){if(!this._set)this._set=new Set();if(on)this._set.add(c);else this._set.delete(c)},
      has(c){return !!this._set?.has(c)}
    },
    append(...nodes){for(const n of nodes)this.children.push(n)},
    setAttribute(k,v){this.attributes[k]=String(v)},
    getAttribute(k){return this.attributes[k]},
    removeAttribute(k){delete this.attributes[k]},
    focus(){focused=this},
    click(){this.onclick?.()}
  })
  const parent=makeElement('div')
  const updates=[]
  const state={}
  const controls={}
  if(p.bind){
    state[p.bind]=0
    controls[p.bind]=p.control??{min:0,max:p.nodes.length,step:1,ids:[null,...(p.ids??p.nodes)]}
  }
  const palette=['#087a77','#c25a23','#565ccc','#a83672','#3073ab']
  const standalone=new Function('return '+drawRelation.toString())()
  const ctx={
    element:(par,t,txt)=>{const el=makeElement(t);if(txt!==undefined)el.textContent=String(txt);par.append(el);return el},
    updates,read:v=>v,format:v=>String(v),
    color:n=>palette[n-1]??'currentColor',
    children:[],cleanup:[],drag(){},
    set:(k,v)=>{state[k]=v;for(const fn of updates)fn()},
    state,controls,en
  }
  standalone(parent,tag,p,ctx)
  for(const fn of updates)fn()
  return {root:parent,state,getFocused:()=>focused}
}

const graphNodes=m=>descendants(m).filter(n=>n.tag==='g'&&n.attributes.role==='button')
const graphEdges=m=>descendants(m).filter(n=>n.tag==='path'&&n.attributes.fill==='none')
const nodeBoxes=m=>{
  const svg=descendants(m).find(n=>n.tag==='svg'&&(n.attributes.role==='group'||n.attributes.role==='img'))
  return descendants(svg).filter(n=>n.tag==='rect').map(r=>({x:+r.attributes.x+54,y:+r.attributes.y+18}))
}
const nodeLabelsInSvg=m=>{
  const svg=descendants(m).find(n=>n.tag==='svg'&&(n.attributes.role==='group'||n.attributes.role==='img'))
  return descendants(svg).filter(n=>n.tag==='text'&&n.attributes['font-size']==='13')
    .map(t=>({label:t.textContent,x:+t.attributes.x,y:+t.attributes.y-4}))
}
const countAdjacentCrossings=(coords,edges)=>{
  let c=0
  for(let i=0;i<edges.length;i++){
    const [a,b]=edges[i]
    if(a===b||Math.abs(coords[a][1]-coords[b][1])!==112)continue
    const [x0,x1]=coords[a][1]<coords[b][1]?[coords[a][0],coords[b][0]]:[coords[b][0],coords[a][0]]
    const r0=Math.min(coords[a][1],coords[b][1])
    for(let j=i+1;j<edges.length;j++){
      const [u,v]=edges[j]
      if(u===v||Math.abs(coords[u][1]-coords[v][1])!==112)continue
      if(Math.min(coords[u][1],coords[v][1])!==r0)continue
      const [y0,y1]=coords[u][1]<coords[v][1]?[coords[u][0],coords[v][0]]:[coords[v][0],coords[u][0]]
      if((x0-y0)*(x1-y1)<0)c++
    }
  }
  return c
}

test('drawRelation stays self-contained for multi-host toString inlining',()=>{
  const fn=new Function('return '+drawRelation.toString())()
  assert.equal(typeof fn,'function')
  const {root}=mountDirectRelation('Graph',{
    label:'Inline',nodes:['A','B'],edges:[[0,1,'dep',{from:'A',to:'B',status:'verified',state:'met',source:'log',evidence:'ok'}]]
  },true)
  assert.equal(graphEdges(root).length,1)
  assert.match(visibleText(root),/Verified/)
  assert.match(visibleText(root),/Met/)
})

test('crossing reduction keeps upper layer order and puts approval/scope above send/doc with 0 crossings',()=>{
  const {main}=mountHtml(render(decisionSource,relationDemo))
  const labels=nodeLabelsInSvg(main)
  const byName=Object.fromEntries(labels.map(item=>[item.label,item]))
  // Upper row preserves canonical ids order: approval left, scope right.
  assert(byName['批准通知'].y===byName['确认范围'].y)
  assert(byName['批准通知'].x<byName['确认范围'].x)
  // Lower row reordered to eliminate crossing: send left, doc right.
  assert(byName['发通知'].y===byName['更新文档'].y)
  assert(byName['发通知'].x<byName['更新文档'].x)
  assert(byName['批准通知'].y<byName['发通知'].y)
  const coords=[
    [byName['发通知'].x,byName['发通知'].y],
    [byName['确认范围'].x,byName['确认范围'].y],
    [byName['更新文档'].x,byName['更新文档'].y],
    [byName['批准通知'].x,byName['批准通知'].y]
  ]
  assert.equal(countAdjacentCrossings(coords,[[1,0],[3,0],[1,2]]),0)
})

test('general crossing reduction handles crossed 2-layer and 3-layer DAGs while preserving top layer order',()=>{
  // 2-layer cross: A->D, B->C (A,B fixed on top -> D,C on bottom = 0 crossings)
  const g2=mountHtml(render('<UI title="Cross"><Graph label="Cross" nodes="A|B|C|D" edges="1>4;2>3"/></UI>')).main
  const l2=Object.fromEntries(nodeLabelsInSvg(g2).map(item=>[item.label,item]))
  assert(l2.A.x<l2.B.x)
  assert(l2.D.x<l2.C.x)
  assert.equal(countAdjacentCrossings([[l2.A.x,l2.A.y],[l2.B.x,l2.B.y],[l2.C.x,l2.C.y],[l2.D.x,l2.D.y]],[[0,3],[1,2]]),0)

  // 3-layer cross: A->D, B->C, C->E, D->F -> top [A,B], mid [D,C], bot [F,E] = 0 crossings
  const g3=mountHtml(render('<UI title="Three"><Graph label="Three" nodes="A|B|C|D|E|F" edges="1>4;2>3;3>5;4>6"/></UI>')).main
  const l3=Object.fromEntries(nodeLabelsInSvg(g3).map(item=>[item.label,item]))
  assert(l3.A.x<l3.B.x)
  assert(l3.D.x<l3.C.x)
  assert(l3.F.x<l3.E.x)
  const c3=[l3.A,l3.B,l3.C,l3.D,l3.E,l3.F].map(p=>[p.x,p.y])
  assert.equal(countAdjacentCrossings(c3,[[0,3],[1,2],[2,4],[3,5]]),0)
})

test('structured links render compact matrix and downstream-grouped details instead of ol without extra tbody',()=>{
  const {main}=mountHtml(render(decisionSource,relationDemo))
  // No legacy <ol> for structured workspace links.
  assert.equal(descendants(main).filter(n=>n.tag==='ol').length,0)
  // Matrix uses role="grid" (no extra <table>/<tbody> before workspace Table).
  const grids=descendants(main).filter(n=>n.attributes.role==='grid')
  assert.equal(grids.length,1)
  assert.equal(descendants(main).filter(n=>n.tag==='tbody').length,1)
  // Compact 2x2 matrix (2 upstream rows x 2 downstream columns), 3 edge buttons + 1 empty cell.
  const gridCells=descendants(grids[0]).filter(n=>n.attributes.role==='gridcell')
  assert.equal(gridCells.length,4)
  assert.equal(descendants(grids[0]).filter(n=>n.className.includes('rel-cell')).length,3)
  assert.equal(descendants(grids[0]).filter(n=>n.className==='rel-empty').length,1)
  // Evidence grouped by downstream node (send has 2 upstream, doc has 1 upstream).
  const groups=descendants(main).filter(n=>n.tag==='details'&&n.className.includes('rel-group'))
  assert.equal(groups.length,2)
  assert.match(visibleText(groups[0]),/发通知.*2 条上游/)
  assert.match(visibleText(groups[1]),/更新文档.*1 条上游/)
  // Non-structured legacy Graph keeps <ol>.
  const legacy=mountHtml(render('<UI title="Legacy"><Graph label="Req" nodes="A|B" edges="1>2:req"/></UI>')).main
  assert.equal(descendants(legacy).filter(n=>n.tag==='ol').length,1)
  assert.equal(descendants(legacy).filter(n=>n.attributes.role==='grid').length,0)
})

test('node, edge, matrix cell, evidence item and table stay bidirectionally synchronized with keyboard controls',()=>{
  const {main,getFocused}=mountHtml(render(decisionSource,relationDemo))
  const tableRows=descendants(main).find(n=>n.tag==='tbody').children
  const tableSelected=()=>tableRows.map(r=>r.classList.has('selected'))
  const choiceBtns=descendants(main).filter(n=>n.tag==='button'&&n.attributes['aria-pressed']!==undefined&&!n.className.includes('rel-'))
  const edges=graphEdges(main)
  const cells=descendants(main).filter(n=>n.className.includes('rel-cell'))
  const evItems=descendants(main).filter(n=>n.tag==='button'&&n.className.split(' ').includes('rel-ev'))
  const groups=descendants(main).filter(n=>n.tag==='details'&&n.className.includes('rel-group'))
  const heads=descendants(main).filter(n=>n.className.includes('rel-head'))

  // 1. Click matrix cell (approval -> send) highlights edge, cell, evidence, group, choice and table.
  const approvalSendCell=cells.find(c=>c.attributes['aria-label'].includes('批准通知 → 发通知'))
  approvalSendCell.click()
  assert.equal(approvalSendCell.attributes['aria-pressed'],'true')
  assert.equal(edges[1].attributes['aria-pressed'],'true')
  assert.equal(edges[0].attributes['aria-pressed'],'false')
  assert.equal(choiceBtns[2].attributes['aria-pressed'],'true')
  assert.deepEqual(tableSelected(),[true,false,true,false])
  assert.equal(groups[0].hidden,false)
  assert.equal(groups[0].open,true)
  assert.equal(groups[1].hidden,true)
  assert.match(visibleText(main),/模拟回执 2 · 10:01/)
  assert.match(visibleText(main),/模拟回执 1 · 10:00/)
  assert.deepEqual(evItems.map(el=>el.attributes['aria-pressed']),['false','true','false'])

  // 2. Press Escape on matrix cell clears everything.
  approvalSendCell.onkeydown({key:'Escape',preventDefault(){}})
  assert.deepEqual(tableSelected(),[false,false,false,false])
  assert.equal(approvalSendCell.attributes['aria-pressed'],'false')
  assert.equal(groups[0].hidden,false)
  assert.equal(groups[1].hidden,false)

  // 3. Arrow key navigation moves across matrix cells and Enter activates.
  approvalSendCell.onkeydown({key:'ArrowDown',preventDefault(){}})
  const scopeSendCell=getFocused()
  assert(scopeSendCell?.attributes['aria-label'].includes('确认范围 → 发通知'))
  scopeSendCell.onkeydown({key:'Enter',preventDefault(){}})
  assert.equal(scopeSendCell.attributes['aria-pressed'],'true')
  assert.equal(edges[0].attributes['aria-pressed'],'true')
  assert.deepEqual(tableSelected(),[false,true,true,false])

  // 4. ArrowRight moves from (scope, send) to (scope, doc).
  scopeSendCell.onkeydown({key:'ArrowRight',preventDefault(){}})
  assert(getFocused()?.attributes['aria-label'].includes('确认范围 → 更新文档'))

  // 5. Clicking SVG edge via keyboard toggles selection to that edge, then toggles off.
  edges[2].onkeydown({key:' ',preventDefault(){}})
  assert.equal(edges[2].attributes['aria-pressed'],'true')
  assert.equal(evItems[2].attributes['aria-pressed'],'true')
  assert.equal(groups[0].hidden,true)
  assert.equal(groups[1].hidden,false)
  assert.match(visibleText(main),/模拟回执 3 · 10:02/)
  edges[2].onkeydown({key:'Enter',preventDefault(){}})
  assert.equal(edges[2].attributes['aria-pressed'],'false')
  assert.deepEqual(tableSelected(),[false,false,false,false])

  // 6. Clicking matrix row header selects node and opens all its groups.
  const scopeHead=heads.find(h=>h.textContent==='确认范围')
  scopeHead.click()
  assert.equal(scopeHead.attributes['aria-pressed'],'true')
  assert.equal(groups[0].hidden,false)
  assert.equal(groups[1].hidden,false)
  assert.deepEqual(tableSelected(),[false,true,true,false])

  assert.match(visibleText(main),/已筛选 1 \/ 2/)
  assert.doesNotMatch(visibleText(main),/模拟回执 2 · 10:01/)

  // 7. Clicking node button in SVG clears selection.
  graphNodes(main)[1].click()
  assert.deepEqual(tableSelected(),[false,false,false,false])

  // 8. Clicking evidence item selects that edge; changing Choice resets edge focus.
  evItems[1].click()
  assert.equal(edges[1].attributes['aria-pressed'],'true')
  choiceBtns[1].click()
  assert.equal(edges[1].attributes['aria-pressed'],'false')
  assert.deepEqual(tableSelected(),[false,true,true,false])
})

test('link.status credibility stays distinct from link.state icons and legend, never inferring unknown as met',()=>{
  const links=[
    {from:'a',to:'x',status:'verified',state:'blocked',source:'s1',at:'09:00',evidence:'Waiting gate'},
    {from:'b',to:'x',status:'verified',state:'met',source:'s2',at:'09:01',evidence:'Check passed'},
    {from:'c',to:'x',status:'inferred',state:'running',source:'s3',at:'09:02',evidence:'Job active'},
    {from:'d',to:'x',status:'verified',state:'failed',source:'s4',at:'09:03',evidence:'Run errored'},
    {from:'e',to:'x',status:'verified',state:'unknown',source:'s5',at:'09:04',evidence:'No readback'},
    {from:'f',to:'x',status:'verified',source:'s6',at:'09:05',evidence:'Omitted state'}
  ]
  const data={nodes:['a','b','c','d','e','f','x'],allowInferred:true,links}
  const {main}=mountHtml(render(
    '<UI title="States"><Graph relations={relations} label="Deps" nodes="A|B|C|D|E|F|X" edges="1>7:b;2>7:m;3>7:r;4>7:f;5>7:u;6>7:o"/><Param name="relations" value="{}"/></UI>',
    {relations:JSON.stringify(data)}
  ))
  const edges=graphEdges(main)
  assert.equal(edges.length,6)
  // Credibility dash only on inferred link.
  assert.equal(edges[2].attributes['stroke-dasharray'],'5 5')
  assert.equal(edges[0].attributes['stroke-dasharray'],undefined)
  // Legend lists all 5 states + both credibility line styles.
  const legend=descendants(main).find(n=>n.className==='rel-legend')
  assert(legend)
  const legendTxt=visibleText(legend)
  for(const word of ['Verified','Inferred','Blocked','Met','Running','Failed','Unknown']){
    assert(legendTxt.includes(word),'Missing legend key: '+word+' in '+legendTxt)
  }
  // Midpoint state marks exist for every edge without adding path[fill="none"] or <rect>.
  const marks=descendants(main).filter(n=>n.tag==='g'&&(n.attributes.class??'').includes('rel-mark'))
  assert.equal(marks.length,6)
  for(const st of ['blocked','met','running','failed','unknown']){
    assert(marks.some(m=>(m.attributes.class??'').includes('rel-st-'+st)),'Missing SVG mark for '+st)
  }
  // Omitted state MUST render as unknown, never met.
  assert((marks[5].attributes.class??'').includes('rel-st-unknown'))
  assert(!(marks[5].attributes.class??'').includes('rel-st-met'))

  // Invalid / prototype-key link.state must also fall back to unknown, never met.
  const {root}=mountDirectRelation('Graph',{
    label:'Bad states',
    nodes:['P','Q','R'],
    edges:[
      [0,2,'bad',{from:'P',to:'R',status:'verified',state:'satisfied',source:'s',evidence:'e'}],
      [1,2,'proto',{from:'Q',to:'R',status:'verified',state:'toString',source:'s',evidence:'e'}]
    ]
  },true)
  const badLegend=visibleText(descendants(root).find(n=>n.className==='rel-legend'))
  assert(badLegend.includes('Unknown'))
  assert(!badLegend.includes('Met'))
  const badMarks=descendants(root).filter(n=>n.tag==='g'&&(n.attributes.class??'').includes('rel-mark'))
  assert.equal(badMarks.length,2)
  for(const m of badMarks)assert((m.attributes.class??'').includes('rel-st-unknown'))
})

test('Sequence semantics remain untouched and CSS hook file defines all emitted rel-* classes',()=>{
  const seq=mountHtml(render('<UI title="Seq"><Sequence label="Flow" nodes="A|B|C" edges="1>2:ask;2>3:pass;3>1:done"/></UI>')).main
  assert.equal(descendants(seq).filter(n=>n.className.includes('rel-')).length,0)
  assert.equal(descendants(seq).filter(n=>n.tag==='line').length,3)
  assert.equal(graphEdges(seq).length,3)

  const css=read('intelligent-ui/engine/theme.css')
  for(const cls of [
    '.rel-legend','.rel-key','.rel-ico','.rel-summary','.rel-matrix-wrap','.rel-matrix',
    '.rel-row','.rel-corner','.rel-head','.rel-rowhead','.rel-cell','.rel-empty',
    '.rel-evidence','.rel-group','.rel-group-sum','.rel-group-body','.rel-ev','.rel-pill'
  ]){
    assert(css.includes(cls),'Missing CSS rule for '+cls)
  }
})

test('cyclic, self-loop and reciprocal graphs with structured links route outside unrelated boxes',()=>{
  const edges=[[0,1,'ab',{from:'a',to:'b',status:'verified',state:'blocked',source:'s',evidence:'e'}],
    [1,0,'ba',{from:'b',to:'a',status:'inferred',state:'unknown',source:'s',evidence:'e'}],
    [0,0,'aa',{from:'a',to:'a',status:'verified',state:'running',source:'s',evidence:'e'}],
    [2,3,'cd',{from:'c',to:'d',status:'verified',state:'met',source:'s',evidence:'e'}],
    [3,0,'da',{from:'d',to:'a',status:'verified',state:'failed',source:'s',evidence:'e'}]]
  const {root}=mountDirectRelation('Graph',{label:'Cycles',nodes:['A','B','C','D'],edges},true)
  const paths=graphEdges(root)
  assert.equal(paths.length,5)
  assert.equal(new Set(paths.map(p=>p.attributes.d)).size,5)
  const boxes=nodeBoxes(root)
  paths.forEach((edge,i)=>{
    let x,y
    for(const [,op,a,b] of edge.attributes.d.matchAll(/([MLHV])([\d.]+)(?: ([\d.]+))?/g)){
      const u=op==='V'?x:+a,v=op==='H'?y:op==='V'?+a:+b
      if(op!=='M')boxes.forEach((box,j)=>{
        if(edges[i][0]!==j&&edges[i][1]!==j){
          assert(Math.max(x,u)<box.x-54||Math.min(x,u)>box.x+54||Math.max(y,v)<box.y-18||Math.min(y,v)>box.y+18)
        }
      })
      x=u;y=v
    }
  })
})
