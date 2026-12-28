// Fixed photographic views and oblique model-only checks in the ambulatory.
// Save the material IDs separately; no reference photograph enters a frame.
const fs=require('node:fs'),path=require('node:path')
const assert=require('node:assert/strict')
const {chromium}=require('playwright-core'),esbuild=require('esbuild')
const repo=path.resolve(__dirname,'../../..'),all=require('../pairs.cjs')
const dest=process.argv[2]
assert.ok(dest,'Usage: node scripts/europe/ambulatory/martin-review.cjs <output> [--quick] [--previous <old ambulatory source>]')
const brief=process.argv.includes('--quick')
const prev=process.argv.indexOf('--previous')
// Isolate the three edited files in memory. No checkout or writes to the
// current scene are needed to render a previous revision for comparison.
const plugins=prev<0?[]:[{name:'previous-monuments',setup(build){
  const dir=path.resolve(process.argv[prev+1])
  build.onLoad({filter:/[/\\]inside[/\\]ambulatory[/\\](light|paintings|pontiffs)\.js$/},args=>({
    contents:fs.readFileSync(path.join(dir,path.basename(args.path)),'utf8'),
    resolveDir:path.dirname(args.path)
  }))
}}]
const group=['wall190','wall191','wall193','wall132']
const guards=['wall136','wall137','wall140','wall141','vestry127','vestry197','caracciolo','bart2025','rosario','south2']
const ids=['southAshlar','northAshlar','pierAshlar','pontiffs','wallArt','stone','oak','gold','iron']
const photo=key=>all.find(q=>q.indoor&&q.id==='milan'&&q.key===key)
const oblique=require('./papal.json')[1].frames['192']
const other={
  surround:[[129.24,1.613,11.939],[129.24,4.05,19.041],65],
  fromWest:[[125.76,1.587,15.06],[129.24,4.362,18.978],68],
  fromEast:[[132.357,1.606,14.54],[129.24,4.23,18.76],67],
  tabletSide:[[130.598,1.579,16.534],[129.237,4.18,19.077],39],
  crown:[[129.174,1.61,14.84],[129.242,6.316,18.756],31],
  lowPanel:[[129.247,1.64,15.312],[129.246,2.19,19.16],53],
  northWide:[[128.87,1.606,-13.271],[128.64,2.89,-19.14],48],
  acrossRose:[[130.59,1.628,-16.31],[128.572,2.534,-19.07],47],
  fromPier:[[127.58,1.57,-16.56],[128.798,2.59,-19.012],53],
  aisle:[[129.451,1.602,12.12],[133.602,2.814,17.66],71]
}
const names=Object.entries(other).map(([key,[eye,target,fov]])=>({key,camera:{eye,target},fov,frame:[1040,760]}))
const poses=[...group.map(photo),...names,{key:'oldSide',camera:oblique,frame:[704,856],...oblique},
             ...(brief?[]:[...guards.map(photo),...group.map(k=>({...photo(k),key:k+'Night',night:1}))])]
async function run(){
 fs.mkdirSync(dest,{recursive:true})
 const result=await esbuild.build({
   stdin:{resolveDir:repo,contents:`
import * as T from 'three'
import {interior} from './web/europe/inside/index.js'
import {lens} from './web/europe/lens.js'
window.prepare=async function(){
 const shell=await interior()
 const renderer=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:true})
 renderer.autoClear=false
 renderer.info.autoReset=false
 const low=matchMedia('(pointer:coarse)').matches||navigator.hardwareConcurrency<5
 const view=lens(renderer,low)
 document.body.appendChild(renderer.domElement)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,.043,440)
 scene.background=new T.Color(0x151311)
 scene.add(shell.group)
 scene.updateMatrixWorld()
 window.masks=function(){
   const ids=${JSON.stringify(ids)}
   const mats=[]
   scene.background=new T.Color(0)
   shell.group.traverse(m=>{
     if(!m.isMesh)return
     const i=ids.indexOf(m.name.split(' / ').pop())+1
     if(m.material.transparent){m.visible=false;return}
     if(!mats[i])mats[i]=new T.MeshBasicMaterial({side:T.DoubleSide,color:0x010101*25*i})
     m.material=mats[i]
   })
 }
 window.shoot=function(q,mask=false){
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
  renderer.info.reset()
  if(!mask){
    const t=q.visitorTime??6.73
    shell.update(t,night,camera)
    shell.reflect(renderer,scene,camera,t,low,true)
    view.render(scene,camera,night,true)
  }else{
    renderer.clear()
    renderer.render(scene,camera)
  }
  const walk=shell.canWalk(eye[0],eye[2])
  return {key,walk,calls:renderer.info.render.calls,triangles:renderer.info.render.triangles,
    image:mask?renderer.domElement.toDataURL('image/png'):renderer.domElement.toDataURL('image/jpeg',.969)}
 }
 return {low,stations:shell.views.length,blocked:shell.views.filter(v=>!shell.canWalk(v.eye[0],v.eye[2])).length}
}
`},
   bundle:true,write:false,minify:true,target:'es2022',format:'iife',plugins,
   loader:{'.webp':'dataurl','.bin':'binary','.jpg':'dataurl','.gz':'binary'}
 })
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
  const page=await browser.newPage({viewport:{width:1300,height:1100}})
  const errors=[]
  page.on('pageerror',e=>errors.push(String(e)))
  page.on('console',e=>{if(e.type()==='error')errors.push(e.text())})
  await page.addScriptTag({content:result.outputFiles[0].text})
  const test=await page.evaluate(()=>window.prepare())
  assert.ok(test.stations>=314&&test.blocked===0)
  const stats=[]
  for(const shot of poses){
    const {image,...stat}=await page.evaluate(q=>window.shoot(q),shot)
    fs.writeFileSync(dest+'/'+shot.key+'.jpg',Buffer.from(image.split(',')[1],'base64'))
    stats.push(stat)
    assert.equal(errors.length,0,errors.join('\n'))
  }
  await page.evaluate(()=>window.masks())
  for(const shot of group.map(photo)){
    const {image}=await page.evaluate(q=>window.shoot(q,true),shot)
    fs.writeFileSync(dest+'/'+shot.key+'-id.png',Buffer.from(image.split(',')[1],'base64'))
  }
  console.log({...test,poses:stats.length,unwalkable:stats.filter(q=>!q.walk).map(q=>q.key)})
  fs.writeFileSync(dest+'/stats.json',JSON.stringify({...test,stats,ids},null,2))
  assert.equal(errors.length,0,errors.join('\n'))
  assert.ok(stats.every(q=>q.walk))
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
