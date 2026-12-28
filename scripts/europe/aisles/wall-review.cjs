// Seven fixed photographic registrations and standing views to both sides.
// The optional neutral pass measures the material response of the existing
// lighting setup. It is not part of the scene, or used to score a render.
const fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core')
const esbuild=require('esbuild'),all=require('../pairs.cjs')
const repo=path.resolve(__dirname,'../../..')
const dest=process.argv[2]
assert.ok(dest,'Usage: node scripts/europe/aisles/wall-review.cjs <output directory> [--neutral | --before]')
const neutral=process.argv.includes('--neutral'),before=process.argv.includes('--before')
const keys=['south1','south2','south3','south4','south5','brentano','editto']
const measured=keys.map(key=>all.find(q=>q.indoor&&q.id==='milan'&&q.key===key))
const controls={
  crucifixEdge:[[9.71,1.61,25.06],[6.5,1.85,28.74],58],
  sarcophagusEdge:[[13.02,1.61,25.36],[16.,1.88,28.53],57],
  thirdEdge:[[28.34,1.61,26.18],[25.6,1.69,28.74],53],
  fourthEdge:[[32.86,1.61,25.51],[35.36,2.04,28.6],53],
  lastWest:[[41.97,1.61,25.35],[44.44,2.19,28.72],57],
  lastEast:[[47.71,1.61,25.37],[45.11,2.21,28.68],58],
  lastWide:[[44.8,1.61,22.63],[44.8,2.36,28.76],52],
  low:[[15.76,1.61,26.05],[15.76,.95,28.69],46],
  north:[[16.,1.61,-23.07],[16.,2.51,-28.62],57],
  nextAltar:[[54.4,1.61,21.9],[54.4,3.21,28.62],65]
}
for(let i=1;i<=5;i++){
  const x=1.6+9.6*i
  if(i<5)controls['wide'+i]=[[x-4.8,1.61,22.48],[x-4.8,2.24,28.76],55]
  controls['joint'+i]=[[x,1.61,23.74],[x,1.92,28.75],53]
}
const poses=[...measured,...Object.entries(controls).map(([key,[eye,target,fov]])=>
  ({key,frame:[1040,760],camera:{eye,target},fov})),
  ...['south2','editto'].map(key=>({...measured[keys.indexOf(key)],key:key+'Night',night:1}))]
async function run(){
 fs.mkdirSync(dest,{recursive:true})
 const code=(await esbuild.build({
  stdin:{resolveDir:repo,contents:`
import * as T from 'three'
import {interior} from './web/europe/inside/index.js'
window.prepare=async function(){
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 document.body.appendChild(renderer.domElement)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,.04,300)
 scene.background=new T.Color(0x211e1d)
 const shell=await interior(),wall=[]
 scene.add(shell.group)
 scene.updateMatrixWorld()
 shell.group.traverse(m=>{
   if(m.isMesh&&/\\/ (ashlar|lowerWall)$/.test(m.name))wall.push(m)
 })
 if(${neutral||before}){
   const ashlar=wall.find(m=>m.name.endsWith(' / ashlar')).material
   for(const m of wall)if(m.name.endsWith(' / lowerWall'))m.material=ashlar
 }
 if(${neutral}){
   const grey=new T.DataTexture(new Uint8Array([188,188,188,255]),1,1)
   grey.colorSpace=T.SRGBColorSpace
   grey.needsUpdate=true
   const mats=new Set(wall.map(m=>m.material))
   for(const mat of mats){mat.map=mat.bumpMap=grey;mat.needsUpdate=true}
 }
 window.response=function(n,ledge=false){
   // A grey response map in metres. Restrict the draw to wall solids so
   // shadows from foreground details cannot turn into bright artefacts.
   const x=6.4+9.6*(n-1)
   const h=ledge?.05:2.4
   const orth=new T.OrthographicCamera(-4.8,4.8,h,-h,.05,1.2)
   renderer.setSize(480,ledge?5:240)
   if(ledge){
     orth.up.set(0,0,1)
     orth.position.set(x,.94,28.747);orth.lookAt(x,.559,28.747)
   }else{
     orth.position.set(x,2.4,28.38);orth.lookAt(x,2.4,28.8)
   }
   orth.updateProjectionMatrix();orth.updateMatrixWorld()
   shell.update(0,0,orth)
   shell.group.traverse(m=>{if(m.isMesh)m.visible=wall.includes(m)})
   renderer.render(scene,orth)
   return renderer.domElement.toDataURL('image/png')
 }
 window.shoot=function(q){
  const {key,frame:[w,h],bearing=0,hShift=0,shift=0,night=0}=q
  const {eye,target,up=[0,1,0]}=q.camera
  renderer.setSize(w,h)
  camera.fov=q.fov
  camera.clearViewOffset()
  camera.aspect=w/h
  camera.position.fromArray(eye)
  camera.up.fromArray(up)
  camera.lookAt(...target)
  if(bearing)camera.rotateZ(bearing)
  camera.setViewOffset(w,h,w*hShift*.5,h*shift*.5,w,h)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  shell.update(0,night,camera)
  shell.reflect(renderer,scene,camera,0,false,true)
  renderer.render(scene,camera)
  const walk=shell.canWalk(eye[0],eye[2])
  let edge
  if(key==='nextAltar'){
    const ray=new T.Raycaster()
    ray.setFromCamera({x:2*1037/w-1,y:1-2*305/h},camera)
    const hit=ray.intersectObject(shell.group,true)[0]
    edge={material:hit.object.name,point:hit.point.toArray()}
  }
  return {key,walk,edge,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,image:renderer.domElement.toDataURL('image/jpeg',.99)}
 }
 return {stations:shell.views.length,blocked:shell.views.filter(v=>!shell.canWalk(v.eye[0],v.eye[2])).length,
   wall:wall.map(m=>[m.name,m.geometry.index.count/3])}
}
`},
  bundle:true,write:false,minify:true,target:'es2022',format:'iife',
  loader:{'.webp':'dataurl','.bin':'binary','.jpg':'dataurl','.gz':'binary'}
 })).outputFiles[0].text
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:1300,height:1100}})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await page.addScriptTag({content:code})
  const test=await page.evaluate(()=>window.prepare())
  console.log(test)
  assert.ok(test.stations>=314&&test.blocked===0&&test.wall.length>0)
  const changed=test.wall.filter(([s])=>s.endsWith(' / lowerWall'))
  assert.ok(changed.length===1&&changed[0][1]===240)
  const stats=[]
  if(neutral){
    for(let n=1;n<=5;n++){
      const result=await page.evaluate(n=>window.response(n),n)
      fs.writeFileSync(dest+'/grey'+n+'.png',Buffer.from(result.split(',')[1],'base64'))
      const ledge=await page.evaluate(n=>window.response(n,true),n)
      fs.writeFileSync(dest+'/ledge'+n+'.png',Buffer.from(ledge.split(',')[1],'base64'))
    }
    assert.equal(errors.length,0,errors.join('\n'))
    return
  }
  for(const shot of poses){
    assert.ok(shot)
    const {image,...stat}=await page.evaluate(q=>window.shoot(q),shot)
    fs.writeFileSync(dest+'/'+shot.key+'.jpg',Buffer.from(image.split(',')[1],'base64'))
    stats.push(stat)
    assert.equal(errors.length,0,errors.join('\n'))
  }
  console.log({poses:stats.length,blocked:stats.filter(q=>!q.walk).map(q=>q.key)})
  fs.writeFileSync(dest+'/stats.json',JSON.stringify({...test,stats},null,2))
  assert.ok(stats.every(q=>q.walk))
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
