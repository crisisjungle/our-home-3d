const fs=require('node:fs'),path=require('node:path')
const repo=path.resolve(__dirname,'../../..')
const {chromium}=require('playwright-core')
const esbuild=require('esbuild')
const assert=require('node:assert/strict')
const all=require('../pairs.cjs')
const dest=process.argv[2]
assert.ok(dest,'Usage: node scripts/europe/pavement/review.cjs <output directory>')

// Eight measured comparison poses. Extra poses test parallax, the edges
// of the inlaid courses and oblique views behind the two screens.
const measured=['south3','shell','inlay','altar37','tarchetta','south2','altar6','altar34']
const poses={
 thirdTop:[[25.6,3.625,27.372],[25.6,0,27.372],61,[0,0,1]],
 thirdWide:[[25.6,8.091,24.01],[25.6,0,24.01],61,[0,0,1]],
 thirdLeft:[[27.137,1.63,25.413],[25.49,0,27.72],46],
 thirdRight:[[24.018,1.625,25.812],[25.614,0,27.928],44],
 thirdAcross:[[25.032,.282,26.656],[25.634,0,27.695],42],
 thirdWall:[[25.831,.99,26.139],[25.462,.19,28.722],53],

 shellTurn:[[69.44,1.24,13.51],[70.14,0,14.52],68],
 shellEdge:[[72.61,1.59,15.75],[70.01,0,14.21],69],
 shellSkim:[[69.39,.24,14.94],[72.01,0,14.11],43],
 inlayTurn:[[15.85,1.39,-16.23],[15.75,0,-14.39],67],
 inlayEdge:[[14.78,.91,-14.71],[16.49,0,-14.24],62],
 shellTop:[[71.89,5.6,14.4],[71.89,0,14.4],76,[1,0,0]],
 inlayTop:[[15.61,4.95,-14.4],[15.61,0,-14.4],74,[-1,0,0]],
 newTop:[[25.72,3.15,-26.32],[25.72,0,-26.32],82,[0,0,-1]],
 fifth:[[44.8,1.6,-21.52],[44.8,0,-25.27],65],
 west:[[16,1.62,23.69],[15.85,0,26.23],59],
 agTop:[[54.4,6.72,22.39],[54.4,0,22.39],65,[0,0,1]],
 agTurn:[[53.21,1.66,20.9],[54.32,.31,24.18],56],
 agLeft:[[56.2,1.63,21.52],[55.66,.54,24.2],60],
 agRight:[[52.44,1.63,21.71],[53.91,.5,24.62],67],
 carFront:[[54.4,1.62,-21.1],[54.4,.94,-25.1],61],
 carSide:[[51.48,1.61,-22.23],[54.62,.92,-25.04],57],
 carRight:[[57.12,1.53,-22.29],[54.76,.87,-24.78],61],
 carCross:[[54.56,1.57,-22.55],[54.45,1.26,-25.22],42],
 head:[[9,1.63,0],[72,13,0],64]
}
async function run(){
 fs.mkdirSync(dest,{recursive:true})
 const code=(await esbuild.build({
  stdin:{resolveDir:repo,contents:`
import * as T from 'three'
import {interior} from './web/europe/inside/index.js'
import {joint} from './web/europe/inside/pavement/vescovi.json'
window.prepare=async function(){
 const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
 document.body.appendChild(renderer.domElement)
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(50,1,.04,300)
 scene.background=new T.Color(0x211e1d)
 const shell=await interior()
 scene.add(shell.group)
 scene.updateMatrixWorld()
 window.walkCheck=()=>shell.views.map((q,i)=>({i,eye:q.eye,name:q.name,walk:shell.canWalk(q.eye[0],q.eye[2]),height:shell.ground(q.eye[0],q.eye[2])}))
 window.shoot=function(q){
  const {key,frame:[w,h],index,bearing=0,hShift=0,shift=0}=q
  const chosen=q.camera||shell.views[index]
  const {eye,target,up=[0,1,0]}=chosen
  renderer.setSize(w,h)
  camera.fov=q.fov||chosen.fov
  camera.clearViewOffset()
  camera.aspect=w/h
  camera.position.fromArray(eye)
  camera.up.fromArray(up)
  camera.lookAt(...target)
  if(bearing)camera.rotateZ(bearing)
  camera.setViewOffset(w,h,w*hShift*.5,h*shift*.5,w,h)
  camera.updateProjectionMatrix();camera.updateMatrixWorld()
  shell.update(0,0,camera)
  shell.reflect(renderer,scene,camera,0,false,true)
  renderer.render(scene,camera)
  const walk=shell.canWalk(eye[0],eye[2])
  let stone
  if(key==='south2'){
    const checks=[]
    const ray=new T.Raycaster()
    for(let i=0;i<=50;i++){
      const x=eye[0]+i*(15.9079565-eye[0])/50,z=eye[2]+i*(27.3633079-eye[2])/50
      ray.set(new T.Vector3(x,1.61,z),new T.Vector3(0,-1,0))
      const h=ray.intersectObject(shell.group,true)[0]
      checks.push({x,z,y:h?.point.y,ok:shell.canWalk(x,z),uv:h?.uv?.toArray()})
    }
    stone={count:checks.length,nonwalkable:checks.filter(q=>!q.ok).length,high:checks.filter(q=>!Number.isFinite(q.y)||Math.abs(q.y)>.002).length,from:checks[0],to:checks.at(-1)}
  }
  if(key==='south3'){
    const bands=['floor','runner'].map(k=>shell.group.getObjectByName('祭台及侧廊 / '+k))
    if(bands.some(b=>!b))throw Error('Missing registered floor batches')
    const counts=[0,0],ray=new T.Raycaster()
    let maxY=0,conflicts=0
    // Check the long material boundary and the four field edges without
    // using a raster depth tolerance or the walk query as a substitute.
    for(let i=0;i<57;i++){
      const x=21.403+8.394*(i+.197)/57
      for(const d of [19.803,24.071,27.63,joint-.144,joint-.001,joint+.001,joint+.144,28.79]){
        const side=Number(d>joint)
        ray.set(new T.Vector3(x,.02,d),new T.Vector3(0,-1,0))
        const hits=ray.intersectObjects(bands,false)
        if(hits.length!==1||hits[0].object!==bands[side])conflicts++
        else {
          counts[side]++
          maxY=Math.max(maxY,Math.abs(hits[0].point.y))
        }
      }
    }
    stone={counts,maxY,conflicts}
  }
  return {key,eye,target,up,walk,stone,n:renderer.info.render.calls,image:renderer.domElement.toDataURL('image/jpeg',.99)}
 }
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
  await page.evaluate(()=>window.prepare())
  const allwalk=await page.evaluate(()=>window.walkCheck())
  fs.writeFileSync(dest+'/walk.json',JSON.stringify(allwalk))
  assert.ok(allwalk.length>=314)
  assert.deepEqual(allwalk.filter(p=>!p.walk||!Number.isFinite(p.height)),[])
  console.log('Interior stations checked',allwalk.length)
  const stats=[]
  for(const key of [...measured,...Object.keys(poses)]){
    const [eye,target,fov,up]=poses[key]||[]
    const shot=measured.includes(key)?all.find(q=>q.indoor&&q.id==='milan'&&q.key===key):
      {key,camera:{eye,target,up},fov,frame:[1032,764]}
    assert.ok(shot,key)
    const {image,...stat}=await page.evaluate(q=>window.shoot(q),shot)
    fs.writeFileSync(dest+'/'+key+'.jpg',Buffer.from(image.split(',')[1],'base64'))
    console.log(key,stat.n,stat.walk,stat.stone||'')
    if(measured.includes(key))assert.ok(stat.walk,key)
    if(key==='south3'){
      assert.deepEqual(stat.stone.counts,[285,171])
      assert.equal(stat.stone.conflicts,0)
      assert.ok(stat.stone.maxY<1e-6)
      assert.ok(stat.walk)
    }
    if(key==='south2'){
      // The 51st test point is inside the Visconti plinth exclusion.
      const {count,nonwalkable,high,from,to}=stat.stone
      assert.equal(count,51)
      assert.equal(nonwalkable,1)
      assert.ok(from.ok&&!to.ok&&high===0)
      assert.ok(Math.hypot(to.uv[0]-.25,to.uv[1]-.75)<1e-4)
    }
    stats.push(stat)
    assert.equal(errors.length,0,errors.join('\n'))
  }
  fs.writeFileSync(dest+'/stats.json',JSON.stringify(stats))
 }finally{await browser.close()}
}
run().catch(e=>{console.error(e);process.exitCode=1})
