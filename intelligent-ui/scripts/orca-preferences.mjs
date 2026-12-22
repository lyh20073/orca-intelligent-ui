import {createHash,randomUUID} from 'node:crypto'
import {copyFileSync,constants,lstatSync,mkdirSync,readFileSync,renameSync,rmdirSync,unlinkSync,writeFileSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'

const folder=join(homedir(),'.agents','intelligent-ui')
function preferences(filename,keys,label){
  const file=join(folder,filename)
  const defaults=Object.fromEntries(keys.map(key=>[key,true]))
  let previous={}

  function readPreferences(){
    let revision=null,error=null
    let values=Object.fromEntries(keys.map(key=>[key,previous[key]??null]))
    try {
      const info=lstatSync(file,{throwIfNoEntry:false})
      if(!info){
        revision='missing'
        values={...defaults}
      }else{
        if(!info.isFile()||info.size>4096)throw Error('Expected a small preferences file')
        const raw=readFileSync(file,'utf8')
        revision=createHash('sha256').update(raw).digest('hex')
        const parsed=JSON.parse(raw)
        if(!parsed || typeof parsed!=='object' || Array.isArray(parsed))throw Error('Invalid preferences')
        error=Object.keys(parsed).some(key=>!keys.includes(key)||typeof parsed[key]!=='boolean')
        for(const key of keys){
          if(typeof parsed[key]==='boolean')values[key]=parsed[key]
          else if(!Object.hasOwn(parsed,key))values[key]=true
        }
      }
    }catch{error=true}
    previous={...values}
    return {values,revision,error:error?label+' preferences need repair in Intelligent UI settings.':null}
  }

  function writePreferences({key,value,revision,reset}={}){
    if(reset!==true && (!keys.includes(key)||typeof value!=='boolean'))throw Error('Invalid '+label+' preference')
    mkdirSync(folder,{recursive:true})
    const lock=file+'.lock'
    try{mkdirSync(lock)}catch(e){
      if(e.code==='EEXIST')throw Error('Preferences are being saved. Refresh and try again.')
      throw e
    }
    const temp=file+'.'+randomUUID()
    try{
      const current=readPreferences()
      if(!revision||current.revision!==revision)throw Error('Preferences changed or could not be read. Refresh and try again.')
      if(reset===true){
        if(!current.error)throw Error('Preferences do not need resetting')
        copyFileSync(file,temp+'.bak',constants.COPYFILE_EXCL)
      }else if(current.error)throw Error(current.error)
      const next=reset===true?defaults:{...current.values,[key]:value}
      writeFileSync(temp,JSON.stringify(next)+'\n',{flag:'wx',mode:0o600})
      renameSync(temp,file)
      return readPreferences()
    }finally{
      try{unlinkSync(temp)}catch(e){if(e.code!=='ENOENT')throw e}
      finally{rmdirSync(lock)}
    }
  }
  return {readPreferences,writePreferences}
}

export const {readPreferences,writePreferences}=preferences('orca-preferences.json',['singleTaskTracker','teamTaskTracker'],'Task tracker')
export const answers=preferences('answer-preferences.json',['organizeAnswers','answerOutline','designFirst'],'Answer')
export function answerPolicy(){
  const {error,values}=answers.readPreferences()
  const organize=!error&&values.organizeAnswers===true
  const outline=!error&&values.answerOutline===true
  const designFirst=!error&&values.designFirst===true
  const instructions=[
    designFirst&&'Before drawing, identify the relationship the reader needs to understand and what must stay visible together versus on demand. Design layout and interactions first. Then search both built-in and personal components together by purpose. Choose by fit, never dilute the design to fit a preset. For each gap, create one reusable parameterized JSX component with fictional defaults, validate it, deduplicate, save locally to the personal library with --save-designed when available and use the returned ID. Compose the result with Use. Never store private content or scripts. Respect no-save requests. If storage is unavailable, compose in memory.',
    organize&&'For complex answers, group by reader question. Use diagrams for dependencies, controls for changing inputs and tables for exact comparisons. When a preset obscures the mechanism, compose original restricted JSX around the question. Use pipeline for staged routes, Graph for general networks. Fold secondary evidence only. Keep results, risks, limits, sources and necessary reasoning accessible. No redundant narration.',
    outline&&'Open a multi-part explanation (3+ connected topics, branching analysis, derivation or plan) with one compact outline figure (template outline) of 2–6 informative section previews in body order. Skip simple answers, code-only requests and local follow-ups. Respect explicit formatting and text-only requests. Do not imply navigation outside a figure.'
  ].filter(Boolean).join(' ')
  return {organize,outline,designFirst,instructions}
}
