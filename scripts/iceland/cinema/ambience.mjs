// Re-record the game's own wind and water in stereo, against the shot paths.
// Run the offline audio graph with no clock jitter and no cabin chimes.
import fs from 'node:fs'
import path from 'node:path'
import {chromium} from 'playwright-core'
import {buildSync} from 'esbuild'
import {takes,seconds} from './score.js'
import {frameAt} from './tracks.js'

const out=path.resolve(process.argv[2])
fs.mkdirSync(out,{recursive:true})
const src=fs.readFileSync(new URL('../../../web/airship/sound.js',import.meta.url),'utf8')
const js=buildSync({stdin:{contents:src.replace('ctx.sampleRate*3.6','ctx.sampleRate*'+(seconds+5))
 .replace('let seed=123459','let seed=window.windSeed')},format:'iife',globalName:'nature',bundle:true,write:false}).outputFiles[0].text
const commands=[]
for(let i=0;i<seconds*15;i++){
  const t=i/15,cut=takes.find(c=>t<c.origin+c.duration)
  const s=frameAt(cut,(t-cut.origin)/cut.duration)
  const [e,n,h]=s.anchor||s.pose
  const v=frameAt(cut,(t-cut.origin+.033)/cut.duration).pose
  const speed=s.anchor?4:Math.hypot(v[0]-e,v[1]-n,v[2]-h)*30
  commands.push({t,e,n,h,speed:Math.min(55,speed),cloud:.2*(s.flakes||0),inside:!!s.home,wet:/^0[23]_/.test(cut.id)?.13:0})
}
const browser=await chromium.launch({channel:'chrome'})
try{
 const page=await browser.newPage()
 await page.context().setOffline(true)
 await page.addScriptTag({content:js})
 for(const seed of [123459,810837]){
   await page.evaluate(async({seed,commands,seconds})=>{
     window.windSeed=seed
     const ctx=new OfflineAudioContext(1,48000*seconds,48000)
     const wind=nature.windscape(ctx,0)
     for(const {t,e,n,h,speed,cloud,inside,wet} of commands){
       wind.update('iceland',{hike:{e,n,h},external:!inside,turn:0,speed,v:0,
         motion:{cloud,airSpeed:speed,wet}},false,t)
     }
     const samples=(await ctx.startRendering()).getChannelData(0)
     window.pcm=new Uint8Array(samples.buffer)
   },{seed,commands,seconds})
   const parts=[]
   for(let pos=0;pos<48000*seconds*4;pos+=524288){
     const b64=await page.evaluate(pos=>{
       let text=''
       for(let j=pos;j<pos+524288;j+=8192)text+=String.fromCharCode(...window.pcm.subarray(j,j+8192))
       return btoa(text)
     },pos)
     parts.push(Buffer.from(b64,'base64'))
   }
   const track=Buffer.concat(parts)
   if(track.length!==48000*seconds*4)throw Error('Incomplete environmental stem')
   fs.writeFileSync(path.join(out,seed===123459?'field-L.f32':'field-R.f32'),track)
 }
}finally{await browser.close()}
