// Verify the actual wall cut, the route and several eye-level viewpoints.
// The full IPR data are linked for this test but never copied into the repo.
const {chromium}=require('playwright-core')
const {buildSync}=require('esbuild')
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const out='/tmp/ai-runs/home/europe/tyn/qa'
const root=path.resolve(__dirname,'../../..')
const small=process.argv.includes('--small')
const width=small?832:1336,height=Math.round(width*9/16)
const programme=`
import * as T from 'three'
import {atmosphere} from './web/europe/sky.js'
import {lens} from './web/europe/lens.js'
import {createPrague} from './web/europe/prague/index.js'
import {prepareSlopes} from './web/europe/fabric/index.js'
import {passage,path,openPassage,approach} from './web/europe/tyn/entry.js'

const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const renderer=new T.WebGLRenderer({antialias:false,preserveDrawingBuffer:true})
renderer.autoClear=false
renderer.info.autoReset=false
const camera=new T.PerspectiveCamera(70,${width/height},.135,4930)
renderer.setSize(${width},${height})
document.body.append(renderer.domElement)
const scene=new T.Scene()
const pass=lens(renderer,false)
let cuts=0,prague,site,light
window.start=async()=>{
 const prepare=(meshes,header)=>{
   prepareSlopes(meshes,header)
   cuts=openPassage(meshes,header)
   check(cuts>0,'closed school')
   for(const key of ['wall3','wall6']){
     const {geometry,position,indices,owners}=meshes[key]
     check(owners.length*3===indices.length&&geometry.index.array===indices,'owner alignment '+key)
     for(const attr of Object.values(geometry.attributes)){
       check(attr.count*3===position.length,'attribute length')
       check(attr.array.every(Number.isFinite),'non-finite '+key)
     }
   }
 }
 ;[prague,light]=await Promise.all([createPrague({prepare}),atmosphere(scene,renderer,false)])
 site=await passage(prague.ground)
 scene.add(prague.group,site.group)
 site.group.updateMatrixWorld(true)
 for(const [x,z]of [[-37.544,-3.32],[-37.708,.097],[-38.403,.214],[-33.912,-3.024],
      [-35.754,-6.69],[-35.407,3.293],[-37.38,-10.684],[-1.5,1.15],[-1.5,-1.326]]){
   const p=site.group.localToWorld(new T.Vector3(x,0,z))
   check(site.obstacle(p.x,p.z)&&site.approach(p.x,p.z)==null,'invalid planter collision')
 }
 const samples=[],gaps=[],collisions=[]
 let prev
 for(let i=1;i<path.length;i++){
   const [x,z]=path[i-1],[a,b]=path[i],n=Math.ceil(Math.hypot(x-a,z-b)/.085)
   for(let j=0;j<n;j++){
     const u=T.MathUtils.lerp(x,a,j/n),v=T.MathUtils.lerp(z,b,j/n),h=approach(u,v)
     check(!site.obstacle(u,v),'route intersects furniture')
     if(!j)samples.push([u,v,h,prague.ground(u,v),prague.lookup(u,v).id])
     if(h==null){
       if(prague.lookup(u,v).y>prague.walk(u,v)+.86&&u<776.69)gaps.push([u,v])
       prev=null;continue
     }
     const eye=new T.Vector3(u,h+1.63,v)
     if(prev){
       const dir=eye.clone().sub(prev)
       const cast=new T.Raycaster(prev,dir.clone().normalize(),.0004,dir.length()+.001)
       const hit=cast.intersectObject(site.group,true)[0]
       if(hit)collisions.push([u,v,hit.object.name])
       check(Math.abs(eye.y-prev.y)<.185,'unwalkable step at '+[u,v])
     }
     prev=eye
   }
 }
 return {cuts,samples,gaps,collisions,triangles:site.group.children.reduce((a,o)=>a+o.geometry.index.count/3,0)}
}
window.draw=(row)=>{
 const [x,y,z,u,v,w,F,night=0,local=true]=row
 const toWorld=q=>local?site.group.localToWorld(q):q
 camera.position.copy(toWorld(new T.Vector3(x,y,z)))
 camera.lookAt(toWorld(new T.Vector3(u,v,w)))
 camera.fov=F;camera.updateProjectionMatrix();camera.updateMatrixWorld(true)
 const n=light.update(0,0,camera,night,true)
 prague.update(0,n,camera);site.update(0,n,camera)
 renderer.info.reset()
 pass.render(scene,camera,n,false)
 const gl=renderer.getContext();check(gl.getError()===gl.NO_ERROR,'WebGL error')
 return renderer.domElement.toDataURL('image/jpeg',.951)
}
`
const views=[
 [-54,9.213,-4,0,29,-4,59],
 [-42,9.242,-1.616,-25,12.465,-1.2,69],
 [-33.72,9.281,-1.205,-24.7,10.34,-.137,69],
 [-27.721,9.403,-.11,-7.5,9.718,-.75,70],
 [-18.22,9.55,-.422,-.1,9.78,-.107,70],
 [-8.904,9.671,-.903,-.333,10.206,-.134,62],
 [-5.114,9.73,-.431,-.5,10.918,-.065,77.43],
 [-2.203,9.91,.091,-.286,10.052,-.033,79],
 [-4.671,9.735,-.633,-12.534,9.706,-.639,72],
 [-3.71,10.1,1.14,.23,29.85,.54,67],
 [-42,9.242,-.33,-25,12.465,-2.7,69,2],
 [-8.904,9.671,-.903,-.333,10.206,-.134,62,2],
 [686.125,32.03,-111.08,747.38,20.736,-119.67,30,0,false],
]
async function run(){
 fs.mkdirSync(out,{recursive:true})
 const file=path.join(out,'entry-'+process.pid+'.html')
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
   console.log(JSON.stringify(info).slice(0,900))
   fs.writeFileSync(path.join(out,'entry.json'),JSON.stringify(info,null,2))
   if(!process.argv.includes('--test-only')){
     const rows=process.env.CAM?[JSON.parse(process.env.CAM)]:views
     for(const [i,row]of rows.entries()){
       const data=await p.evaluate(row=>window.draw(row),row)
       fs.writeFileSync(path.join(out,'entry-'+i+'.jpg'),Buffer.from(data.split(',')[1],'base64'))
     }
   }
   assert.deepEqual(errors,[])
   assert.deepEqual(info.gaps,[])
   assert.deepEqual(info.collisions,[])
 }finally{
   await browser?.close()
   if(fs.existsSync(file))fs.unlinkSync(file)
 }
}
run().catch(e=>{console.error(e);process.exitCode=1})
