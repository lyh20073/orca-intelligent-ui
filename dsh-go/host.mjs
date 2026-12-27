import {randomUUID} from 'node:crypto'
import {apply as webHost} from './web-host.mjs'
import {compile} from './engine/compiler.mjs'
import catalog from './catalog.json' with {type:'json'}
import {nativeView,nativeData} from './native.mjs'
import {parseFigure} from './parse.mjs'

export const name='dsh-intelligent-ui'
const bytes=value=>Buffer.byteLength(JSON.stringify(value))
const session=scope=>JSON.stringify([scope.backend??'dsh',scope.sessionId??''])
const english=event=>event?.locale?.startsWith('en')
const note=text=>({v:2,type:'text',text})

// Count typed nodes the same way as the bridge so Flutter never truncates a figure.
function fits(view) {
  let count=0
  function visit(node,depth) {
    if(!node || typeof node!=='object') return true
    if(typeof node.type==='string' && (++count>60 || ++depth>6 || node.children?.length>32))return false
    return Object.values(node).every(child=>visit(child,depth))
  }
  return bytes(view)<=16384 && visit(view,0)
}

export function apply(ctx) {
  ctx.inject(['systemPrompt'],webHost)
  ctx.inject(['dshGo'],({dshGo})=>{
    // Cache only in this plugin instance. The bridge also caches up to 64 closed fences.
    const figures=new Map(), selected=new Map(), subscribers=new Map()
    dshGo.fence('figure',({language,content},scope={},event)=>{
      const en=english(event)
      if(language!=='intelligent-ui'||typeof content!=='string'||Buffer.byteLength(content)>16384||bytes({source:content})>32000)
        return note(en?'Use a smaller intelligent-ui block.':'请使用不超过 16 KiB 的 intelligent-ui 图块。')
      let compiled
      try {
        compiled=parseFigure(content,compile,catalog.templates,catalog.demos,catalog.aliases)
      } catch {
        return note(en?'Invalid figure. Check the source.':'图解声明无效，请检查源码。')
      }
      const title=compiled.ui.p.title.slice(0,120)
      const token=randomUUID()
      if(figures.size>=64)figures.delete(figures.keys().next().value)
      figures.set(token,{source:content,key:session(scope)})
      const button={type:'actions',items:[{label:en?'Full figure':'完整图解',icon:'chart',action:{id:'show',args:{token}}}]}
      try {
        const view=nativeView(compiled)
        const data=nativeData(compiled)
        // NativeFenceBlock hides the plugin view title.
        view.children.unshift({type:'text',text:title})
        view.children.push(button)
        if(fits(view)&&bytes(data)<=32768)return {view,data}
      } catch {
        // Complex graphics keep the original declaration in the offline viewer.
      }
      return {view:{v:2,type:'stack',children:[
        {type:'text',text:title+'\n'+(en?'Open below or switch to DSH Web.':'点下方按钮查看交互图，也可切换至网页版。')},button
      ]}}
    })
    dshGo.on('figure',(scope,event)=>{
      const token=event.value?.token
      const item=figures.get(token)
      const key=session(scope)
      if(event.action!=='show'||!item||item.key!==key)
        return {toast:english(event)?'Reopen the message or use DSH Web.':'请重新打开消息或使用网页版。'}
      const {source}=item
      let params={source}
      if(source.length>512 || bytes(params)>1024) {
        params={token}
        if(selected.size>=64)selected.delete(selected.keys().next().value)
        selected.set(key,token)
        for(const [emit,sessionKey] of subscribers)if(sessionKey===key)emit({source,token})
      }
      return {open:{page:'canvas:preview',params}}
    })
    dshGo.canvas('preview',{data(scope,emit){
      const key=session(scope)
      // The bridge can keep separate feeds for each locale in the same session.
      subscribers.set(emit,key)
      const token=selected.get(key)
      const item=figures.get(token)
      if(item)emit({source:item.source,token})
      return ()=>{subscribers.delete(emit)}
    }})
  })
}
