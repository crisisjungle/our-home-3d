import {build} from 'esbuild'
import path from 'node:path'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {run} from '../iceland/cinema/render.cjs'
import {film,fps} from './route.js'

const here=path.dirname(fileURLToPath(import.meta.url))
const [mode='board',dest,selection='*',width,exposures,range]=process.argv.slice(2)
const video=['proxy','master'].includes(mode),master=mode==='master'
if(!dest||!['proxy','master','board','still','survey'].includes(mode))throw Error('node scripts/skylands/render.mjs board|still|survey|proxy|master OUTPUT [00,01,...|*] [width] [spp] [start:count|u,...]')
const out=path.resolve(dest),w=Number(width||(master?3840:960)),h=w*9/16
if(master&&w!==3840)throw Error('Master must be UHD')
const ids=selection.split(',')
const takes=film.filter(s=>selection==='*'||ids.includes(s.id.slice(0,2))).map(s=>{
 const t={...s,spp:Number(exposures||(master?s.spp:mode==='proxy'?2:3))}
 if(!video)t.samples=range?range.split(',').map(Number):mode==='still'?[.5]:[.01,.25,.5,.75,.99]
 else if(range){
   const [start,count]=range.split(':').map(Number)
   if(start<0||count<1||start+count>s.frames)throw Error('Invalid range')
   t.samples=Array.from({length:count},(_,i)=>(i+start+.5)/s.frames)
 }
 return t
})
fs.mkdirSync(out,{recursive:true})
const settings={w,h,fps,out,takes,codec:video?mode:'stills',caption:false,options:{quality:master||w>=1920}}
if(mode==='survey')settings.probe=true
async function compile(){
 const result=await build({entryPoints:[path.join(here,'camera.js')],bundle:true,format:'iife',target:'es2022',write:false,
   plugins:[{name:'film-balloons',setup(b){
     b.onResolve({filter:/airship\/bouquet\.js$/},()=>({path:path.join(here,'crown.js')}))
   }}]})
 return result.outputFiles[0].contents
}
await run(settings,compile)
