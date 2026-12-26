import test from 'node:test'
import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { compile } from '../intelligent-ui/engine/compiler.mjs'
import { nativeData, nativeView } from './native.mjs'

const example = file => compile(readFileSync(new URL('../' + file + '.jsx', import.meta.url),'utf8'))
const interval = example('intelligent-ui/basic/interval-relation')
const linked = example('examples/linked-controls')
const plot = points => compile(`<UI title="Data" source="Sample">
  <Table label="Samples" columns="x|y" rows="0|2;1|3"/>
  <Plot xMin={0} xMax={3} yMin={0} yMax={5}><Series label="Y" points={${points}}/></Plot>
</UI>`)
const dataView = plot('[[0,2],[1,3],[2,5]]')

test('controls preserve index values and use panel-local formulas', () => {
  const data = nativeData(linked)
  assert.equal(data.level, '4')
  assert.equal(linked.initial.level, 4)
  const [,choice,slider,total] = nativeView(linked).children[0].children
  assert.equal(choice.options[4].value, data.level)
  assert.equal(slider.bind, 'data.size')
  assert.equal(total.value['='], '((data.level+1)*data.size)')
  const simple = compile('<UI title="Size"><State name="n" initial={3}/><Text>Length {n} mm</Text></UI>')
  assert.deepEqual(nativeView(simple).children[0], {type:'metric',label:'Length (mm)',value:{'=':'data.n'}})
  assert.equal(nativeView(interval).children[2].children[1].items[1][1]['='], '(data.shift+4)')
})

test('tabular values, chart coordinates and source are preserved', () => {
  const [table,chart,source] = nativeView(dataView).children
  assert.deepEqual(table.children[1].rows, [['0','2'],['1','3']])
  assert.deepEqual(chart.categories, ['0','1','2'])
  assert.deepEqual(chart.series, [{name:'Y',values:[2,3,5]}])
  assert.equal(source.text, 'Sample')
})

test('unsupported semantics and excessive expressions trigger full fallback', () => {
  for (const page of [plot('[[0,2],[1,3],[3,5]]'),example('examples/series'),example('examples/relations')]) {
    assert.throws(() => nativeView(page), /Unsupported/)
  }
  const cycle = structuredClone(linked)
  cycle.derived = [['total',['get','total']]]
  assert.throws(() => nativeView(cycle), /budget/)
  const bad = structuredClone(linked)
  bad.ui.children[0].children[1].p.bind = 'constructor'
  assert.throws(() => nativeView(bad), /binding/)
})

const sdk = new URL('../.scratch/dsh-go-upstream/sdk/plugin-kit/lib/', import.meta.url)
test('upstream plugin-kit accepts panels and computes updated draft values', {skip: !existsSync(sdk)}, async () => {
  const {checkView} = await import(new URL('view-check.js',sdk))
  const {evaluateFormula} = await import(new URL('formula.js',sdk))
  for (const page of [interval,linked,dataView,example('examples/summary-card'),example('examples/scale-comparison')]) {
    const result = checkView(nativeView(page), {data:nativeData(page)})
    assert.equal(result.ok, true, JSON.stringify(result.issues))
    assert.equal(result.placeholders + result.truncated + result.empty, 0)
    assert.ok(result.issues.every(i => /accent|palette/.test(i.path)), JSON.stringify(result.issues))
  }
  const total = nativeView(linked).children[0].children[3]
  assert.equal(evaluateFormula(total.value['='], {level:'2',size:144}),432)
  const [,overlap,gap] = nativeView(interval).children.at(-1).children
  for (const [shift,a,b] of [[2,2,0],[4,0,0],[7,0,3]]) {
    assert.equal(evaluateFormula(overlap.value['='],{shift}),a)
    assert.equal(evaluateFormula(gap.value['='],{shift}),b)
  }
})
