import assert from 'node:assert/strict'

// Keep prose in the native transcript. Only top-level ui fences become pages.
export function splitReply(text) {
  assert(typeof text==='string' && Buffer.byteLength(text)<512*1024,'Input too large')
  const parts=[]
  let fence='', start=0, inVisual=false
  for(const line of text.matchAll(/^([ \t]*)(\x60{3,}|~{3,}|<UI\b|::orca-visual)(.*)$/gmi)) {
    const [,indent,marker,info]=line
    if (!fence) {
      assert(!marker.startsWith('::'), 'Use ui fences instead of prewritten directives')
      assert(!marker.startsWith('<'), 'Unconverted UI. Put each figure inside a top-level ui fence.')
      if (/^ui\b/i.test(info.trim()))
        assert(!indent && info.trim().toLowerCase()==='ui','Use a top-level ui fence without extra attributes')
      if (indent) continue
      fence=marker
      inVisual=info.trim().toLowerCase()==='ui'
      if (inVisual) {
        parts.push(text.slice(start,line.index))
        start=line.index+line[0].length
      }
    } else if (!indent && !info.trim() && marker.startsWith(fence)) {
      if (inVisual) {
        parts.push(text.slice(start,line.index).trim())
        start=line.index+line[0].length
      }
      fence=''
    }
  }
  assert(!fence, 'Close every fenced block in the reply')
  assert(parts.length>=2 && parts.length<=16, 'Use 1–8 ui fences per reply')
  parts.push(text.slice(start))
  return parts
}

export function diagnostic(error,figure){
  const message=error.path?'Local file unavailable':error.message.split('\n')[0].slice(0,300)
  const where=/^Line (\d+) <([\w-]+)>/.exec(message)
  const line=where?Number(where[1]):error.loc?.line
  const code=error.code==='TRACKER_PREFERENCE'?error.code:error.path?'FILE':error instanceof SyntaxError?'SYNTAX':where?'COMPONENT':'INPUT'
  const hint=code==='TRACKER_PREFERENCE'?'Check enabled trackers or use a list.':
    code==='SYNTAX'?'Check JSX or JSON syntax.':where?'Check the component attributes in references/jsx.md.':
    'Check the input, template ID and chat directory.'
  return {code,figure,line,component:where?.[2],message,hint}
}
