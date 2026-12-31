// DSH Go panel v2. Unsupported semantics must reach the caller's full-view fallback.
function unsupported(what) {
  throw Error('Unsupported DSH Go native view: ' + what)
}

// Selection values are strings in Go. Its formula evaluator accepts decimal strings.
export function nativeData({ ui, initial }) {
  const data = { ...initial }
  function visit({ tag, p, children }) {
    if (tag === 'Choice' || tag === 'Toggle') data[p.bind] = String(initial[p.bind])
    if (tag === 'Checklist') p.items.forEach((_,i)=>{data['check-'+p.key.slice(1)+'-'+i]=initial[p.key][i]==='1'})
    for (const item of children ?? []) if (item.tag) visit(item)
  }
  visit(ui)
  return data
}

function binding(name) {
  if (!/^[a-zA-Z_]\w{0,63}$/.test(name) || ['constructor','prototype','__proto__'].includes(name)) unsupported('binding')
  return 'data.' + name
}

function numeric({ initial, derived }) {
  const definitions = new Map(derived)
  return tree => {
    if (Number.isFinite(tree)) return tree
    // Charge repeated references too. Even a short Let chain can expand exponentially.
    let tokens = 128
    function read(node, depth = 1) {
      if (--tokens < 0 || depth > 16) unsupported('formula budget')
      if (Number.isFinite(node)) return String(node)
      if (!Array.isArray(node)) unsupported('numeric expression')
      const [op, a, b, c] = node
      const next = x => read(x, depth + 1)
      if (op === 'get') {
        if (definitions.has(a)) return read(definitions.get(a), depth)
        if (!Object.hasOwn(initial, a) || !Number.isFinite(initial[a])) unsupported('variable')
        return binding(a)
      }
      if (op === 'u-' || op === 'u+') return op[1] + next(a)
      tokens -= 2
      if (['+', '-', '*', '/'].includes(op)) return '(' + next(a) + op + next(b) + ')'
      if (op === 'fn' && a === 'abs') return 'abs(' + next(b) + ')'
      if (op === 'fn' && ['min', 'max'].includes(a)) {
        tokens--
        return a + '(' + next(b) + ',' + next(c) + ')'
      }
      unsupported(op)
    }
    const source = read(tree)
    if (source.length > 256) unsupported('formula length')
    return { '=': source }
  }
}

function chart(p, children) {
  const { tag, p: first } = children[0]
  if (!['Series','Bar'].includes(tag) || p.logY || children.length > 6 ||
      Object.keys(p).some(k => !['xMin','xMax','yMin','yMax','xLabel','yLabel'].includes(k))) unsupported('Plot')
  const x = first.points.map(([v]) => v)
  // Category charts would misrepresent irregularly spaced or mismatched x coordinates.
  if (x.length > 60 || x.length < 2 || x[1] <= x[0] ||
      x.some((v,i) => v < p.xMin || v > p.xMax || v !== x[0] + i*(x[1]-x[0]))) unsupported('axis')
  const series = children.map(item => {
    const { points, label, when, stack } = item.p
    if (item.tag !== tag || when !== undefined || stack || points.length !== x.length ||
        points.some(([v,y],i) => v !== x[i] || !Number.isFinite(y) || y < p.yMin || y > p.yMax)) unsupported('series')
    return { name: label, values: points.map(point => point[1]) }
  })
  return { type:'chart', kind:tag === 'Series' ? 'line' : 'bar', categories:x.map(String), series,
    caption:[p.xLabel,p.yLabel].filter(Boolean).join(' / ') }
}

const text = text => ({ type:'text', text })
const metric = (label,value) => ({ type:'metric', label, value })
const stack = (...children) => ({ type:'stack', children })
const withUnit = p => p.unit ? p.label + ' (' + p.unit + ')' : p.label

// The built-in interval-relation caption branches on the shift. Show both
// quantities directly since the panel formula language has no conditional.
function intervalCaption(children, number) {
  const [,unit,,branch] = children
  const width = branch?.[1]?.[2]
  const shift = ['get','shift'], same = ['===',shift,width]
  const expected = ['每格代表 1 ',unit,'。',
    ['?',same,'两次刚好衔接',['?',['<',shift,width],'重复覆盖 ','中间漏掉 ']],
    ['?',same,'',['+',['get','shared'],['get','gap']]],['?',same,'',unit],'。']
  if (!Number.isFinite(width) || typeof unit !== 'string' || JSON.stringify(children) !== JSON.stringify(expected)) unsupported('dynamic text')
  return stack(text('每格代表 1 ' + unit + '。两项均为 0 时，两次刚好衔接。'),
    metric('重复覆盖 (' + unit + ')',number(['get','shared'])),
    metric('中间漏掉 (' + unit + ')',number(['get','gap'])))
}

export function nativeView(compiled) {
  const number = numeric(compiled)
  function convert({ tag, p, children, page, links }) {
    const nested = () => children.map(convert)
    switch (tag) {
      case 'Use':
        if (Object.keys(links).length || page.derived.length || Object.keys(page.controls).length ||
            Object.keys(page.initial).some(name => !['pi','e'].includes(name))) unsupported(tag)
        return stack(...page.ui.children.map(convert))
      case 'Box': case 'Stack': return stack(...nested())
      case 'Row': return { type:'row', children:nested() }
      case 'Grid': return { type:'grid', columns:2, children:nested() }
      case 'Fold': return { type:'collapsible', label:p.label, children:nested() }
      case 'Tabs':
        if (children.length > 8 || p.initial) unsupported(tag)
        return stack(text(p.label), { type:'tabs', items:children.map((item,i) => ({ label:p.options[i], children:[convert(item)] })) })
      case 'Divider': return { type:'divider' }
      case 'Steps':
        if (children.length>12 || Array.isArray(p.done)) unsupported(tag)
        return {type:'steps',items:children.map((item,i)=>{
          const row=convert(item)
          if (row.type!=='text' || row.text.length>200) unsupported(tag)
          return {label:row.text,status:i<p.done?'done':'todo'}
        })}
      case 'Checklist':
        if (p.items.length>32 || p.items.some(label=>label.length>200)) unsupported(tag)
        return stack(text(p.label),...p.items.map((label,i)=>({
          type:'toggle',label,bind:'data.check-'+p.key.slice(1)+'-'+i
        })))
      case 'Comparison':
        if (p.highlights?.length || p.winner || p.rows.length>50) unsupported(tag)
        return stack(text(p.label),{type:'table',columns:p.columns,rows:p.rows})
      case 'Heatmap':
        if (p.highlights?.length || p.center !== undefined || p.columns.length>7 || p.rows.length>50) unsupported(tag)
        return stack(text(withUnit(p)),{type:'table',columns:['#',...p.columns],
          rows:p.values.map((values,i)=>[p.rows[i],...values])})
      case 'Timeline':
        if (p.highlights?.length || p.target !== undefined || p.items.length>50) unsupported(tag)
        return stack(text(withUnit(p)),{type:'table',columns:[p.label,'起点','终点'],rows:p.items})
      case 'Icon': return { type:'badge', text:p.name }
      case 'Legend': return text(children.map(item => item.p.label).join(' · '))
      case 'Text': case 'Heading': case 'Note': case 'Badge': {
        const expressions = children.filter(Array.isArray)
        if (expressions.length === 1) {
          const index = children.indexOf(expressions[0])
          const label = children.slice(0,index).join('').trim()
          const unit = children.slice(index+1).join('').trim()
          if (label) return metric(withUnit({label,unit}),number(expressions[0]))
        }
        if (expressions.length) return intervalCaption(children, number)
        const content = children.join('')
        if (tag === 'Badge') return { type:'badge', text:content }
        if (tag === 'Note') return { ...text(content), tone:'muted' }
        return text(content)
      }
      case 'Metric': return metric(withUnit(p), typeof p.value === 'string' ? p.value : number(p.value))
      case 'Stars': return metric(p.label + ' (/5)', number(p.value))
      case 'Slider':
        if (p.play || Math.round((p.max-p.min)/p.step) > 1000 ||
            [p.min,p.max,p.step].some(n => Math.abs(n)>1e12)) unsupported(tag)
        return { type:'slider', label:withUnit(p), bind:binding(p.bind), min:p.min, max:p.max, step:p.step }
      case 'Toggle': case 'Choice':
        return { type:'segmented', label:p.label, bind:binding(p.bind),
          options:(p.options ?? ['关','开']).map((label,i) => ({ label, value:String(i) })) }
      case 'Band': {
        if (p.target !== undefined) unsupported(tag)
        const label = withUnit(p) + ' / ' + p.max
        const value = number(p.value)
        if (p.bind || p.start !== undefined) {
          const start = p.bind ? ['get',p.bind] : p.start
          return stack(text(label), { type:'keyValue', items:[
            ['起点',number(start)],['终点',number(['+',start,p.value])],['长度',value]] })
        }
        return stack(metric(label,value), { type:'progress', value, max:p.max, ...(p.rating ? {caption:p.rating} : {}) })
      }
      case 'Table':
        if (p.active !== undefined || p.filter || p.linked || p.columns.length > 8 || p.rows.length > 50) unsupported(tag)
        return stack(text(p.label), { type:'table', columns:p.columns, rows:p.rows })
      case 'Plot': return chart(p, children)
      case 'Flow':
        if (p.active !== undefined || (!p.via && p.from?.length > 1 && p.to.length > 1)) unsupported(tag)
        return text((p.steps ?? [p.from.join(' · '),p.via,p.to.join(' · ')].filter(Boolean)).join(' → '))
      default: unsupported(tag)
    }
  }
  const { p, children } = compiled.ui
  const view = { v:2, title:p.title, ...stack(...children.map(convert)) }
  if (p.source) view.children.push({ ...text(p.source), tone:'muted' })
  let nodes = 0
  function check(node, depth) {
    if (++nodes > 120 || depth > 8 || node.children?.length > 32 || node.label?.length > 200 ||
        node.text?.length > (node.type === 'badge' ? 200 : 2000)) unsupported('panel budget')
    for (const child of node.children ?? []) check(child, depth+1)
    if (node.type === 'tabs') for (const item of node.items) check(item, depth+1)
  }
  check(view, 1)
  if (Object.keys(compiled.controls).length > 32 || p.title.length > 80 ||
      Buffer.byteLength(JSON.stringify(view)) > 32768) unsupported('panel size')
  return view
}
