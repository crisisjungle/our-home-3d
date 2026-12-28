// node scripts/iceland/cinema/film.mjs /tmp/.../out contact|proxy|master [01,02]
import path from 'node:path'
import fs from 'node:fs'
import {run} from './render.cjs'
import {takes,fps} from './score.js'

const [dir,mode='contact',selection]=process.argv.slice(2)
if(!dir||!['contact','proxy','master'].includes(mode))throw Error('Specify output directory and quality')
const out=path.resolve(dir)
const video=mode!=='contact',master=mode==='master'
const w=Number(process.env.WIDTH||(master?3840:video?960:1120)),h=w*9/16
const ids=selection?.split(',')
const picks=takes.filter(t=>!ids||ids.includes(t.id.slice(0,2)))
if(!picks.length||ids&&picks.length!==ids.length||!Number.isInteger(h)||master&&w!==3840)throw Error('Invalid shot list or dimensions')
const schedule=picks.map(t=>{
 const item={...t}
 if(!master)item.spp=Number(process.env.SAMPLES||(video?2:5))
 if(!video)item.samples=(process.env.POSES||'.02,.25,.50,.75,.982').split(',').map(Number)
 return item
})
const config={out,w,h,fps,options:{gate:master?2:1},takes:schedule,codec:video?mode:'stills',caption:process.env.CAPTIONS!=='0'}
fs.mkdirSync(out,{recursive:true})
const description=mode+'-'+picks[0].id+'-'+picks.at(-1).id
fs.writeFileSync(path.join(out,description+'.json'),JSON.stringify(config,null,2))
await run(config)
