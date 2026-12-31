// Keep labels in normal HTML so they wrap and remain legible on a narrow screen.
export function drawRelation(parent,tag,p,{element,updates,read,format,color,children,cleanup,drag,set,state,controls,en}) {
  if(tag==='Graph' || tag==='Sequence'){
    const figure=element(parent,'figure')
    const scroll=element(figure,'div')
    scroll.className='scroll'
    if(p.matrixOnly)scroll.hidden=true
    const svg=element(scroll,'svg',undefined,'svg')
    svg.setAttribute('role',p.bind?'group':'img')
    svg.setAttribute('aria-label',p.label)
    const add=(tag,attrs,text)=>{
      const el=element(svg,tag,text,'svg')
      for(const [k,v] of Object.entries(attrs))el.setAttribute(k,v)
      return el
    }
    const text=(x,y,label,cap,parent=svg)=>{
      const el=element(parent,'text',label,'svg')
      for(const [k,v] of Object.entries({x,y,'text-anchor':'middle',fill:'currentColor','font-size':13}))el.setAttribute(k,v)
      if(label.replace(/[^\x00-\x7f]/g,'xx').length*7>cap){
        el.setAttribute('lengthAdjust','spacingAndGlyphs')
        el.setAttribute('textLength',cap)
      }
    }
    const seq=tag==='Sequence',n=p.nodes.length
    const hasLinks=!seq && p.edges.some(e=>e[3])
    const ranks=p.nodes.map(()=>0)
    const ids=p.ids??p.nodes
    const order=p.nodes.map((_,i)=>i).sort((a,b)=>ids[a]<ids[b]?-1:ids[a]>ids[b]?1:a-b)
    if(!seq){
      const degree=p.nodes.map(()=>0)
      for(const [a,b] of p.edges)if(a!==b)degree[b]++
      const queue=order.filter(i=>!degree[i])
      for(const a of queue)for(const [u,v] of p.edges)if(u===a && u!==v){
        ranks[v]=Math.max(ranks[v],ranks[u]+1)
        if(!--degree[v])queue.push(v)
      }
      // Cyclic components have no topological order. Keep them on stable, routable rows.
      if(queue.length<n)for(const i of order)if(degree[i])ranks[i]=queue.length?1+Math.max(...queue.map(j=>ranks[j])):0
    }
    const maxRank=Math.max(...ranks)
    const layers=Array.from({length:maxRank+1},(_,r)=>order.filter(i=>ranks[i]===r))
    const idPos=new Map(order.map((id,k)=>[id,k]))
    const countCross=list=>{
      const pos=new Map()
      list.forEach((row,ri)=>row.forEach((id,ci)=>pos.set(id,[ri,ci])))
      let c=0
      for(let i=0;i<p.edges.length;i++){
        const [a,b]=p.edges[i]
        if(a===b)continue
        const [ra,ca]=pos.get(a),[rb,cb]=pos.get(b)
        if(Math.abs(ra-rb)!==1)continue
        const r0=ra<rb?ra:rb,x0=ra<rb?ca:cb,x1=ra<rb?cb:ca
        for(let j=i+1;j<p.edges.length;j++){
          const [u,v]=p.edges[j]
          if(u===v)continue
          const [ru,cu]=pos.get(u),[rv,cv]=pos.get(v)
          if(Math.abs(ru-rv)!==1)continue
          const s0=ru<rv?ru:rv,y0=ru<rv?cu:cv,y1=ru<rv?cv:cu
          if(r0===s0 && (x0-y0)*(x1-y1)<0)c++
        }
      }
      return c
    }
    const sortLayer=(r,dir)=>{
      const layer=layers[r]
      if(layer.length<2)return
      const scored=layer.map(v=>{
        const nbrs=[]
        for(const [a,b] of p.edges)if(a!==b){
          if(dir>0 && b===v && ranks[a]<r)nbrs.push(a)
          else if(dir<0 && a===v && ranks[b]>r)nbrs.push(b)
        }
        const near=nbrs.filter(u=>Math.abs(ranks[u]-r)===1)
        const use=near.length?near:nbrs
        const s=use.length?use.reduce((sum,u)=>{
          const lr=layers[ranks[u]]
          return sum+lr.indexOf(u)/Math.max(1,lr.length-1)
        },0)/use.length:null
        return {v,s,k:idPos.get(v)}
      })
      scored.sort((x,y)=>x.s===null&&y.s===null?x.k-y.k:x.s===null?1:y.s===null?-1:x.s-y.s||x.k-y.k)
      layers[r]=scored.map(x=>x.v)
    }
    if(!seq && maxRank>0){
      // Keep top layer order fixed; reduce downstream crossings via barycenter + bounded local refinement.
      for(let r=1;r<=maxRank;r++)sortLayer(r,1)
      let bestCross=countCross(layers)
      for(let r=maxRank-1;r>=1 && bestCross>0;r--){
        const prev=layers[r]
        sortLayer(r,-1)
        const nextCross=countCross(layers)
        if(nextCross<bestCross)bestCross=nextCross
        else layers[r]=prev
      }
    }
    if(p.layout==='pipeline'){
      figure.className='pipe-view'
      const toolbar=element(figure,'div')
      toolbar.className='pipe-tools'
      const routeKey=p.key+'route'
      const tabs=(p.options??[]).map((label,i)=>{
        const tab=element(toolbar,'button',label)
        tab.type='button'
        tab.onclick=()=>{state[routeKey]=i;state[p.key]=p.rows[i][0];sync()}
        return tab
      })
      const pause=element(toolbar,'button')
      pause.type='button'
      pause.className='pipe-motion'
      let paused=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches??false
      function motion(){
        figure.classList.toggle('flowing',!paused)
        pause.textContent=paused?(en?'▶ Play':'▶ 播放'):(en?'Ⅱ Pause':'Ⅱ 暂停')
      }
      pause.onclick=()=>{paused=!paused;motion()}
      motion()
      figure.append(scroll)
      scroll.className='pipe-stage'
      svg.setAttribute('aria-hidden','true')
      const nodes=[]
      for(const [r,group] of layers.entries()){
        const lane=element(scroll,'div')
        lane.className='pipe-lane'
        lane.style.setProperty('--ink',color(r%5+1))
        element(lane,'strong',String(r+1).padStart(2,'0')+'  '+(p.labels?.[r]??(en?'Stage':'阶段')))
        const stack=element(lane,'div')
        stack.className='pipe-stack'
        for(const i of group){
          const card=element(stack,'button')
          nodes[i]=card
          card.type='button'
          element(card,'strong',p.nodes[i])
          if(p.panels?.[i].includes('~'))element(card,'span',p.panels[i].split('~')[0]).className='sub'
          card.onclick=()=>{state[p.key]=i;sync()}
        }
      }
      const lines=p.edges.map(()=>[add('path',{fill:'none'}),add('path',{})])
      const focus=element(figure,'div')
      focus.className='guide-focus'
      focus.setAttribute('aria-live','polite')
      const title=element(focus,'strong')
      const text=element(focus,'div')
      const links=element(focus,'div')
      links.className='pipe-links'
      element(figure,'figcaption',p.label)
      let lastActive
      function sync(){
        const external=p.active===undefined?0:read(p.active)
        if(external!==lastActive&&nodes[external-1])state[p.key]=external-1
        lastActive=external
        if(!nodes[state[p.key]])state[p.key]=0
        if(!tabs[state[routeKey]])state[routeKey]=0
        const id=state[p.key],route=p.rows?.[state[routeKey]]
        const ink=color(ranks[id]%5+1)
        focus.style.setProperty('--ink',ink)
        tabs.forEach((t,i)=>t.setAttribute('aria-pressed',String(i===state[routeKey])))
        nodes.forEach((node,i)=>{
          node.setAttribute('aria-pressed',String(i===id))
          node.classList.toggle('off-path',!!route&&!route.includes(i)&&id!==i)
        })
        title.textContent=p.nodes[id]
        text.textContent=p.panels?.[id].split('~').at(-1)??''
        links.textContent=''
        p.edges.forEach(([a,b,label],i)=>{
          const active=route?route.some((v,j)=>v===a&&route[j+1]===b):a===id||b===id
          const [line,arrow]=lines[i]
          const stroke=active?color(1):'var(--sub)'
          line.setAttribute('stroke',stroke)
          line.setAttribute('class',active?'pipe-live':'pipe-idle')
          arrow.setAttribute('fill',stroke)
          arrow.setAttribute('opacity',active?1:.42)
          if(a===id||b===id){
            const btn=element(links,'button',p.nodes[a]+' → '+p.nodes[b]+(label?' · '+label:''))
            btn.type='button'
            btn.onclick=()=>nodes[a===id?b:a].click()
          }
        })
      }
      function position(){
        const box=scroll.getBoundingClientRect()
        if(!box.width||!box.height)return
        svg.setAttribute('viewBox','0 0 '+box.width+' '+box.height)
        const vertical=scroll.classList.contains('vertical')
        const rects=nodes.map(node=>node.getBoundingClientRect())
        p.edges.forEach(([a,b],i)=>{
          const u=rects[a],v=rects[b]
          const x=(vertical?u.left+u.width/2:u.right)-box.left
          const y=(vertical?u.bottom:u.top+u.height/2)-box.top
          const X=(vertical?v.left+v.width/2:v.left)-box.left
          const Y=(vertical?v.top:v.top+v.height/2)-box.top
          const mid=vertical?(y+Y)/2:(x+X)/2
          const [line,arrow]=lines[i]
          line.setAttribute('d','M'+x+' '+y+' C'+(vertical?[x,mid,X,mid]:[mid,y,mid,Y]).join(' ')+' '+X+' '+Y)
          arrow.setAttribute('d','M'+X+' '+Y+(vertical?'l-4 -8h8z':'l-8 -4v8z'))
        })
      }
      const observer=new ResizeObserver(()=>{
        scroll.classList.toggle('vertical',scroll.clientWidth<layers.length*148)
        position()
      })
      for(const el of [scroll,...nodes])observer.observe(el)
      for(const stack of scroll.querySelectorAll('.pipe-stack'))stack.onscroll=position
      cleanup.push(()=>observer.disconnect())
      updates.push(sync)
      return
    }
    const rows=[]
    for(const layer of layers){
      const row=layer.slice()
      while(row.length)rows.push(row.splice(0,2))
    }
    if(!seq && rows.length>1){
      let bestCross=countCross(rows)
      for(let r=1;r<rows.length && bestCross>0;r++)if(rows[r].length===2){
        rows[r].reverse()
        const c=countCross(rows)
        if(c<bestCross)bestCross=c
        else rows[r].reverse()
      }
    }
    const w=seq?n*128:320
    const h=seq?70+p.edges.length*56:rows.length*112+8
    svg.setAttribute('viewBox','0 0 '+w+' '+h)
    svg.style.cssText='display:block;width:100%;min-width:'+Math.round(w*.86)+'px;max-width:'+Math.round(w*1.35)+'px;margin:auto'
    const coords=p.nodes.map((_,i)=>{
      if(seq)return [64+i*128,26]
      const index=rows.findIndex(row=>row.includes(i)),row=rows[index]
      return [row.length===1?160:94+132*row.indexOf(i),60+index*112]
    })
    const layoutPos=new Map()
    rows.forEach((row,ri)=>row.forEach((id,ci)=>layoutPos.set(id,ri*10+ci)))
    if(seq)for(const [x] of coords)add('line',{x1:x,x2:x,y1:45,y2:h-8,stroke:'var(--sub)','stroke-dasharray':'4 5'})
    const stMeta={
      blocked:[en?'Blocked':'受阻',color(2)],
      met:[en?'Met':'已满足',color(1)],
      running:[en?'Running':'进行中',color(5)],
      failed:[en?'Failed':'失败',color(4)],
      unknown:[en?'Unknown':'未知','var(--sub,#596574)']
    }
    const stOf=link=>link?.state&&Object.hasOwn(stMeta,link.state)?link.state:'unknown'
    const drawMark=(host,st,cx,cy,s=1)=>{
      const [,tone]=stMeta[st]
      const mk=(t,a,txt)=>{const e=element(host,t,txt,'svg');for(const [k,v] of Object.entries(a))e.setAttribute(k,v);return e}
      const c=mk('circle',{cx,cy,r:7*s,fill:'var(--bg,#fff)',stroke:tone,'stroke-width':1.4})
      if(st==='unknown')c.setAttribute('stroke-dasharray','2.5 2')
      if(st==='blocked')mk('line',{x1:cx-3.1*s,y1:cy,x2:cx+3.1*s,y2:cy,stroke:tone,'stroke-width':1.9*s,'stroke-linecap':'round'})
      else if(st==='met')mk('polyline',{points:(cx-3*s)+','+(cy+.3*s)+' '+(cx-.8*s)+','+(cy+2.5*s)+' '+(cx+3.2*s)+','+(cy-2.2*s),fill:'none',stroke:tone,'stroke-width':1.7*s,'stroke-linecap':'round','stroke-linejoin':'round'})
      else if(st==='running')mk('polygon',{points:(cx-1.9*s)+','+(cy-3*s)+' '+(cx+3.3*s)+','+cy+' '+(cx-1.9*s)+','+(cy+3*s),fill:tone})
      else if(st==='failed'){
        mk('line',{x1:cx-2.4*s,y1:cy-2.4*s,x2:cx+2.4*s,y2:cy+2.4*s,stroke:tone,'stroke-width':1.6*s,'stroke-linecap':'round'})
        mk('line',{x1:cx+2.4*s,y1:cy-2.4*s,x2:cx-2.4*s,y2:cy+2.4*s,stroke:tone,'stroke-width':1.6*s,'stroke-linecap':'round'})
      }else mk('text',{x:cx,y:cy+3.4*s,'text-anchor':'middle',fill:tone,'font-size':10*s,'font-weight':700},'?')
      return c
    }
    const htmlMark=(host,st)=>{
      const ic=element(host,'svg',undefined,'svg')
      ic.setAttribute('viewBox','0 0 18 18')
      ic.setAttribute('width','16')
      ic.setAttribute('height','16')
      ic.setAttribute('aria-hidden','true')
      ic.setAttribute('class','rel-ico rel-st-'+st)
      drawMark(ic,st,9,9,1)
      return ic
    }
    const dup=i=>p.nodes.indexOf(p.nodes[i])!==p.nodes.lastIndexOf(p.nodes[i])
    const nodeName=i=>dup(i)?'#'+(i+1)+' '+p.nodes[i]:p.nodes[i]
    const credLabel=link=>link?.status==='verified'?(en?'Verified':'已核实'):(en?'Inferred':'推测')
    const highlights=[],edges=[],list=!seq && !hasLinks && p.edges.some(e=>e[2])?element(figure,'ol'):null
    if(list)list.style.overflowWrap='anywhere'
    let selectedEdge=-1,lastActive=null,localNode=-1
    const edgeByPair=new Map()
    const laneSlot=[0,0]
    const pickTarget=(a,b)=>p.indices?.[a]>0?p.indices[a]:p.indices?.[b]>0?p.indices[b]:0
    const clearSelection=()=>{
      selectedEdge=-1
      localNode=-1
      if(p.bind){lastActive=0;set(p.bind,0)}
      else syncGraph()
    }
    const toggleNode=i=>{
      selectedEdge=-1
      if(p.bind && p.indices?.[i]>0){
        const val=state[p.bind]===p.indices[i]?0:p.indices[i]
        lastActive=val
        set(p.bind,val)
      }else if(!p.bind){
        localNode=localNode===i?-1:i
        syncGraph()
      }
    }
    const toggleEdge=i=>{
      const edge=edges[i]
      if(!edge)return
      if(selectedEdge===i){clearSelection();return}
      selectedEdge=i
      localNode=-1
      if(p.bind){
        if(p.edgeKey)state[p.edgeKey]=edge.link.from+'>'+edge.link.to
        const val=pickTarget(edge.a,edge.b)
        lastActive=val
        set(p.bind,val)
      }else syncGraph()
    }
    const onActivate=(el,fn,clearOnEsc=true)=>{
      el.onkeydown=e=>{
        if(e.key==='Enter'||e.key===' '){e.preventDefault();fn()}
        else if(clearOnEsc && e.key==='Escape'){e.preventDefault();clearSelection()}
      }
    }
    p.edges.forEach(([a,b,label,link],i)=>{
      let [x,y]=coords[a],[u,v]=coords[b]
      if(seq)y=v=84+i*56
      const ink=color(1),self=a===b
      let d,angle,mx,my
      if(self){
        const side=seq && a===n-1?-1:1
        if(seq){
          d='M'+x+' '+y+'h'+48*side+'v16H'+x
          u=x;v=y+16;angle=side===1?Math.PI:0;mx=x+side*25;my=y-7
        }else{
          d='M'+(x-14)+' '+(y-18)+'v-24h28v24'
          u=x+14;v=y-18;angle=Math.PI/2;mx=x;my=y-42
        }
      }else if(!seq&&Math.abs(v-y)===112){
        const sign=Math.sign(v-y)
        const reverse=p.edges.some(([c,d])=>c===b&&d===a)
        const offset=reverse?sign*9:0
        const inset=18*(u-x)/112
        x+=offset+inset;u+=offset-inset
        y+=sign*18;v-=sign*18
        angle=Math.atan2(v-y,u-x)
        d='M'+x+' '+y+'L'+u+' '+v
        const t=reverse?0.38:0.5
        mx=x+(u-x)*t;my=y+(v-y)*t
      }else if(!seq){
        const sign=v===y?(x<u?-1:1):Math.sign(v-y)
        const reverse=p.edges.some(([c,d])=>c===b&&d===a)
        const dx=reverse?sign*10:0
        x+=dx;u+=dx
        const same=y===v,far=Math.abs(v-y)>112
        const side=(x+u===w?sign<0:x+u<w)?1:-1
        const slot=far?laneSlot[side===1?0:1]++%5:i%5
        const lane=side===1?8+slot*5:w-8-slot*5
        const out=y+sign*(34+i%4*4),end=v+(same?sign:-sign)*(34+i%4*4)
        y+=sign*18;v+=(same?sign:-sign)*18
        d='M'+x+' '+y+'V'+out+(far?'H'+lane+'V'+end:'')+'H'+u+'V'+v
        angle=(same?-sign:sign)*Math.PI/2
        if(far){mx=lane;my=out+(end-out)*(0.3+(slot%3)*0.2)}
        else{mx=(x+u)/2;my=out}
      }else{
        angle=u<x?Math.PI:0
        d='M'+x+' '+y+'L'+u+' '+v
        mx=(x+u)/2;my=(y+v)/2-7
      }
      const path=add('path',{d,fill:'none',stroke:ink,'stroke-width':1.8})
      const arrow=add('path',{d:'M0 0L-9 -4L-9 4Z',fill:ink,transform:'translate('+u+' '+v+') rotate('+angle*180/Math.PI+')'})
      if(seq){
        text(mx,my,label||String(i+1),Math.max(84,Math.abs(u-x)-6))
        highlights.push(path)
      }else{
        const inferred=link?.status==='inferred'
        if(inferred)path.setAttribute('stroke-dasharray','5 5')
        const st=hasLinks?stOf(link):null
        const desc=nodeName(a)+' → '+nodeName(b)+(label?' · '+label:'')+(hasLinks?' · '+credLabel(link)+' · '+stMeta[st][0]:'')
        let mark=null,ring=null
        if(hasLinks){
          path.setAttribute('tabindex',0)
          path.setAttribute('role','button')
          path.setAttribute('aria-label',desc)
          path.setAttribute('aria-pressed','false')
          path.style.cursor='pointer'
          path.onclick=()=>toggleEdge(i)
          onActivate(path,()=>toggleEdge(i))
          mark=add('g',{class:'rel-mark rel-st-'+st})
          mark.style.cursor='pointer'
          mark.onclick=()=>toggleEdge(i)
          ring=drawMark(mark,st,mx,my,1)
          element(mark,'title',desc,'svg')
        }
        const item=list&&element(list,'li')
        if(item)element(item,'span',p.nodes[a]+' → '+p.nodes[b]+(label?' · '+label:''))
        const entry={i,a,b,label,link,st,path,arrow,mark,ring,item,cell:null,evItem:null}
        edges.push(entry)
        edgeByPair.set(a+'>'+b,entry)
      }
    })
    const legend=hasLinks?element(figure,'div'):null
    if(legend){
      legend.className='rel-legend'
      const lineKey=(dashed,label)=>{
        const sp=element(legend,'span')
        sp.className='rel-key'
        const sw=element(sp,'svg',undefined,'svg')
        sw.setAttribute('viewBox','0 0 24 10')
        sw.setAttribute('width','24')
        sw.setAttribute('height','10')
        sw.setAttribute('aria-hidden','true')
        const ln=element(sw,'line',undefined,'svg')
        for(const [k,v] of Object.entries({x1:1,x2:23,y1:5,y2:5,stroke:color(1),'stroke-width':2}))ln.setAttribute(k,v)
        if(dashed)ln.setAttribute('stroke-dasharray','5 3')
        element(sp,'span',label)
      }
      if(edges.some(e=>e.link?.status==='verified'))lineKey(false,en?'Verified':'已核实')
      if(edges.some(e=>e.link?.status==='inferred'))lineKey(true,en?'Inferred':'推测')
      const present=new Set(edges.map(e=>e.st))
      for(const k of ['blocked','met','running','failed','unknown'])if(present.has(k)){
        const sp=element(legend,'span')
        sp.className='rel-key rel-st-'+k
        htmlMark(sp,k)
        element(sp,'span',stMeta[k][0])
      }
    }
    if(p.hiddenLinks?.length){
      const status={unknown:'未知',stale:'过期',conflict:'冲突',inferred:'推测'}
      element(figure,'p',(en?'Hidden links · ':'已隐藏关系 · ')+[...new Set(p.hiddenLinks)].map(s=>en?s:status[s]).join(' / '))
    }
    const summary=p.bind&&element(figure,'p')
    if(summary){summary.className='rel-summary';summary.setAttribute('aria-live','polite')}
    const captions=[]
    const nodeBtns=[]
    p.nodes.forEach((label,i)=>{
      const [x,y]=coords[i]
      const enabled=p.indices?.[i]>0
      const g=enabled?add('g',{}):svg
      if(enabled){
        g.setAttribute('tabindex',0)
        g.setAttribute('role','button')
        g.setAttribute('aria-label',label)
        g.style.cursor='pointer'
        g.onclick=()=>toggleNode(i)
        onActivate(g,()=>toggleNode(i))
      }
      const box=element(g,'rect',undefined,'svg')
      for(const [k,val] of Object.entries({x:x-54,y:y-18,width:108,height:36,rx:9,fill:'var(--surface)',stroke:color(1)}))box.setAttribute(k,val)
      const long=!seq&&label.replace(/[^\x00-\x7f]/g,'xx').length>18
      const shown=long?'#'+(i+1)+' '+Array.from(label).slice(0,4).join('')+'…':label
      if(long)captions.push('#'+(i+1)+' '+label)
      text(x,y+4,shown,96,g)
      if(!seq)highlights.push(box)
      nodeBtns.push(enabled?g:null)
    })
    if(captions.length)element(figure,'div',captions.join(' · ')).style.overflowWrap='anywhere'
    const matrixHeaders=[],groups=[]
    if(hasLinks){
      const byLayout=(x,y)=>(layoutPos.get(x)??x)-(layoutPos.get(y)??y)
      const srcs=[...new Set(edges.map(e=>e.a))].sort(byLayout)
      const dsts=[...new Set(edges.map(e=>e.b))].sort(byLayout)
      const mWrap=element(figure,'div')
      mWrap.className='scroll rel-matrix-wrap'
      const grid=element(mWrap,'div')
      grid.className='rel-matrix'
      grid.setAttribute('role','grid')
      grid.setAttribute('aria-label',en?'Dependency matrix':'依赖矩阵')
      grid.style.gridTemplateColumns='minmax(72px,max-content) repeat('+dsts.length+',minmax(38px,1fr))'
      const headRow=element(grid,'div')
      headRow.className='rel-row rel-head-row'
      headRow.setAttribute('role','row')
      const corner=element(headRow,'div',en?'From ↓ / To →':'上游 ↓ / 下游 →')
      corner.className='rel-corner'
      corner.setAttribute('role','columnheader')
      const makeHead=(parentEl,nodeIdx,cls,role)=>{
        const wrap=element(parentEl,'div')
        wrap.setAttribute('role',role)
        const b=element(wrap,'button',nodeName(nodeIdx))
        b.type='button'
        b.className='rel-head '+cls
        b.setAttribute('aria-pressed','false')
        b.onclick=()=>toggleNode(nodeIdx)
        onActivate(b,()=>toggleNode(nodeIdx))
        matrixHeaders.push({el:b,node:nodeIdx})
      }
      for(const d of dsts)makeHead(headRow,d,'rel-col','columnheader')
      const cellGrid=[]
      for(const s of srcs){
        const rEl=element(grid,'div')
        rEl.className='rel-row'
        rEl.setAttribute('role','row')
        makeHead(rEl,s,'rel-rowhead','rowheader')
        const rowCells=[]
        for(const d of dsts){
          const edge=edgeByPair.get(s+'>'+d)
          if(edge){
            const cellWrap=element(rEl,'div')
            cellWrap.setAttribute('role','gridcell')
            const btn=element(cellWrap,'button')
            btn.type='button'
            btn.className='rel-cell rel-st-'+edge.st+(edge.link?.status==='inferred'?' is-inferred':'')
            btn.setAttribute('aria-pressed','false')
            const info=nodeName(s)+' → '+nodeName(d)+(edge.label?' · '+edge.label:'')+' · '+credLabel(edge.link)+' · '+stMeta[edge.st][0]
            btn.setAttribute('aria-label',info)
            btn.title=info+(edge.link?.source?' · '+edge.link.source:'')+(edge.link?.at?' · '+edge.link.at:'')
            htmlMark(btn,edge.st)
            if(edge.link?.status==='inferred'){
              const dot=element(btn,'span','~')
              dot.className='rel-inf'
              dot.setAttribute('aria-hidden','true')
            }
            btn.onclick=()=>toggleEdge(edge.i)
            edge.cell=btn
            rowCells.push(btn)
          }else{
            const empty=element(rEl,'div','·')
            empty.className='rel-empty'
            empty.setAttribute('role','gridcell')
            empty.setAttribute('aria-hidden','true')
            rowCells.push(null)
          }
        }
        cellGrid.push(rowCells)
      }
      cellGrid.forEach((rowCells,ri)=>rowCells.forEach((btn,ci)=>{
        if(!btn)return
        btn.onkeydown=e=>{
          if(e.key==='Enter'||e.key===' '){e.preventDefault();btn.onclick();return}
          if(e.key==='Escape'){e.preventDefault();clearSelection();return}
          const dir={ArrowRight:[0,1],ArrowLeft:[0,-1],ArrowDown:[1,0],ArrowUp:[-1,0]}[e.key]
          if(!dir)return
          e.preventDefault()
          let nr=ri+dir[0],nc=ci+dir[1]
          while(nr>=0 && nr<cellGrid.length && nc>=0 && nc<cellGrid[0].length){
            if(cellGrid[nr][nc]){cellGrid[nr][nc].focus?.();break}
            nr+=dir[0];nc+=dir[1]
          }
        }
      }))
      const evWrap=element(figure,'div')
      evWrap.className='rel-evidence'
      for(const d of dsts){
        const incoming=edges.filter(e=>e.b===d)
        const det=element(evWrap,'details')
        det.className='rel-group'
        const sum=element(det,'summary')
        sum.className='rel-group-sum'
        element(sum,'span',nodeName(d)).className='rel-group-title'
        const counts={}
        for(const e of incoming)counts[e.st]=(counts[e.st]??0)+1
        const metaTxt=incoming.length+(en?' upstream':' 条上游')+' · '+Object.entries(counts).map(([k,v])=>v+' '+stMeta[k][0]).join(' / ')
        const metaLabel=element(sum,'span',metaTxt)
        metaLabel.className='rel-group-meta'
        const body=element(det,'div')
        body.className='rel-group-body'
        for(const e of incoming){
          const row=element(body,'button')
          row.type='button'
          row.className='rel-ev rel-st-'+e.st+(e.link?.status==='inferred'?' is-inferred':'')
          row.setAttribute('aria-pressed','false')
          const hd=element(row,'span')
          hd.className='rel-ev-head'
          element(hd,'span',p.nodes[e.a]+' → '+p.nodes[e.b]+(e.label?' · '+e.label:''))
          const tags=element(hd,'span')
          tags.className='rel-ev-tags'
          const stPill=element(tags,'span')
          stPill.className='rel-pill rel-st-'+e.st
          htmlMark(stPill,e.st)
          element(stPill,'span',stMeta[e.st][0])
          const crPill=element(tags,'span',credLabel(e.link))
          crPill.className='rel-pill rel-cred'+(e.link?.status==='inferred'?' is-inferred':'')
          const meta=[e.link?.evidence,e.link?.source,e.link?.at,e.link?.ref].filter(Boolean).join(' · ')
          if(meta)element(row,'span',meta).className='sub rel-ev-meta'
          row.onclick=()=>toggleEdge(e.i)
          onActivate(row,()=>toggleEdge(e.i))
          e.evItem=row
        }
        groups.push({det,d,incoming,metaLabel,metaTxt})
      }
    }
    function syncGraph(){
      if(p.edgeKey&&lastActive===null&&state[p.edgeKey])selectedEdge=edges.findIndex(e=>e.link.from+'>'+e.link.to===state[p.edgeKey])
      const active=p.bind?state[p.bind]:(p.active!==undefined?read(p.active):0)
      if(lastActive!==null && (active!==lastActive||p.edgeKey&&state[p.edgeKey]===''))selectedEdge=-1
      lastActive=active
      const focus=p.bind?(p.indices?(active?p.indices.indexOf(active):-1):active-1):(p.active!==undefined?active-1:localNode)
      const selEdge=selectedEdge>=0?edges[selectedEdge]:null
      if(p.edgeKey)state[p.edgeKey]=selEdge?selEdge.link.from+'>'+selEdge.link.to:''
      const up=new Set(),down=new Set()
      for(const edge of edges){
        const {i,a,b,path,arrow,ring,mark,item,cell,evItem,link}=edge
        const isEdgeSel=selEdge?i===selEdge.i:false
        const selected=selEdge?isEdgeSel:(a===focus||b===focus)
        if(selEdge){
          if(isEdgeSel){up.add(a);down.add(b)}
        }else if(selected&&link?.status!=='inferred'){
          if(a===focus)down.add(b)
          if(b===focus)up.add(a)
        }
        const tone=color(isEdgeSel?2:selected?(a===focus?3:5):1)
        path.setAttribute('opacity',(selEdge||focus>=0)&&!selected ? .35 : 1)
        path.setAttribute('stroke',tone)
        path.setAttribute('stroke-width',isEdgeSel?3.6:selected?3:1.8)
        if(hasLinks)path.setAttribute('aria-pressed',String(isEdgeSel))
        arrow.setAttribute('fill',tone)
        if(ring)ring.setAttribute('stroke-width',isEdgeSel?2.2:1.4)
        if(mark)mark.classList.toggle('selected',isEdgeSel)
        if(cell){
          cell.setAttribute('aria-pressed',String(isEdgeSel))
          cell.classList.toggle('selected',isEdgeSel)
          cell.classList.toggle('rel-related',!isEdgeSel&&selected)
        }
        if(evItem){
          evItem.setAttribute('aria-pressed',String(isEdgeSel))
          evItem.classList.toggle('selected',isEdgeSel)
        }
        if(item&&p.bind)item.hidden=active>0&&!selected
      }
      for(const {det,d,incoming,metaLabel,metaTxt} of groups){
        // Node filters isolate that ID. A selected edge opens the target's full context.
        const filter=!selEdge&&active>0&&d!==focus
        for(const e of incoming)e.evItem.hidden=filter&&e.a!==focus
        det.hidden=selEdge?selEdge.b!==d:filter&&!incoming.some(e=>e.a===focus)
        metaLabel.textContent=filter&&incoming.length>1?(en?'Showing 1 of ':'已筛选 1 / ')+incoming.length:metaTxt
        if(selEdge&&!det.hidden)det.open=true
        else if(!active)det.open=false
        det.classList.toggle('selected',selEdge?selEdge.b===d:focus===d)
      }
      highlights.forEach((el,i)=>{
        const isFocus=selEdge?false:i===focus
        const isUp=up.has(i),isDown=down.has(i)
        el.setAttribute('stroke',color(isFocus?2:isUp?5:isDown?3:1))
        el.setAttribute('stroke-width',isFocus?3.5:isUp||isDown?2.5:1.5)
      })
      nodeBtns.forEach((g,i)=>{
        if(g)g.setAttribute('aria-pressed',String(state[p.bind]===p.indices[i]))
      })
      for(const {el,node} of matrixHeaders){
        const pressed=p.bind?state[p.bind]===p.indices[node]:localNode===node
        el.setAttribute('aria-pressed',String(pressed))
        el.classList.toggle('selected',pressed)
      }
      if(!summary)return
      const names=set=>[...set].map(i=>p.nodes[i]).join(en?', ':'、')||'—'
      const parts=selEdge?[
        nodeName(selEdge.a)+' → '+nodeName(selEdge.b)+(selEdge.label?' · '+selEdge.label:''),
        credLabel(selEdge.link),stMeta[selEdge.st][0]
      ]:focus<0?[]:[p.nodes[focus],(en?'Upstream ':'上游 ')+names(up),(en?'Downstream ':'下游 ')+names(down)]
      const id=controls[p.bind].ids?.[active]
      if(!selEdge&&active&&focus<0)parts.push(en?'No linked node':'无关联节点')
      if(!selEdge&&p.decisions?.includes(id)){
        const pending=[...down].filter(i=>edges.some(e=>e.b===i&&e.a===focus&&e.st!=='met'))
        const now=pending.filter(i=>edges.every(e=>e.b!==i||e.a===focus||e.st==='met')).length
        parts.push((en?'Affected ':'已核实影响 ')+down.size,
          (en?'Unlock now ':'立即解锁 ')+(p.complete?now:(en?'Unknown':'未知')),
          (en?'Still blocked ':'仍受阻 ')+(p.complete?pending.length-now:(en?'Unknown':'未知')))
      }
      summary.textContent=parts.join(' · ')
      summary.hidden=!parts.length
    }
    if(p.active!==undefined||p.bind||hasLinks)updates.push(syncGraph)
    element(figure,'figcaption',p.label)
    return
  }
  if(tag==='Matrix'){
    const figure=element(parent,'figure')
    figure.className='matrix'
    const stack=element(figure,'div')
    const rows=p.pattern.length,cols=p.pattern[0].length
    stack.style.aspectRatio=cols+' / '+rows
    stack.style.maxWidth=rows===cols?'170px':Math.min(260,Math.max(140,cols*22))+'px'
    if(rows!==cols)stack.className='rectangular'
    for(const axis of ['rows','columns'])if(p[axis]){
      figure.classList.add('with-'+axis)
      const labels=element(stack,'span')
      labels.className='matrix-'+axis
      labels.style[axis==='rows'?'gridTemplateRows':'gridTemplateColumns']='repeat('+p[axis].length+', 1fr)'
      for(const label of p[axis])element(labels,'span',label).title=label
    }
    stack.setAttribute('role','img')
    stack.setAttribute('aria-label',p.label+' · '+p.layers+(en?(p.layers===1?' layer':' layers'):' 层')+' · '+p.pattern.join(' / ')+[p.rows,p.columns].filter(Boolean).map(axis=>' · '+axis.join(', ')).join(''))
    for(let i=0;i<p.layers;i++){
      const plane=element(stack,'div')
      const shift=p.layers===1?0:22*i/(p.layers-1)
      plane.style.inset=(p.layers===1?'0':shift+'% '+shift+'% '+(22-shift)+'% '+(22-shift)+'%')
      plane.style.gridTemplateColumns='repeat('+cols+', 1fr)'
      plane.style.gridTemplateRows='repeat('+rows+', 1fr)'
      let index=0
      for(const row of p.pattern) for(const n of row){
        const cell=element(plane,'i')
        cell.style.background=n==='0'?'var(--empty)':color(+n)
        if(p.highlights?.includes(index))cell.className='is-highlight'
        else if(p.layers>1)cell.style.opacity='.29'
        index++
      }
    }
    element(figure,'figcaption',p.label)
    return
  }
  if(tag==='Network'){
    const figure=element(parent,'figure')
    const hub=p.layout==='hub'
    const net=element(figure,'div')
    net.className='network '+p.layout
    const svg=element(net,'svg',undefined,'svg')
    svg.setAttribute('aria-hidden','true')
    const node=(row,{p:n})=>{
      const el=element(row,'div')
      el.className='vertex'
      element(el,'b',n.label)
      if(n.detail)element(el,'span',n.detail)
      if(n.note)element(el,'small',n.note)
      updates.push(()=>el.style.setProperty('--ink',color(read(n.color??5))))
      return el
    }
    const links=[]
    function link(a,b){
      const path=element(svg,'path',undefined,'svg')
      links.push([a,b,path])
    }
    if(hub){
      const left=element(net,'div'), center=node(net,children[0]),right=element(net,'div')
      children.slice(1).forEach((child,i)=>link(center,node(i%2?right:left,child)))
    }else{
      let last=[]
      for(const layer of children){
        const row=element(net,'div')
        const nodes=layer.children.map(child=>node(row,child))
        for(const a of last)for(const b of nodes)link(a,b)
        last=nodes
      }
    }
    const connect=()=>{
      const rect=net.getBoundingClientRect()
      if(!rect.width)return
      const pos=el=>{
        const r=el.getBoundingClientRect()
        return [r.left-rect.left+r.width/2,r.top-rect.top+r.height/2,r.height/2,r.width/2]
      }
      for(const [a,b,path] of links){
        const [x,y,h,w]=pos(a),[u,v,k,q]=pos(b)
        if(hub){
          const dx=u-x,dy=v-y
          const s=1/Math.max(Math.abs(dx)/w,Math.abs(dy)/h)
          const t=1/Math.max(Math.abs(dx)/q,Math.abs(dy)/k)
          path.setAttribute('d','M'+(x+dx*s)+' '+(y+dy*s)+' L'+(u-dx*t)+' '+(v-dy*t))
        }else{
          const mid=(y+h+v-k)/2
          path.setAttribute('d','M'+x+' '+(y+h)+' V'+mid+' H'+u+' V'+(v-k))
        }
      }
    }
    const observer=new ResizeObserver(connect)
    observer.observe(net)
    for(const el of net.querySelectorAll('.vertex'))observer.observe(el)
    cleanup.push(()=>observer.disconnect())
    element(figure,'figcaption',p.label)
    connect()
    return
  }
  if(tag==='Band' && p.cells>1 && !p.slim && !parent.lastElementChild?.matches('.band,.keys'))
    element(parent,'small',en?'Color shows the amount in each row. Gray shows the remainder.':'实色表示本行标出的数量，灰色表示剩余部分。')
  const root=element(parent,'div')
  root.className=tag.toLowerCase()
  updates.push(()=>root.style.setProperty('--ink',color(read(p.color??1))))
  if(tag==='Band') {
    if(p.inline)root.classList.add('inline')
    if(p.slim)root.classList.add('slim')
    const title=element(root,'div')
    const label=element(title,'span',p.label)
    const value=element(title,'b')
    const track=element(root,'div')
    track.className='track'
    track.setAttribute('aria-hidden','true')
    const cells=Array.from({length:p.cells??1},()=>element(track,'i'))
    if(p.target!==undefined){
      track.style.position='relative'
      const line=element(track,'b')
      line.className='band-target'
      const caption=p.targetLabel && element(label,'small',' · '+p.targetLabel)
      updates.push(()=>{
        const target=read(p.target)
        line.hidden=!Number.isFinite(target)||target<0||target>p.max
        if(caption)caption.hidden=line.hidden
        if(!line.hidden)line.style.left=100*(target/p.max)+'%'
      })
    }
    if(p.bind)drag(track,x=>{
      const {min,max}=controls[p.bind]
      set(p.bind,min+x*(max-min))
    })
    const unit=p.unit??''
    const prefix=unit.match(/^\s*[/／]\s*(\d+(?:\.\d+)?)/)
    const total=p.cells>1||p.fraction
    const suffix=(total?' / '+format(p.max):'')+(total && Number(prefix?.[1])===p.max ? unit.slice(prefix[0].length) : unit)
    updates.push(()=>{
      const n=read(p.value)
      const start=p.bind?state[p.bind]:read(p.start??0)
      const valid=Number.isFinite(n) && n>=0 && Number.isFinite(start) && start>=0 && start+n<=p.max
      const share=p.percent?' ('+format(Math.round(n/p.max*1000)/10)+'%)':''
      value.textContent=valid ? p.rating??(format(n)+suffix+share) : '—'
      const percent=(v,i)=>100*Math.min(1,Math.max(0,v/p.max*cells.length-i))+'%'
      cells.forEach((cell,i)=>{
        cell.style.setProperty('--start',percent(valid?start:0,i))
        cell.style.setProperty('--fill',percent(valid?start+n:0,i))
      })
    })
    return
  }
  if(p.steps) {
    const list=element(root,'ol')
    for(const step of p.steps) element(list,'li',step)
    return
  }
  function row(labels) {
    const group=element(root,'div')
    group.className='nodes'
    return labels.map(label=>element(group,'span',label))
  }
  const center=(i,n)=>(i+0.5)*360/n
  const paths=[]
  function connectors(n,m,arrow) {
    const svg=element(root,'svg',undefined,'svg')
    svg.setAttribute('aria-hidden','true')
    svg.setAttribute('viewBox','0 0 360 40')
    svg.setAttribute('preserveAspectRatio','none')
    for(let i=0;i<Math.max(n,m);i++) {
      const a=center(i%n,n), b=center(i%m,m)
      const path=element(svg,'path',undefined,'svg')
      const tip=arrow ? ' M'+(b-4)+' 34 L'+b+' 39 L'+(b+4)+' 34' : ''
      path.setAttribute('d','M'+a+' 0 C'+a+' 21 '+b+' 14 '+b+' 32 V39'+tip)
      if(arrow) paths.push(path)
    }
  }
  row(p.from)
  if(p.via) {
    connectors(p.from.length,1,false)
    element(root,'div',p.via).className='junction'
  }
  connectors(p.via?1:p.from.length,p.to.length,true)
  const targets=row(p.to)
  if(p.active!==undefined) {
    updates.push(()=>{
      const n=read(p.active)
      const valid=Number.isInteger(n) && n>=0 && n<=targets.length
      targets.forEach((target,i)=>{
        const off=!valid || i>=n
        paths[i].style.display=off?'none':''
        target.classList.toggle('off',off)
        target.setAttribute('aria-hidden',String(off))
      })
    })
  }
}
