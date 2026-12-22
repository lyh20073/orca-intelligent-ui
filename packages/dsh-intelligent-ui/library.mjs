import {readFileSync} from 'node:fs'
import {listArgs,load,save} from './engine/library.mjs'
import {compile} from './engine/compiler.mjs'

const [action,id,file]=process.argv.slice(2)
let result
if(action==='--list') result=listArgs(process.argv.slice(3))
else if(action==='--save') result=save(id,readFileSync(file??0,'utf8'))
else if(action==='--use') {
  // Snapshot the declaration so reopened messages need no filesystem access.
  const jsx=load(id)
  const {defaults:params}=compile(jsx)
  result={jsx,params}
  if(Buffer.byteLength(JSON.stringify(result))>131072) throw Error('Figure too large for chat')
} else throw Error('Expected --list [keyword] [basic|advanced], --use id or --save id [file]')
console.log(JSON.stringify(result))
