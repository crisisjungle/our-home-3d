// A real Chrome/WebGL pass. The two additional shifted-lens views use
// vanishing points measured on the 2017 survey photographs (Uoaei1).
const {chromium}=require('playwright-core')
const {buildSync}=require('esbuild')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const out='/tmp/ai-runs/home/europe/tyn/qa'
const root=path.resolve(__dirname,'../../..')
const small=process.argv.includes('--small')
const width=small?824:1328,height=Math.round(width*9/16)
const programme=`
import * as T from 'three'
import {lens} from './web/europe/lens.js'
import {interior} from './web/europe/tyn/index.js'
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
renderer.autoClear=false
renderer.info.autoReset=false
const camera=new T.PerspectiveCamera(70,${width/height},.043,320)
renderer.setSize(${width},${height})
document.body.append(renderer.domElement)
const scene=new T.Scene()
scene.background=new T.Color(0x19191a)
const pass=lens(renderer,false)
let data
function pathTest(){
 const {canWalk,views}=data
 const w=500,h=306,marked=new Uint8Array(w*h),queue=[32+153*w]
 let i=0
 while(i<queue.length){
   const k=queue[i++]
   for(const step of [1,-1,w,-w]){
     const p=k+step,x=(p%w)*.1,z=(Math.floor(p/w)-153)*.1
     if(!marked[p]&&canWalk(x,z)){
       marked[p]=1;queue.push(p)
     }
   }
 }
 const unconnected=[]
 for(const {name,eye:[x,y,z]} of views){
   if(!canWalk(x,z)||!marked[Math.round(x*10)+(Math.round(z*10)+153)*w])unconnected.push(name)
 }
 return {count:queue.length,unconnected}
}
function crossing(eye){
 const leaks=new Set()
 for(const mesh of data.group.children){
   if(!mesh.isMesh)continue
   const g=mesh.geometry,xyz=g.attributes.position.array,ord=g.index.array
   for(let i=0;i<ord.length;i+=3){
     let prev=null
     for(let j=0;j<3;j++){
       const a=3*ord[i+j],c=3*ord[i+(j+1)%3]
       const d=xyz[a+1],e=xyz[c+1]
       if((d<eye)===(e<eye))continue
       const t=(eye-d)/(e-d)
       const x=T.MathUtils.lerp(xyz[a],xyz[c],t),z=T.MathUtils.lerp(xyz[a+2],xyz[c+2],t)
       if(prev){
         const steps=Math.ceil(Math.hypot(x-prev[0],z-prev[1])/.081)
         for(let p=0;p<=steps;p++){
           const u=T.MathUtils.lerp(prev[0],x,p/(steps||1))
           const v=T.MathUtils.lerp(prev[1],z,p/(steps||1))
           if(data.canWalk(u,v))leaks.add(Math.round(u*4)/4+','+Math.round(v*4)/4)
         }
       }
       prev=[x,z]
     }
   }
 }
 return [...leaks]
}
window.survey=()=>{
 const W=154,H=144
 renderer.setSize(W,H)
 renderer.autoClear=true
 const c=new T.PerspectiveCamera(96,W/H,.076,150)
 const bg=scene.background;scene.background=new T.Color(0xff00ff)
 const errors=[],gl=renderer.getContext(),pixels=new Uint8Array(W*H*4)
 const checks=data.views.map(i=>i.eye)
 checks.push([2.46,1.63,.47],[4.997,1.63,-.8],[6.69,1.63,-3.23],[8.66,1.63,2.75],[15.18,1.63,0],
  [16.59,1.63,9.431],[27.51,1.63,-10.04],[33.27,1.63,-10.117],[29.1,1.63,11.97],
  [25.11,1.63,11.11],[46.08,1.63,-9.87],[45.091,1.63,10.609])
 for(const [x,y,z]of checks){
  check(data.canWalk(x,z),'invalid probe '+[x,y,z])
  c.position.set(x,y,z)
  for(const [i,[a,b,d]]of [[1,0,0],[-1,0,0],[0,1,0],[0,-1,0],[0,0,1],[0,0,-1]].entries()){
   c.lookAt(x+a,y+b,z+d)
   renderer.clear();renderer.render(scene,c)
   gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
   let miss=0
   for(let q=0;q<pixels.length;q+=4){
     if(pixels[q]>181&&pixels[q+1]<43&&pixels[q+2]>185)miss++
   }
   if(miss)errors.push([x,z,i,miss])
  }
 }
 scene.background=bg
 renderer.autoClear=false
 return {views:checks.length*6,errors}
}
window.start=async()=>{
 data=await interior()
 scene.add(data.group);scene.updateMatrixWorld(true)
 let tris=0,vertices=0
 data.group.traverse(m=>{
   if(!m.isMesh)return
   for(const attr of Object.values(m.geometry.attributes)){
     check(attr.array.every(Number.isFinite),'non-finite '+m.name)
   }
   const g=m.geometry
   check(g.index.array.every(i=>i>=0&&i<g.attributes.position.count),'index '+m.name)
   tris+=g.index.count/3;vertices+=g.attributes.position.count
 })
 return {tris,vertices,...pathTest(),crossings:crossing(1.63),indirect:data.group.userData.indirect,
   views:data.views.map(r=>[...r.eye,...r.target,r.fov])}
}
window.draw=(row)=>{
 const [x,y,z,u,v,w,F,n=0,offset=null]=row
 camera.position.set(x,y,z)
 camera.lookAt(u,v,w)
 camera.clearViewOffset()
 if(offset){
   const [W,H,px,py]=offset
   renderer.setSize(W,H)
   camera.setViewOffset(W,H,W*.5-px,H*.5-py,W,H)
 }else{
   renderer.setSize(${width},${height})
   camera.aspect=${width/height}
 }
 camera.fov=F;camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
 data.update(0,n,camera)
 renderer.info.reset()
 if(offset){
   renderer.clear();renderer.render(scene,camera)
 }else pass.render(scene,camera,n,true)
 const gl=renderer.getContext()
 check(gl.getError()===gl.NO_ERROR,'WebGL error')
 return renderer.domElement.toDataURL('image/jpeg',.963)
}
window.dispose=()=>data.dispose()
`
function calibration(h,f,vy,eye=14.48,height=1.67,width=500){
 const s=width/500
 return [eye,height,0,55,height,0,360/Math.PI*Math.atan(.5*h/(f*s)),0,[width,h,width/2,vy*s]]
}
// Seconds in the 7 March 2021 ČT programme. Some inspection viewpoints
// are intentionally closer to the objects than the public walking route.
// Keep them separate from the user-facing set of views.
const checks={
  233:[45.06,.909,9.139,46.267,.451,9.871,32],
  248:[45.247,1.62,-11.279,48.779,3.662,-9.728,39],
  253:[44.71,2.987,-8.712,48.763,6.14,-9.949,28],
  263:[46.139,4.462,-9.47,48.454,4.837,-9.912,13],
  268:[46.313,1.94,-9.89,48.623,3.354,-9.919,40],
  283:[24.42,1.33,-6.40,27.844,2.503,-4.49,41],
  293:[22.95,1.661,.243,31.441,22.134,4.512,56],
  303:[36.39,1.31,2.943,37.421,0,2.82,22.6],
  308:[38.376,1.225,3.336,37.2,1.774,4.55,46],
  313:[38.45,1.226,3.256,37.175,3.386,4.543,53],
  333:[37.494,1.58,3.163,37.23,1.91,4.372,31],
  338:[14.983,1.651,-3.194,8.236,9.31,.523,58],
  343:[18.5,1.631,3.24,9.61,6.74,0,5.8],
}
async function capture(p,rows,prefix){
  for(const [i,row]of Object.entries(rows)){
    const data=await p.evaluate(row=>window.draw(row),row)
    fs.writeFileSync(path.join(out,prefix+'-'+i+'.jpg'),Buffer.from(data.split(',')[1],'base64'))
  }
}
async function run(){
 fs.mkdirSync(out,{recursive:true})
 const file=path.join(out,'nave-'+process.pid+'.html')
 const errors=[]
 let browser
 try{
   const code=buildSync({stdin:{contents:programme,resolveDir:root},format:'iife',target:'es2022',minify:true,
     loader:{'.bin':'binary','.webp':'dataurl','.jpg':'dataurl','.gz':'binary'},bundle:true,write:false}).outputFiles[0].text
   fs.writeFileSync(file,'<!doctype html><meta charset="utf-8"><style>body{margin:0}</style><body><script>'+code.replace(/<\/script/gi,'<\\/script')+'</script>')
   browser=await chromium.launch({channel:'chrome',headless:true})
   const p=await browser.newPage({viewport:{width,height}})
   p.on('pageerror',e=>errors.push(e.stack))
   p.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
   await p.goto(pathToFileURL(file).href,{timeout:90000})
   const info=await p.evaluate(()=>window.start())
   if(process.argv.includes('--survey'))info.background=await p.evaluate(()=>window.survey())
   console.log(JSON.stringify(info).slice(0,900))
   fs.writeFileSync(path.join(out,'nave.json'),JSON.stringify(info,null,2))
   if(!process.argv.includes('--test-only')){
     const rows=process.env.CAM?[JSON.parse(process.env.CAM)]:info.views.concat([calibration(347,368.969,259.75,12.58,1.556),calibration(781,556.863,617.27),[14.37,1.63,0,49.88,10.82,0,54,1]])
     await capture(p,rows,process.env.CAM?'probe':'nave')
     if(process.argv.includes('--compare'))await capture(p,checks,'check')
     if(process.argv.includes('--album'))await capture(p,{
       4:calibration(1334,368.969,259.75,12.58,1.556,1920),
       3:calibration(2998,556.863,617.27,14.48,1.67,1920)
     },'album')
   }
   assert.deepEqual(errors,[])
   await p.evaluate(()=>window.dispose())
   assert.deepEqual(info.unconnected,[])
   assert.deepEqual(info.crossings,[])
   if(info.background)assert.deepEqual(info.background.errors,[])
   assert.equal(info.indirect,true)
 }finally{
   await browser?.close()
   if(fs.existsSync(file))fs.unlinkSync(file)
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})
