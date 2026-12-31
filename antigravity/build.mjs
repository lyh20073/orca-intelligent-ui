import {copyFileSync,mkdirSync,writeFileSync} from 'node:fs'
import {dirname} from 'node:path'
import {fileURLToPath} from 'node:url'
import {files} from '../deploy.mjs'

import {html} from './widget.mjs'

const dest=new URL('../dist/antigravity-intelligent-ui/',import.meta.url)
function copy(source,target=source){
  const file=fileURLToPath(new URL(target,dest))
  mkdirSync(dirname(file),{recursive:true})
  copyFileSync(new URL(source,import.meta.url),file)
}
for(const file of ['plugin.json','mcp_config.json','server.mjs','README.md','skills/inline-figures/SKILL.md'])copy(file)
for(const file of ['LICENSE','assets/icon.png'])copy('../'+file,file)
copy('../intelligent-ui/engine/theme.css','engine/theme.css')
copy('../dsh/library.mjs','library.mjs')
copy('../intelligent-ui/scripts/orca-preferences.mjs','scripts/orca-preferences.mjs')
for(const file of files){
  if(/^(basic|vendor)\//.test(file) || /^engine\/(component-files|library|discovery|compiler|expressions|plot|relations|runtime|export)\.mjs$/.test(file))
    copy('../intelligent-ui/'+file,file)
}
for(const file of ['jsx.md','jsx.en.md'])copy('../intelligent-ui/references/'+file,'skills/inline-figures/'+file)
for(const file of files.filter(f=>f.startsWith('references/workspace-checkup/')))
  copy('../intelligent-ui/'+file,'skills/inline-figures/'+file.slice('references/'.length))
copy('../intelligent-ui/engine/catalog.json','engine/catalog.json')
writeFileSync(new URL('figure.html',dest),html)
