// Offline check of the Milan sanctuary in the actual interior renderer.
// Use an external directory for screenshots. No alterations to releases.
const {chromium}=require('playwright-core')
const {buildSync}=require('esbuild')
const {strict:assert}=require('node:assert')
const path=require('node:path'),fs=require('node:fs')
const root=path.resolve('web/europe')
const lens=require(path.resolve('scripts/europe/ambulatory/axialCapitals.json'))
const ends=(x,y,a,f,w,h)=>({eye:[x,y,0],target:[x+100,y+100*Math.tan(a*Math.PI/180),0],fov:f,w,h})
// External camera files let related chapel surveys share this exact renderer.
const stations=process.env.SANCTUARY_LENSES
 ? JSON.parse(fs.readFileSync(process.env.SANCTUARY_LENSES,'utf8'))
 : {
 choirchoir:{...lens.choir,w:960,h:1444},
 choirrose:{...lens.rose,w:1296,h:996},
 ccs16:{eye:[91.01119,1.64855,13.83414],target:[91.01119+10*Math.cos(.5076),1.64855+10*Math.tan(.27482),13.83414-10*Math.sin(.5076)],
   fov:360/Math.PI*Math.atan(712/1714.20977),w:1920,h:1424,hShift:1-934.05434/960,shift:1-721.25528/712,roll:-.00138},
 mensa:{eye:[94.48,1.63,-1.03],target:[105.28,1.84,0],fov:26,w:1190,h:852},
 ccs19:ends(58.733,1.502,3.203,13.726,1920,1451),
 ccs14:ends(58.986,1.606,8.311,19.322,1280,957),
 ccs13:ends(58.453,1.546,12.826,26.98,960,710),
 video514:ends(55.466,1.521,3.615,12.828,640,360),
 video517:ends(54.822,1.528,3.126,6.433,640,360),
 west:{eye:[91,1.63,0],target:[120.3,5.84,0],fov:24,w:1180,h:1010},
 close:{eye:[94.7,1.63,-1.3],target:[120.3,5.42,0],fov:13.2,w:1148,h:883},
 cross:{eye:[106.93,1.66,-2.61],target:[120.3,5.45,0],fov:19.3,w:896,h:984},
 crown:{eye:[109.71,5.12,.19],target:[120.3,8.415,0],fov:25,w:975,h:966},
 organ:{eye:[91.0661,1.675,.127],target:[117.16,14,-6.8],fov:21.5,w:884,h:923},
 south:{eye:[91.0661,1.675,.127],target:[117.16,14,6.8],fov:21.5,w:884,h:923}
}
const out=path.resolve(process.argv[2]||'')
if(!process.argv[2]||(out+path.sep).startsWith(path.resolve('.')+path.sep))throw Error('Use a path outside the project')
const content=String.raw`
import * as T from 'three'
import {interior} from './inside/index.js'
import {lens} from './lens.js'
window.start=async()=>{
 const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true})
 renderer.autoClear=false;renderer.info.autoReset=false
 const model=await interior(),output=lens(renderer,false)
 const scene=new T.Scene()
 scene.background=new T.Color(0x151311)
 scene.add(model.group)
 const cam=new T.PerspectiveCamera(24,1,.043,440)
 window.inspectView=shot=>{
   const {w,h,eye,target,hShift=0,shift=0,fov,up=[0,1,0]}=shot
   cam.clearViewOffset()
   cam.userData.proofKey=shot.proofKey
   cam.position.fromArray(eye);cam.up.fromArray(up);cam.lookAt(...target)
   if(shot.roll)cam.rotateZ(shot.roll)
   cam.aspect=w/h;cam.fov=fov
   if(hShift||shift)cam.setViewOffset(w,h,w*hShift*.5,h*shift*.5,w,h)
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   renderer.setSize(w,h);renderer.info.reset()
   const night=shot.night??0
   model.update(6.73,night,cam)
   model.reflect(renderer,scene,cam,6.73,false,true)
   output.render(scene,cam,night,true)
   if(renderer.getContext().isContextLost())throw Error('WebGL context lost')
   return renderer.domElement.toDataURL('image/jpeg',.969).split(',')[1]
 }
}
`
;(async()=>{
 fs.mkdirSync(out,{recursive:true})
 const script=buildSync({stdin:{contents:content,resolveDir:root},loader:{'.webp':'dataurl','.jpg':'dataurl','.bin':'binary','.gz':'binary'},bundle:true,write:false,format:'iife',minify:true}).outputFiles[0].text
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const p=await browser.newPage(),errors=[]
  p.on('pageerror',e=>errors.push(e.message))
  p.on('console',e=>{if(e.type()==='error')errors.push(e.text().slice(0,500))})
  await p.context().setOffline(true)
  await p.addScriptTag({content:script})
  await p.evaluate(()=>window.start())
  for(const name of process.argv.length>3?process.argv.slice(3):Object.keys(stations)){
   assert.ok(stations[name])
   const src=await p.evaluate(o=>window.inspectView(o),stations[name])
   assert.deepEqual(errors,[])
   fs.writeFileSync(path.join(out,name+'-model.jpg'),Buffer.from(src,'base64'))
   console.log(name)
  }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
