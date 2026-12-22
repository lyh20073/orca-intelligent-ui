import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {compile,renderCompiled} from '../intelligent-ui/engine/compiler.mjs'
import {evaluate} from '../intelligent-ui/engine/expressions.mjs'

const load=name=>readFileSync(new URL('../intelligent-ui/basic/'+name+'.jsx',import.meta.url),'utf8')
const hasCjk=value=>/[\u3400-\u9fff]/.test(JSON.stringify(value))
const walk=(node,fn)=>{
  if(!node||typeof node!=='object')return
  fn(node)
  for(const child of node.children??[])walk(child,fn)
}
const findAll=(root,tag)=>{
  const list=[]
  walk(root,n=>{if(n.tag===tag)list.push(n)})
  return list
}

test('outline compiles with neutral defaults, 2-6 sections, compact mode, and English params',()=>{
  const src=load('outline')
  const def=compile(src)
  assert.equal(def.ui.p.title,'回答结构导览')
  assert(Object.keys(def.defaults).length>0)
  assert.equal(def.defaults.sectionCount,4)
  assert.equal(def.defaults.showDetails,1)
  assert.equal(findAll(def.ui,'Fold').length,4)
  assert.equal(findAll(def.ui,'Button').length,0)
  assert.equal(findAll(def.ui,'Choice').length,0)
  const letN=def.derived.find(([k])=>k==='n')[1]
  assert.equal(evaluate(letN,{}),4)

  const two=compile(src,{sectionCount:2,showDetails:0})
  assert.equal(evaluate(two.derived.find(([k])=>k==='n')[1],{}),2)
  const six=compile(src,{sectionCount:6})
  assert.equal(evaluate(six.derived.find(([k])=>k==='n')[1],{}),6)
  const clamped=compile(src,{sectionCount:10})
  assert.equal(evaluate(clamped.derived.find(([k])=>k==='n')[1],{}),6)
  const clampedLow=compile(src,{sectionCount:1})
  assert.equal(evaluate(clampedLow.derived.find(([k])=>k==='n')[1],{}),2)

  const en=compile(src,{
    title:'Answer Outline',
    intro:'Scan the sections below and expand summaries as needed.',
    sectionCount:3,
    showDetails:1,
    countSuffix:' sections',
    note:'Structure overview only; no jump links.',
    s1:'1. Scope',s2:'2. Findings',s3:'3. Next Steps',s4:'4. Risks',s5:'5. Limits',s6:'6. Notes',
    d1:'Define target and bounds.',d2:'Summarize the key result.',d3:'List follow-up actions.',
    d4:'Note main trade-offs.',d5:'Highlight assumptions.',d6:'Add background details.'
  })
  assert.equal(en.ui.p.title,'Answer Outline')
  assert(!hasCjk(en.ui))
  assert.match(renderCompiled(en),/<html lang="en">/)
})

test('detail-list compiles with neutral defaults, 2-5 collapsible items, meta toggle, and English params',()=>{
  const src=load('detail-list')
  const def=compile(src)
  assert.equal(def.ui.p.title,'折叠明细')
  assert.equal(def.defaults.itemCount,3)
  assert.equal(def.defaults.showMeta,1)
  assert.equal(findAll(def.ui,'Fold').length,5)
  assert.equal(evaluate(def.derived.find(([k])=>k==='n')[1],{}),3)

  const two=compile(src,{itemCount:2,showMeta:0})
  assert.equal(evaluate(two.derived.find(([k])=>k==='n')[1],{}),2)
  const five=compile(src,{itemCount:5})
  assert.equal(evaluate(five.derived.find(([k])=>k==='n')[1],{}),5)
  const clamped=compile(src,{itemCount:9})
  assert.equal(evaluate(clamped.derived.find(([k])=>k==='n')[1],{}),5)
  const clampedLow=compile(src,{itemCount:0})
  assert.equal(evaluate(clampedLow.derived.find(([k])=>k==='n')[1],{}),2)

  const en=compile(src,{
    title:'Detail List',
    intro:'Expand each item to inspect supporting notes.',
    itemCount:4,
    showMeta:1,
    countSuffix:' items',
    note:'Collapsed by default.',
    t1:'Item 1 · Core fact',t2:'Item 2 · Preconditions',t3:'Item 3 · Edge cases',t4:'Item 4 · Alternatives',t5:'Item 5 · Extra',
    d1:'Key evidence summary.',d2:'Required context.',d3:'Boundary handling.',d4:'Alternative options.',d5:'Additional note.',
    m1:'Source: example log',m2:'Scope: general',m3:'Note: recheck outliers',m4:'Status: reference',m5:'Status: optional'
  })
  assert.equal(en.ui.p.title,'Detail List')
  assert(!hasCjk(en.ui))
  assert.match(renderCompiled(en),/<html lang="en">/)
})

test('stepper compiles with interactive controls, step bounds, variable total, and English params',()=>{
  const src=load('stepper')
  const def=compile(src)
  assert.equal(def.ui.p.title,'分步演示')
  assert.equal(def.defaults.total,4)
  assert.equal(def.initial.step,1)
  assert.deepEqual(def.controls.step,{min:1,max:4,step:1})

  const [prevBtn,nextBtn]=findAll(def.ui,'Button')
  assert(Number.isNaN(evaluate(prevBtn.p.value,{step:1})))
  assert.equal(evaluate(nextBtn.p.value,{step:1}),2)
  assert.equal(evaluate(prevBtn.p.value,{step:4}),3)
  assert(Number.isNaN(evaluate(nextBtn.p.value,{step:4})))
  assert.equal(findAll(def.ui,'Band').length,1)
  assert.equal(findAll(def.ui,'Slider').length,1)
  assert.equal(findAll(def.ui,'Reset').length,1)
  assert.equal(findAll(def.ui,'Steps').length,4)

  const two=compile(src,{total:2,start:2})
  assert.deepEqual(two.controls.step,{min:1,max:2,step:1})
  assert.equal(two.initial.step,2)
  const five=compile(src,{total:5,start:3})
  assert.deepEqual(five.controls.step,{min:1,max:5,step:1})
  assert.equal(five.initial.step,3)
  assert.throws(()=>compile(src,{total:4,start:5}))

  const en=compile(src,{
    title:'Step-by-Step Demo',
    intro:'Use Previous, Next, or the slider to inspect each step.',
    total:3,start:1,
    progressLabel:'Progress',stepLabel:'Step',prevLabel:'Previous',nextLabel:'Next',resetLabel:'First step',
    s1:'Define scope',s2:'Break down inputs',s3:'Verify output',s4:'Summarize',s5:'Review',
    d1:'Clarify goals and limits.',d2:'Separate constraints and assumptions.',d3:'Run checks and log output.',
    d4:'Review against goals.',d5:'Capture notes for reuse.'
  })
  assert.equal(en.ui.p.title,'Step-by-Step Demo')
  assert(!hasCjk(en.ui))
  assert.match(renderCompiled(en),/<html lang="en">/)
})

test('annotated-diagram compiles with 4 numbered callouts, feedback arc, selection state, and English params',()=>{
  const src=load('annotated-diagram')
  const def=compile(src)
  assert.equal(def.ui.p.title,'标注示意图')
  assert.equal(def.initial.sel,0)
  assert.deepEqual(def.controls.sel,{min:0,max:3,step:1})
  const [diagram]=findAll(def.ui,'Diagram')
  assert(diagram)
  assert.equal(diagram.p.width,460)
  assert.equal(diagram.p.height,168)
  assert.equal(findAll(diagram,'Rect').length,4)
  assert.equal(findAll(diagram,'Dot').length,6)
  assert.equal(findAll(diagram,'Arc').length,1)
  assert.equal(findAll(diagram,'Label').length,9)
  assert.equal(findAll(def.ui,'Choice').length,1)

  const custom=compile(src,{start:2,showFeedback:0,tone:3})
  assert.equal(custom.initial.sel,2)
  const arc=findAll(custom.ui,'Arc')[0]
  assert.equal(evaluate(arc.p.opacity,{sel:2}),0)

  const en=compile(src,{
    title:'Annotated Diagram',
    diagramLabel:'Four-stage schematic diagram with numbered callouts',
    choiceLabel:'Inspect callout',
    options:'1 · Input|2 · Process|3 · Check|4 · Output',
    feedbackLabel:'Revise on failure',
    note:'Select a numbered option above to highlight its node and explanation.',
    n1:'Input',n2:'Process',n3:'Check',n4:'Output',
    t1:'Receive input',t2:'Transform data',t3:'Validate rules',t4:'Deliver output',
    d1:'Gather request and required fields.',d2:'Apply deterministic steps.',
    d3:'Verify checks; loop back if needed.',d4:'Present results with assumptions.'
  })
  assert.equal(en.ui.p.title,'Annotated Diagram')
  assert(!hasCjk(en.ui))
  assert.match(renderCompiled(en),/<html lang="en">/)
})

test('pipeline accepts adjacent routes and rejects invented hops and cycles',()=>{
  const source=load('pipeline')
  const graph=findAll(compile(source).ui,'Graph')[0]
  assert.deepEqual(graph.p.rows[2],[0,2,3,5])
  assert.throws(()=>compile(source,{routes:'1,5;2,3,4,5;1,3,4,6'}),/Route must follow/)
  assert.throws(()=>compile(source,{edges:'1>3;2>3;3>4;4>5;4>6;5>1'}),/cycles/)
  assert.throws(()=>compile(source,{lanes:'A|B'}),/one label per lane/)
  const outline=findAll(compile(load('outline'),{sectionCount:2,briefs:'Alpha|Beta',badges:'3|5'}).ui,'Guide')[0]
  assert.equal(outline.children.length,2)
  assert.deepEqual(outline.p.options,['Alpha','Beta'])
})
