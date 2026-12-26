import test from 'node:test'
import assert from 'node:assert/strict'
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs'
import {execFileSync} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {pathToFileURL} from 'node:url'
import {buildCanvas} from './canvas.mjs'
import {templates,demos} from '../dsh/catalog.mjs'

const chrome=process.env.CHROME_PATH||['C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','/usr/bin/chromium','/usr/bin/google-chrome'].find(p=>existsSync(p))

function exercise(ids){
  const check=(ok,label)=>{if(!ok)throw Error(label)}
  const main=document.querySelector('main')
  const button=document.querySelector('details button')
  const source='<UI title="Test"><State name="n" initial={1}/><Slider label="Value" bind="n" min={0} max={5} step={1}/><Text>{n+11}</Text></UI>'
  const data={token:'one',source}
  check(window.ready,'ready')
  window.patch({data})
  window.init({params:{token:'one'}})
  check(main.textContent.includes('12'),'early patch')
  window.init({params:{token:'one'},data:{...data,token:'two'}})
  const original=main.firstChild
  window.patch({data:{...data,token:'two'}})
  check(main.firstChild===original,'wrong token')
  window.patch({data})
  const slider=main.querySelector('input[type=range]')
  slider.value='3'
  slider.dispatchEvent(new Event('input'))
  window.patch({data})
  check(main.textContent.includes('14'),'slider or repeated patch')
  window.init({params:{source:'{"use":"badge","params":{"caption":"OK"}}'}})
  check(main.textContent.includes('OK'),'template')
  for(const use of ids){
    window.init({params:{source:JSON.stringify({use})}})
    check(main.querySelector('h2'),use)
  }
  const field=document.querySelector('textarea')
  field.value='<UI title="Bad"><Text>{alert(1)}</Text></UI>'
  button.click()
  check(!main.textContent&&document.querySelector('body>p').textContent,'invalid expression')
  field.value='```intelligent-ui\n'+source+'\n```'
  button.click()
  check(main.textContent.includes('12')&&!main.querySelector('.iui-export'),'paste')
  document.body.dataset.passed='yes'
}

test('offline DSH Go canvas',async t=>{
  const root=mkdtempSync(join(tmpdir(),'iui-canvas-'))
  t.after(()=>rmSync(root,{recursive:true,force:true,maxRetries:5}))
  buildCanvas(pathToFileURL(root+'/'))
  const dir=join(root,'canvas')
  const html=readFileSync(join(dir,'index.html'),'utf8')
  const js=readFileSync(join(dir,'preview.js'),'utf8')
  assert.ok(Buffer.byteLength(js)<2*1024*1024)
  assert.doesNotMatch(js,/\beval\s*\(|new Function\s*\(|require\(['"]react['"]\)/)
  assert.doesNotMatch(html,/https?:|<script>/)
  await t.test('host init, patches, slider, templates and paste',{skip:!chrome},()=>{
    writeFileSync(join(dir,'host.js'),`window.dshCanvas={ready(){window.ready=true},onPatch(fn){window.patch=fn},onInit(fn){window.init=fn}}`)
    const ids=Object.keys({...templates,...demos})
    writeFileSync(join(dir,'exercise.js'),`try{(${exercise})(${JSON.stringify(ids)})}catch(e){document.body.dataset.error=e.message}`)
    writeFileSync(join(dir,'index.html'),html.replace('<script defer','<script src="host.js"></script><script defer')
      .replace('</head>','<script defer src="exercise.js"></script></head>'))
    const dom=execFileSync(chrome,['--headless','--disable-gpu','--no-first-run','--disable-background-networking',
      '--user-data-dir='+join(root,'profile'),'--dump-dom',pathToFileURL(join(dir,'index.html')).href],
      {encoding:'utf8',timeout:30000,windowsHide:true,stdio:['ignore','pipe','pipe']})
    assert.match(dom,/data-passed="yes"/)
  })
})
