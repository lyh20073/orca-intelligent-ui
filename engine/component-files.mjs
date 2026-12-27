import {createHash} from 'node:crypto'
import {lstatSync,readdirSync,readFileSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import assert from 'node:assert/strict'
// Keep local components outside both chat scratch and the versioned installation.
const base=join(homedir(),'.agents','intelligent-ui')
const dir=join(base,'components')
const basic=fileURLToPath(new URL('../basic/',import.meta.url))
const normalize=s=>s.trim().replaceAll('\r\n','\n')
export const aliases={'window-overlap':'interval-relation','area-ratio':'ratio-product'}
const originals={'area-ratio':'7ef547cd8df1968623a4fd6f7153d3d6a13832101672664ee540d87d58fb23db','window-overlap':'20560679866125851b267d77e454e49b325cfcd095ea2041c5f48e19e858f87f'}
function original(id,source) {
  return Object.hasOwn(aliases,id) &&
    createHash('sha256').update(normalize(source)).digest('hex')===originals[id]
}
function checkDir() {
  for (const path of [base,dir]) {
    const info=lstatSync(path,{throwIfNoEntry:false})
    if (!info) return false
    assert(info.isDirectory(),'Expected a real component directory')
  }
  return true
}
function pathFor(id,root=dir) {
  assert(typeof id==='string' && /^[a-z][a-z0-9-]{0,47}$/.test(id) &&
    !/^(con|prn|aux|nul|com\d|lpt\d)$/.test(id),'Use a short lowercase component id')
  return join(root,id+'.jsx')
}
function entries(root=dir) {
  if(root===dir && !checkDir()) return []
  return readdirSync(root).filter(f=>f.endsWith('.jsx')).sort().map(f=>f.slice(0,-4))
}
function read(id,root) {
  const file=pathFor(id,root)
  const info=lstatSync(file,{throwIfNoEntry:false})
  assert(info && info.isFile() && info.size<=128*1024,'Missing or invalid component: '+id)
  return readFileSync(file,'utf8')
}
export function load(id,onPersonal) {
  if(typeof id==='string' && id.startsWith('basic:')) return read(id.slice(6),basic)
  // Old calls keep their local meaning when a new bundled name collides.
  const local=checkDir() && lstatSync(pathFor(id),{throwIfNoEntry:false})
  if(local) {
    const source=read(id,dir)
    if(!original(id,source)){
      onPersonal?.(id)
      return source
    }
  }
  return read(Object.hasOwn(aliases,id)?aliases[id]:id,basic)
}

export {dir,basic,normalize,original,checkDir,pathFor,entries,read}

// Keep old bare Use IDs bound to bundled components if a personal name collides.
export function componentSource(id,onPersonal){
  if(id.startsWith('personal:')){
    assert(checkDir(),'Missing personal library')
    const name=id.slice(9),source=read(name,dir)
    onPersonal?.(name)
    return source
  }
  if(id.startsWith('basic:'))return load(id)
  return lstatSync(pathFor(id,basic),{throwIfNoEntry:false})?read(id,basic):load(id,onPersonal)
}
