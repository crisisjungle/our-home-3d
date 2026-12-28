// Local, offline review of Palazzo Reale and the two portici. Does not bake.
// The terrace pose is unchanged, with one metre added for the Duomo sill.
// The second view is an independent alignment to Leonhard Lenz's 2022 photo.
const {chromium}=require('playwright-core')
const {buildSync}=require('esbuild')
const {strict:assert}=require('node:assert')
const path=require('node:path'),fs=require('node:fs')
const terrace=require('../milan/terrace-fit.json')
const toPiazza=([x,y,z])=>[x,y+1,z]
const stations={
 flight:{...terrace,eye:toPiazza(terrace.eye),target:toPiazza(terrace.target),w:1440,h:1128},
 front:{eye:[14.536,1.859,73.969],target:[19.74,1.968,82.508],up:[-.019,1,-.001],
   fov:84.733,hShift:.002,shift:-.002,w:1536,h:1025},
 entry:{eye:[27.338,1.82,95.734],target:[37.09,7.68,112.04],fov:43},
 wing:{eye:[16,1.72,101],target:[-.61,4.12,123.775],fov:45},
 plan:{eye:[25.47,69,92.59],target:[25.47,0,92.59],up:[.513,0,.858],fov:44},
 north:{eye:[-120,1.91,-69.44],target:[-94,2.94,-69.61],fov:67},
 south:{eye:[-120,1.91,65.94],target:[-94,2.94,66.22],fov:67},
}
const out=path.resolve(process.argv[2]||'')
if(!process.argv[2]||(out+path.sep).startsWith(path.resolve('.')+path.sep))throw Error('Use a path outside the project')
const content=String.raw`
import * as T from 'three'
import {surroundings} from './galleria/index.js'
window.start=async()=>{
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 const model=await surroundings(),scene=new T.Scene()
 scene.background=new T.Color(0x9dc6ec)
 const sun=new T.DirectionalLight(0xffefda,1.9)
 sun.position.set(-18,92,-51)
 scene.add(model.group,new T.HemisphereLight(0xffffff,0xb1967e,1.84),sun)
 const cam=new T.PerspectiveCamera(24,1,.15,800)
 window.inspectView=shot=>{
   const {w=1190,h=710,eye,target,hShift=0,shift=0,fov,up=[0,1,0]}=shot
   cam.clearViewOffset()
   cam.position.fromArray(eye);cam.up.fromArray(up);cam.lookAt(...target)
   cam.aspect=w/h;cam.fov=fov
   if(hShift||shift)cam.setViewOffset(w,h,w*hShift*.5,h*shift*.5,w,h)
   cam.updateProjectionMatrix();cam.updateMatrixWorld()
   renderer.setSize(w,h)
   model.update(0,0,cam)
   renderer.render(scene,cam)
   if(renderer.getContext().isContextLost())throw Error('WebGL context lost')
   return renderer.domElement.toDataURL('image/jpeg',.97).split(',')[1]
 }
}
`
;(async()=>{
 fs.mkdirSync(out,{recursive:true})
 const script=buildSync({stdin:{contents:content,resolveDir:path.resolve(__dirname,'../../../web/europe')},
   loader:{'.webp':'dataurl'},bundle:true,write:false,format:'iife',minify:true}).outputFiles[0].text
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
