// Offline reflection capture. Run after park19.py and pass its scratch
// directory. The empty street is rendered at the five parking sites,
// using the existing road, shopfronts and sky. No live camera is added.
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url')
const root=process.cwd(),base=path.join(root,'web/europe/prague')
const {createRequire}=require('node:module'),pkg=createRequire(path.join(root,'package.json'))
const {buildSync}=pkg('esbuild'),{chromium}=pkg('playwright-core')
const dir=path.resolve(process.argv[2]),folder=path.join(dir,'probes')
const poses=JSON.parse(fs.readFileSync(path.join(dir,'park19.json')))
const src=`
import * as T from 'three'
import {mostecka} from './mostecka/model.js'
import {atmosphere} from '../sky.js'
import patch from 'grade-data'

function ground(x,z){
 let y=-Infinity
 for(const [a,b,c] of patch){
   if(x<Math.min(a[0],b[0],c[0])||x>Math.max(a[0],b[0],c[0])||
      z<Math.min(a[2],b[2],c[2])||z>Math.max(a[2],b[2],c[2]))continue
   const t=x-a[0],r=z-a[2],tx=b[0]-a[0],tz=b[2]-a[2],rx=c[0]-a[0],rz=c[2]-a[2]
   const det=tx*rz-tz*rx
   if(Math.abs(det)<1e-5)continue
   const u=(t*rz-r*rx)/det,v=(r*tx-t*tz)/det
   if(u<-.0001||u>1.0001||v<-.0001||u+v>1.0001)continue
   y=Math.max(y,a[1]+(b[1]-a[1])*u+(c[1]-a[1])*v)
 }
 if(!Number.isFinite(y))throw Error('missing grade at '+[x,z])
 return y
}
async function run(){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(90,1,.069,4930)
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 const sky=await atmosphere(scene,renderer,false)
 const block=new T.Group()
 scene.add(block)
 const street=await mostecka(block,ground)
 renderer.setSize(512,512)
 const directions=[[1,0,0],[0,0,1],[-1,0,0],[0,0,-1],[0,1,0],[0,-1,0]]
 camera.userData.calendar='roof19'
 window.cube=([x,z],i)=>{
  const [a,b,c]=directions[i],y=ground(x,z)+1.105
  camera.position.set(x,y,z)
  camera.up.set(0,1-Math.abs(b),-b)
  camera.lookAt(x+a,y+b,z+c)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  street.update(sky.update(0,0,camera,0,true),camera)
  renderer.render(scene,camera)
  if(renderer.getContext().isContextLost())throw Error('lost WebGL context')
  return renderer.domElement.toDataURL('image/png')
 }
}
run().catch(e=>window.failure=e.stack)`
async function capture(){
 fs.mkdirSync(folder,{recursive:true})
 const script=path.join(dir,'reflection.js'),entry=path.join(dir,'reflection.html')
 let browser
 try{
   buildSync({stdin:{contents:src,resolveDir:base},bundle:true,outfile:script,target:'es2022',
     alias:{'grade-data':path.join(dir,'grade.json')},
     loader:{'.bin':'binary','.webp':'dataurl','.jpg':'dataurl'}})
   fs.writeFileSync(entry,'<script src="reflection.js" defer></script>')
   browser=await chromium.launch({channel:'chrome',headless:true})
   const page=await browser.newPage({viewport:{width:512,height:512}}),errors=[]
   page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
   page.on('pageerror',e=>errors.push(e.message))
   page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())})
   await page.goto(pathToFileURL(entry).href)
   await page.waitForFunction(()=>window.cube||window.failure)
   if(await page.evaluate(()=>window.failure))throw Error(await page.evaluate(()=>window.failure))
   for(const [slot,id] of ['V0L2','V0L6','V0R1','V0R6','V0L8'].entries()){
     const pose=poses.find(row=>row.tag===id).pose
     for(let j=0;j<6;j++){
       const url=await page.evaluate(([p,k])=>window.cube(p,k),[pose,j])
       if(errors.length)throw Error(errors.join('\n'))
       fs.writeFileSync(path.join(folder,slot+'-'+j+'.png'),Buffer.from(url.split(',')[1],'base64'))
     }
     console.log('captured',id,slot)
   }
 }finally{
   if(browser)await browser.close()
   for(const f of [script,entry])if(fs.existsSync(f))fs.unlinkSync(f)
 }
}
capture().catch(e=>{console.error(e);process.exitCode=1})
