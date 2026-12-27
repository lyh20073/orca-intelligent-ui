import {answers} from '../intelligent-ui/scripts/orca-preferences.mjs'
import {panel} from '../intelligent-ui/scripts/orca-boards.mjs'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {english} from './english.mjs'
import {homedir} from 'node:os'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {splitReply} from '../intelligent-ui/engine/reply.mjs'
import {compile} from '../intelligent-ui/engine/compiler.mjs'
import {archive,compilePersonal,list,load,save} from '../intelligent-ui/engine/library.mjs'
import {configureDownloads} from '../intelligent-ui/scripts/chat-download.mjs'
import {readPreferences,writePreferences} from '../intelligent-ui/scripts/orca-preferences.mjs'
import {deploy} from '../deploy.mjs'
import {fileURLToPath} from 'node:url'
import {cliPath,newer,orcaUpdateHandler} from './updates.mjs'

const manifest=JSON.parse(readFileSync(new URL('../orca-plugin.json',import.meta.url),'utf8'))
const {enum:samples,enumLabels}=manifest.contributes.settings.find(s=>s.key==='sample')
// Translate bundled JSX literals before binding any caller-provided parameters.
function translate(node) {
  if((node.type==='Literal'||node.type==='JSXText') && typeof node.value==='string' && Object.hasOwn(english,node.value))
    node.value=english[node.value]
  for(const child of Object.values(node))if(child && typeof child==='object')translate(child)
}
function version(){
  try {return JSON.parse(readFileSync(join(homedir(),'.agents','skills','intelligent-ui','package.json'),'utf8')).version}
  catch {return null}
}
export default async function activate(orca) {
  let warning
  async function syncSkill(){
    let autoSkill=false,retained=false
    try{
      const enabled=orca.settings ? await orca.settings.get('autoSkill') : false
      autoSkill=enabled==null || enabled===true
      const installed=version()
      if(autoSkill && installed && newer(manifest.version,installed))
        deploy(homedir(),'--upgrade',{preserveBoards:true,automatic:true})
    }catch{retained=true}
    if(warning!==retained && orca.host?.call){
      try{
        await orca.host.call('statusBar.update',{id:'skill-sync',visible:retained,icon:'warning',tone:'warning',
          text:'Intelligent UI · Skill',tooltip:'Skill unchanged. See Intelligent UI settings. / 技能未更新，请查看 Intelligent UI 设置。'})
        warning=retained
      }catch{orca.log?.('Skill status unavailable')}
    }
    return {autoSkill,retained}
  }
  const handle=(method,fn)=>orca.panels.handle(method,async data=>{
    try { return {ok:true,value:await fn(data)} }
    catch (e) {return {ok:false,error:e.message}}
  })
  handle('boards',panel)
  handle('trace',async input=>{
    if(process.env.ORCA_PAIRING_CODE||process.env.ORCA_ENVIRONMENT&&process.env.ORCA_ENVIRONMENT!=='local')throw Error('Only local boards are supported')
    const exe=cliPath(process.platform,process.execPath,process.env.ORCA_CLI_COMMAND)
    const env={...process.env,ORCA_CLI_COMMAND:exe,ORCA_ENVIRONMENT:'local'}
    delete env.ORCA_PAIRING_CODE
    const args=[fileURLToPath(new URL('./trace.mjs',import.meta.url)),JSON.stringify(input)]
    try{
      const {stdout}=await promisify(execFile)('node',args,{env,windowsHide:true,timeout:22000})
      return JSON.parse(stdout)
    }catch(error){
      throw Error(String(error.stderr??'').trim()==='sqlite-unavailable'?'sqlite-unavailable':
        'Cannot verify the local source. Refresh the board or check the session link.')
    }
  })
  let downloads,downloadError
  handle('answerPreferences',data=>data?answers.writePreferences(data):answers.readPreferences())
  handle('trackerPreferences',data=>data?writePreferences(data):readPreferences())
  // Startup sync should not open the download listener before the panel is used.
  let ready
  handle('downloads',async enabled=>{
    if(typeof enabled!=='boolean')throw Error('Invalid preference')
    await ready
    downloads=await configureDownloads(enabled)
    downloadError=undefined
    return downloads
  })
  handle('updates',orcaUpdateHandler(orca.settings,manifest.version))
  handle('catalog',async ({lang}={})=>{
    if(downloads===undefined)await (ready??=configureDownloads().then(value=>{downloads=value},e=>{downloadError=e.message;downloads=false}))
    const {autoSkill,retained}=await syncSkill()
    const trackerPreferences=readPreferences()
    const items=list('',Infinity,undefined,trackerPreferences.values)
    if(lang==='en')for(const item of items)if(item.tier==='basic')item.title=english[item.title]??item.title
    const node=await promisify(execFile)('node',['--version'],{timeout:3000,windowsHide:true})
      .then(({stdout})=>stdout.trim(),()=>null)
    return {node,downloads,autoSkill,retained,downloadError:downloadError??null,version:version(),samples,enumLabels,items,trackerPreferences,answerPreferences:answers.readPreferences()}
  })
  handle('preview',({id,sample,basic,params,lang})=>{
    if(sample && !samples.includes(id)) throw Error('Unknown example')
    const src=sample?readFileSync(new URL('../examples/'+id+'.jsx',import.meta.url),'utf8'):load(basic?'basic:'+id.replace(/^basic:/,''):id)
    const preferences=readPreferences().values
    if(!basic&&!sample)return {...compilePersonal(src,preferences,params),source:src}
    return {page:compile(src,params,false,lang==='en'?translate:undefined,undefined,preferences),source:src}
  })
  handle('recover',({text})=>{
    if(typeof text!=='string' || Buffer.byteLength(text)>=512*1024) throw Error('Expected a draft under 512 KiB')
    const draft=text.trim()
    const sources=draft.startsWith('<UI')?[draft]:splitReply(draft).filter((_,i)=>i%2)
    const {values}=readPreferences()
    return sources.map(source=>compile(source,{},false,undefined,undefined,values))
  })
  handle('add',({id,source})=>save(id,source,readPreferences().values))
  handle('archive',({id,source})=>{archive(id,source);return id})
  handle('install',()=>deploy(homedir(),'--upgrade'))
  await syncSkill()
}
