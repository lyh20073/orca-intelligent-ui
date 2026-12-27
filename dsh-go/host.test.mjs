import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import './build.mjs'

const dist=new URL('../dist/dsh-go-intelligent-ui/',import.meta.url)
const {apply}=await import(new URL('host.mjs',dist))
const scope={sessionId:'test'}
function register() {
  const handlers={}
  const dshGo=Object.fromEntries(['fence','on','canvas'].map(name=>[name,(id,fn)=>{handlers[name]=fn}]))
  apply({inject:([id],fn)=>{if(id==='dshGo')fn({dshGo})}})
  return {
    render:content=>handlers.fence({language:'intelligent-ui',content},scope),
    tap:({view},where=scope)=>handlers.on(where,{action:'show',value:view.children.at(-1).items[0].action.args}),
    feed:(emit,where=scope)=>handlers.canvas.data(where,emit)
  }
}

test('mobile package keeps the web slot and skill without a native bridge',()=>{
  let prompt,entry,slot
  const systemPrompt={getSectionOrder:()=>1,section:s=>prompt=s}
  apply({inject:([id],fn)=>{if(id==='systemPrompt')fn({systemPrompt,inject(){}})}})
  assert.match(prompt.text,/16 KiB/)
  const client=readFileSync(new URL('client.js',dist),'utf8')
  runInNewContext(client,{window:{__ModuleLoader__:{load:m=>entry=m}},TextEncoder})
  entry.factory(()=>({})).apply({slots:{inject:(_,fn)=>fn(),register:s=>slot=s}})
  assert.equal(slot.key,'intelligent-ui')
  assert.equal(slot.name,'conversation.chat.markdown.fence')
  assert.doesNotMatch(client,/dsh-index\.json/)
})

test('fence and open action preserve the declaration, reject session changes and invalid sources',()=>{
  const {render,tap}=register()
  const source='{"use":"window-overlap"}'
  const result=render(source)
  assert.equal(result.data.shift,2)
  assert.deepEqual(tap(result),{open:{page:'canvas:preview',params:{source}}})
  assert.ok(tap(result,{sessionId:'other'}).toast)
  for(const invalid of ['<UI title="A"><Text>{process.env}</Text></UI>','{"use":"../../private"}','图'.repeat(5500),'{"jsx":"<UI title=\\"X\\"><Use id=\\"personal:secret\\"/></UI>"}'])
    assert.equal(render(invalid).type,'text')
})

test('larger figures use the selected canvas feed with matching token and disposal',()=>{
  const {render,tap,feed}=register()
  const source='<UI title="Plot"><Text>'+'画'.repeat(400)+'</Text></UI>'
  const result=render(source)
  const {token}=tap(result).open.params
  assert.ok(token)
  const seen=[]
  const unsubscribe=feed(data=>seen.push(data))
  assert.deepEqual(seen,[{source,token}])
  const other=[]
  const close=feed(data=>other.push(data))
  feed(()=>assert.fail('unrelated session'),{sessionId:'other'})
  tap(render(source+' '))
  assert.deepEqual(seen,other)
  assert.equal(seen.length,2)
  close()
  tap(result)
  assert.equal(seen.length,3)
  assert.equal(other.length,2)
  unsubscribe()
  tap(render(source+' '))
  assert.equal(seen.length,3)
  for(let i=0;i<64;i++) render('{"use":"metric"}')
  assert.ok(tap(result).toast)
})

test('oversized native trees and complex diagrams have a usable full viewer',()=>{
  const {render,tap}=register()
  for(const source of ['{"use":"wave"}','<UI title="Dense">'+('<Stack><Text>A</Text><Text>B</Text></Stack>').repeat(23)+'</UI>']){
    const result=render(source)
    assert.equal(result.view.children.length,2)
    assert.equal(result.view.children[0].type,'text')
    assert.equal(tap(result).open.page,'canvas:preview')
  }
})
