export function parseFigure(code,compile,templates,demos,aliases) {
  if (typeof code!=='string' || new TextEncoder().encode(code).length>131072) throw Error('Invalid figure size')
  const source=code.trim()
  // Chat declarations may only resolve bundled templates or an explicit snapshot.
  const build=(jsx,params,pieces={})=>compile(jsx,params,false,undefined,{},undefined,{
    remaining:16,path:[],resolve(id){
      const name=id.replace(/^basic:/,'')
      if(Object.hasOwn(templates,name))return templates[name]
      return !id.startsWith('basic:')&&Object.hasOwn(pieces,id)?pieces[id]:undefined
    }
  })
  if (source.startsWith('<')) return build(source)
  const spec=JSON.parse(source)
  if (spec && typeof spec.jsx==='string' && Object.keys(spec).every(k=>['jsx','params','components'].includes(k))){
    const pieces=spec.components??{}
    if(typeof pieces!=='object'||Array.isArray(pieces)||Object.keys(pieces).length>16)throw Error('Invalid component snapshot')
    return build(spec.jsx,spec.params,pieces)
  }
  if (!spec || typeof spec.use!=='string' || Object.keys(spec).some(k=>k!=='use' && k!=='params'))
    throw Error('Unknown template')
  const id=Object.hasOwn(aliases,spec.use)?aliases[spec.use]:spec.use
  const key=id.startsWith('basic:')?id.slice(6):id
  if(Object.hasOwn(templates,key)) return build(templates[key],spec.params)
  // Preserve older messages without listing demos as reusable components.
  if(Object.hasOwn(demos,id)) return build(demos[id],spec.params)
  throw Error('Unknown template')
}
