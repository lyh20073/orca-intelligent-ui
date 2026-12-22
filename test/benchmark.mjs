// Offline, synthetic inputs. Run explicitly with npm run benchmark.
import {mkdtempSync,readFileSync,rmSync,statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import assert from 'node:assert/strict'

const home=mkdtempSync(join(tmpdir(),'iui-bench-'))
try{
  const env={...process.env,HOME:home,USERPROFILE:home,ORCA_CHAT_SCRATCH_DIR:home,ORCA_ENVIRONMENT:'local'}
  for(const k of ['ORCA_USER_DATA_PATH','ORCA_PAIRING_CODE','ORCA_AGENT_SESSION_ID'])delete env[k]
  const report={version:JSON.parse(readFileSync('orca-plugin.json','utf8')).version,node:process.version,
    skillBytes:statSync('intelligent-ui/SKILL.md').size,tokens:null}
  for(const [key,args,count] of [['catalog',['--list']],['full',['--list','--full']],['single',['--reply','--compact'],1],['batch',['--reply','--compact'],4]]){
    const input=count?'~~~ui\n{"use":"checklist","params":{"items":"A|B"}}\n~~~\n'.repeat(count):''
    const times=[]
    let value
    for(let i=0;i<5;i++){
      const start=performance.now()
      value=execFileSync(process.execPath,['intelligent-ui/scripts/render.mjs',...args],{input,encoding:'utf8',env,windowsHide:true}).trim()
      times.push(performance.now()-start)
    }
    const files=[...value.matchAll(/file="(ui-[a-f0-9-]+\.html)"/g)]
    const results=count?files.length:JSON.parse(value).length
    if(count)assert.equal(results,count)
    report[key]={results,bytes:Buffer.byteLength(value),htmlBytes:files.reduce((n,m)=>n+statSync(join(home,m[1])).size,0),
      coldMedianMs:Math.round(times.sort((a,b)=>a-b)[2]),samples:times.length}
  }
  assert(report.catalog.results===report.full.results&&report.catalog.bytes<report.full.bytes)
  const script=`
    import {scan} from './intelligent-ui/scripts/orca-boards.mjs'
    const calls=[]
    const bot={id:'test',name:'Example'}
    await scan('overview',{'no-save':true},{save:false,orca:true,kanso:false},{runCli:async(...args)=>{
      calls.push(args.join(' '))
      if(args[0]==='agent')return {agents:[]}
      if(args[0]==='worktree')return {worktrees:[]}
      if(args[1]==='list')return {bots:[bot,bot]}
      if(args[1]==='item')return {items:[]}
      throw Error()
    }})
    console.log(JSON.stringify({calls:calls.length,unique:new Set(calls).size}))
  `
  report.syntheticBoard=JSON.parse(execFileSync(process.execPath,['--input-type=module','-'],{env,input:script,windowsHide:true}))
  assert.deepEqual(report.syntheticBoard,{calls:4,unique:4})
  console.log(JSON.stringify(report,null,2))
}finally{rmSync(home,{recursive:true,force:true})}
