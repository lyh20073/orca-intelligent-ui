import {buildDsh} from './package.mjs'
import manifest from './package.json' with {type:'json'}

const {private:unused,...pkg}=manifest
buildDsh(new URL('../dist/dsh-intelligent-ui/',import.meta.url),pkg)
