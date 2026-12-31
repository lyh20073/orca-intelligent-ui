import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {compile} from '../intelligent-ui/engine/compiler.mjs'
import {mount} from '../intelligent-ui/engine/runtime.mjs'
import {drawRelation} from '../intelligent-ui/engine/relations.mjs'
import {evaluate} from '../intelligent-ui/engine/expressions.mjs'
import {recommend} from '../intelligent-ui/engine/library.mjs'
import {applyState} from '../intelligent-ui/scripts/figure.mjs'
import {answerPolicy} from '../intelligent-ui/scripts/orca-preferences.mjs'
import {nativeView} from '../dsh-go/native.mjs'

const page=body=>compile('<UI title="Focus">'+body+'</UI>')
const heat='<Heatmap label="H" rows="A" columns="a|b|c" values={[[-2,0,2]]}'
const time='<Timeline label="T" items="a|0|2;b|2|4"'
const pair='<Comparison label="C" columns="Item|A|B" rows="x|2|4;y|2|2" delta'
const band='<Band label="B" value={2} max={8}'
const matrix='<Matrix label="M" pattern="01|10"'

// Exercise the same mount function as the browser without changing global DOM bindings.
function render(body){
  const nodes=[]
  function make(localName){
    const el={localName,children:[],style:{setProperty(){}},className:'',clientWidth:320,
      classList:{add(name){el.className=(el.className+' '+name).trim()}},
      append(child){this.children.push(child)},
      insertBefore(child,ref){this.children.pop();this.children.splice(this.children.indexOf(ref),0,child)},
      setAttribute(k,v){this[k]=String(v);if(['cx','cy','width','x','y'].includes(k))this[k]={baseVal:{value:+v}}},
      getAttribute(k){return this[k]},removeAttribute(k){delete this[k]},
      getBBox(){return {x:-1,y:0,width:25,height:10}}}
    nodes.push(el)
    return el
  }
  const root=make('main'),data=page(body)
  applyState(data,{})
  const runtime=runInNewContext('('+mount+')',{document:{createElement:make,createElementNS:(_,tag)=>make(tag),addEventListener(){}},
    window:{addEventListener(){}},ResizeObserver:class{observe(){}}})
  const view=runtime(data,evaluate,null,drawRelation,root,true)
  const all=name=>nodes.filter(el=>el.localName===name||el.className.split(' ').includes(name))
  return {root,view,all}
}

test('selection starts clear, toggles and round-trips separately from authored highlights',()=>{
  for(const [src,count] of [[heat+' center={0} highlight="1,2;1,2"/>',3],[time+' target={1} highlight="2,2;2"/>',2]]){
    const data=page(src),{key,highlights}=data.ui.children[0].p
    assert.equal(data.initial[key],-1)
    assert.deepEqual(highlights,[1])
    const {all,view}=render(src)
    const cell=all('button')[1],detail=all('output')[0]
    assert.equal(all('is-highlight')[0],cell)
    assert.equal(detail.textContent,'')
    cell.onclick()
    assert.equal(detail.textContent,cell.title)
    assert.equal(cell['aria-pressed'],'true')
    applyState(data,view.snapshot())
    assert.equal(data.initial[key],1)
    cell.onclick()
    assert.equal(cell['aria-pressed'],'false')
    assert.equal(detail.textContent,'')
    applyState(data,view.snapshot())
    assert.equal(data.initial[key],-1)
    for(const n of [-2,count])assert.throws(()=>applyState(data,{[key]:n}))
    if(count===2)assert.deepEqual(all('time-target').map(el=>el.style.left),['25%','25%'])
    else assert.deepEqual(all('button').map(el=>el.style.background.match(/chart-5|--fg|chart-2/)[0]),['chart-5','--fg','chart-2'])
  }
  const tabs=page('<Tabs label="T" options="A|B"><Text>A</Text><Text>B</Text></Tabs>')
  assert.throws(()=>applyState(tabs,{[tabs.ui.children[0].p.key]:-1}))
})

test('reject invalid dimensions, highlight syntax, bounds, winner and nonconstant thresholds',()=>{
  for(const [src,attrs] of [[heat,['center={3}','center={1/0}','highlight="1,4"','highlight="1"']],
    [time,['target={1e101}','highlight="3"','highlight="1.2"','highlight="'+Array(65).fill(1).join(',')+'"']],
    [pair,['winner="3"','winner={1}','highlight="0"']],[band,['target={-1}','target={9}','target={0/0}']],
    [matrix,['rows="A"','columns="a|b|c"','highlight="0,2"','highlight="1,3"']]])
    for(const attr of attrs)assert.throws(()=>page(src+' '+attr+'/>'),attr)
})

test('matrix axes do not add cells or distort the 12 by 8 plane',()=>{
  const labels=n=>Array.from({length:n},(_,i)=>i+1).join('|')
  const {all}=render('<Matrix label="M" pattern="'+Array(8).fill('012345012345').join('|')+'" rows="'+labels(8)+'" columns="'+labels(12)+'" highlight="8,12"/>')
  const stack=all('matrix')[0].children[0]
  assert.equal(stack.style.aspectRatio,'12 / 8')
  assert.equal(stack.children.at(-1).style.gridTemplateRows,'repeat(8, 1fr)')
  assert.equal(all('matrix-rows')[0].children.length,8)
  assert.equal(all('matrix-columns')[0].children.length,12)
  assert.equal(all('i').length,96)
  assert.equal(all('is-highlight')[0],all('i')[95])
  assert.equal(render(matrix+'/>').all('matrix')[0].children[0].style.maxWidth,'170px')
})

test('SVG decorations preserve anchor indices, opacity and geometry',()=>{
  const diagram='<Diagram width={100} height={60} label="D">'+
    '<Label x={1} y={5} text="A" align="start" bold pill/>'+
    '<Line x1={0} y1={0} x2={10} y2={0} dashed arrow/>'+
    '<Rect anchor="a" x={10} y={20} width={20} height={8} rx={3} stroke={2} strokeColor={2} opacity={0.1} dashed/>'+
    '<Dot anchor="b" x={80} y={20} r={3} stroke={1} strokeColor={1} dashed/>'+
    '<Arc from="a" to="b" rise={5} dashed arrow/></Diagram>'
  const {all}=render(diagram)
  const [tip,arc,end]=all('path'),[pill,box]=all('rect')
  assert.equal(arc.d,'M20 20 Q50 10 80 20')
  assert.match(tip.transform,/translate\(10 0\) rotate\(0\)/)
  assert.match(end.transform,/translate\(80 20\) rotate\(18\./)
  assert.equal(box['fill-opacity'],'0.1')
  assert.equal(box['stroke-dasharray'],'5 4')
  assert.equal(pill.transform,all('text')[0].transform)
  assert.equal(all('text')[0]['font-weight'],'700')
  assert.throws(()=>page(diagram.replace('start','left')))
  for(const attr of ['rx={3}','stroke={2}']){
    const invalid=render(diagram.replace(attr,attr.split('=')[0]+'={-1}'))
    assert.equal(invalid.all('rect')[1].style.display,'none')
    assert.equal(invalid.all('path')[1].d,undefined)
  }
  assert.doesNotMatch(String(mount),/<defs|<marker|url\(/)
  const exporter=readFileSync(new URL('../intelligent-ui/engine/export.mjs',import.meta.url),'utf8')
  for(const key of ['fill-opacity','stroke-opacity'])assert.ok(exporter.includes(key))
})

test('aligned comparison, proportional values, filter and band reference',()=>{
  const {all}=render(pair+' winner="2" highlight="1"/>'+band+' target={2} targetLabel="Goal"/>')
  assert.equal(all('pair-head')[0].children.length,4)
  assert.equal(all('is-winner').length,3)
  assert.equal(all('changed')[0],all('is-highlight')[0])
  assert.equal(all('changed')[0].children[3].textContent,'Δ +2')
  assert.deepEqual(all('i').slice(0,2).map(i=>i.style.width),['50%','100%'])
  all('button')[0].onclick()
  assert.equal(all('pair')[1].hidden,true)
  assert.equal(all('band-target')[0].style.left,'25%')
  assert.ok(all('small').some(el=>el.textContent.includes('Goal')))
})

test('DSH Go declines only the enhanced variants',()=>{
  for(const [src,attrs] of [[heat,['center={0}','highlight="1,1"']],[time,['target={0}','highlight="1"']],
    [pair,['winner="1"','highlight="2"']],[band,['target={0}']]]){
    assert.doesNotThrow(()=>nativeView(page(src+'/>')))
    for(const attr of attrs)assert.throws(()=>nativeView(page(src+' '+attr+'/>')),/Unsupported DSH Go/)
  }
})

test('answer-first guidance and offline sketches preserve the two window layouts',async()=>{
  const policy=answerPolicy()
  if(policy.organize||policy.designFirst)
    for(const phrase of ['initial static view','Metric or Badge','fixed answers static','one contrasting accent'])assert.ok(policy.instructions.includes(phrase))
  const result=await recommend({query:'滑动窗口',control:'Slider',offline:true})
  assert.deepEqual(result.choices.map(c=>c.layout),['双排同尺度','去向连线'])
  assert.ok(result.choices.some(c=>c.kind==='draw' && c.build.includes('Diagram')))
})
