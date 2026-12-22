import {buildCatalog} from './catalog.mjs'
import {exportTools} from '../intelligent-ui/engine/export.mjs'
import {readFileSync,writeFileSync} from 'node:fs'
import {mount} from '../intelligent-ui/engine/runtime.mjs'
import {drawRelation} from '../intelligent-ui/engine/relations.mjs'
import {drawPlot} from '../intelligent-ui/engine/plot.mjs'
import {evaluate} from '../intelligent-ui/engine/expressions.mjs'
const read=f=>readFileSync(new URL(f,import.meta.url),'utf8')
const version=JSON.parse(read('../orca-plugin.json')).version
for(const file of ['../package.json','../intelligent-ui/package.json','../intelligent-ui/package-lock.json']){
  if(JSON.parse(read(file)).version!==version)throw Error('Version mismatch in '+file)
}
const html=read('layout.html').replaceAll('@@version@@',version).replace('/*theme*/',()=>read('../intelligent-ui/engine/theme.css'))
  .replace('/*engine*/',()=>[exportTools,mount,drawRelation,drawPlot,evaluate].join('\n'))
writeFileSync(new URL('panel.html',import.meta.url),html)

buildCatalog()
