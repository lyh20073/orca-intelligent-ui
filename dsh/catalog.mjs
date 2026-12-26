import {buildCatalog} from '../plugin/catalog.mjs'
import {exportTools} from '../intelligent-ui/engine/export.mjs'
import {aliases} from '../intelligent-ui/engine/library.mjs'
import {readFileSync} from 'node:fs'
import assert from 'node:assert/strict'
import {compile} from '../intelligent-ui/engine/compiler.mjs'
import {arity,expression,evaluate} from '../intelligent-ui/engine/expressions.mjs'
import {mount} from '../intelligent-ui/engine/runtime.mjs'
import {drawPlot} from '../intelligent-ui/engine/plot.mjs'
import {drawRelation} from '../intelligent-ui/engine/relations.mjs'
import {parseFigure} from './parse.mjs'

const read=f=>readFileSync(new URL(f,import.meta.url),'utf8').replaceAll('\r\n','\n')
export const templates={}
export const demos={}
export const catalog=[]
for(const {id,title} of buildCatalog()) {
  templates[id]=read('../intelligent-ui/basic/'+id+'.jsx')
  catalog.push('- '+title+' '+id)
}
for(const name of JSON.parse(read('../orca-plugin.json')).contributes.settings.find(s=>s.key==='sample').enum) {
  demos[name]=read('../examples/'+name+'.jsx')
  compile(demos[name])
}
// Bundle only the declarative compiler and the two vendored parsers. No Node APIs in chat.
const compiler=read('../intelligent-ui/engine/compiler.mjs')
const declarations=compiler.match(/const parser = [^]*?(?=export function compile\()/)?.[0]
assert(declarations)
const vendor=name=>`(function(module,require){const exports=module.exports;
${read('../intelligent-ui/vendor/'+name+'.cjs')}
return module.exports})({exports:{}},id=>modules[id])`
export const compilerBundle=`const modules=Object.create(null)
const acorn=modules['./acorn.cjs']=${vendor('acorn')}
modules['./xhtml.cjs']=${vendor('xhtml')}
const jsx=${vendor('jsx')}
const arity=${JSON.stringify(arity)}
const templates=${JSON.stringify(templates)}
const componentSource=id=>{const key=id.replace(/^basic:/,'');return Object.hasOwn(templates,key)?templates[key]:undefined}
${declarations}
${expression}
${evaluate}
${compile.toString().replace('Buffer.byteLength(source)','new TextEncoder().encode(source).length')}
${exportTools}
${drawPlot}
${drawRelation}
${mount}
${parseFigure}
const demos=${JSON.stringify(demos)}
const aliases=${JSON.stringify(aliases)}
`
