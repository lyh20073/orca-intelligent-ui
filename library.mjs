import {readFileSync} from 'node:fs'
import {listArgs,load,save} from './engine/library.mjs'
import {compile} from './engine/compiler.mjs'

import {componentSource} from './engine/component-files.mjs'
import {answers,answerPolicy} from './scripts/orca-preferences.mjs'

const [action,id,file]=process.argv.slice(2)
let result
if(action==='--settings'){
  const current=answers.readPreferences()
  if(current.error)throw Error(current.error)
  if(!id)result=current.values
  else{
    if(!['on','off'].includes(file)||process.argv.length!==5)throw Error('Expected --settings organizeAnswers|answerOutline|designFirst on|off')
    result=answers.writePreferences({key:id,value:file==='on',revision:current.revision}).values
  }
}
else if(action==='--list') result=listArgs(process.argv.slice(3))
else if(action==='--save'||action==='--save-designed'){
  const automatic=action==='--save-designed'
  if(automatic&&!answerPolicy().designFirst)throw Error('Automatic personal library saves are disabled')
  result=save(id,readFileSync(file??0,'utf8'),undefined,automatic)
}
else if(action==='--use'||action==='--compose') {
  // Snapshot the declaration so reopened messages need no filesystem access.
  const jsx=action==='--use'?load(id):readFileSync(id??0,'utf8')
  const components=Object.create(null)
  const {defaults:params}=compile(jsx,{},false,undefined,{},undefined,{
    remaining:16,path:[],resolve(key){
      const source=componentSource(key)
      if(!key.startsWith('basic:')){
        let basic
        try{basic=load('basic:'+key)}catch{}
        if(basic!==source)components[key]=source
      }
      return source
    }
  })
  result={jsx,params,...(Object.keys(components).length&&{components})}
  if(Buffer.byteLength(JSON.stringify(result))>131072) throw Error('Figure too large for chat')
} else throw Error('Expected --list [keyword] [basic|advanced], --use id or --save id [file]')
console.log(JSON.stringify(result))
