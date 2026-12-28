// Run from the temporary Prague directory after station registration.
// Real WebGL geometry and survey logic with no network access or server.
const base=__dirname
const pkg=require('module').createRequire(base+'/_mala.js')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {buildSync}=pkg('esbuild')
const {chromium}=pkg('playwright-core')
const folder=path.resolve(process.env.MLDIR||'grading/latest')
const sourceRoot=path.resolve(base,'../../..')
if(folder===sourceRoot||folder.startsWith(sourceRoot+path.sep)){
  throw Error('Use the temporary Prague workspace for the Malá Strana checks')
}
const app=`
  import * as T from 'three'
  import {createPrague} from '../../../web/europe/prague/index.js'
  import {lens} from '../../../web/europe/lens.js'
  import {atmosphere} from '../../../web/europe/sky.js'
  import {prepareSlopes,roofing} from '../../../web/europe/fabric/index.js'
  async function run(){
    const query=await createPrague({prepare:prepareSlopes})
    const scene=new T.Scene(),group=query.group
    scene.add(group)
    const updater=await roofing(query)
    scene.updateMatrixWorld(true)
    const ray=new T.Raycaster()
    const crossing=group.getObjectByName('Malostranské náměstí')
    window.summary=crossing?{geometry:crossing.userData,parts:crossing.children.map(t=>[t.name,t.geometry?.attributes.position.count])}:{before:true}
    const camera=new T.PerspectiveCamera(55,1,.092,4192)
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    const air=await atmosphere(scene,renderer,false)
    const output=lens(renderer,false)
    window.draw=q=>{
      query.setOriginal(Boolean(q.original))
      const [x,,z]=q.eye
      if(q.foot)q.eye[1]=query.walk(x,z)+1.63
      camera.position.set(...q.eye)
      camera.up.set(...(q.up||[0,1,0]))
      camera.lookAt(...q.target)
      camera.aspect=q.w/q.h
      camera.near=q.nearClip||.092
      camera.fov=q.fov
      camera.userData.calendar=q.ref
      camera.userData.cylinder=q.cylinder
      camera.setViewOffset(q.w,q.h,(q.hShift||0)*q.w*.5,(q.shift||0)*q.h*.5,q.w,q.h)
      camera.updateProjectionMatrix()
      const night=air.update(0,0,camera,q.night?2:q.dusk?1:0,true)
      query.update(0,night,camera)
      updater(camera)
      renderer.setSize(q.w,q.h)
      if(q.ref==='roof29'||q.ref==='roof16'||q.ref==='roof19')output.render(scene,camera,night,false)
      else renderer.render(scene,camera)
      if(renderer.getContext().isContextLost())throw Error('WebGL context lost')
      const access=[]
      const blocked=(x,z)=>query.lookup(x,z).y-query.walk(x,z)>1.09
      if(q.foot){
        if(blocked(x,z))throw Error('Closed viewpoint '+q.eye)
        for(let i=0;i<16;i++){
          const c=Math.cos(i*Math.PI/8),s=Math.sin(i*Math.PI/8)
          let n=0
          while(n<40&&!blocked(x+(n+1)*c*.1,z+(n+1)*s*.1))n++
          access.push(n)
        }
      }
      const pixels=(q.sample||[]).map(([x,y])=>{
        let u=x/q.w,v=1-y/q.h
        if(q.cylinder){
          const {axisY,focalWidth:f}=q.cylinder
          const a=(u-.5)/f,k=Math.cos(.5/f)
          v=axisY+(v-axisY)*k/Math.cos(a)
          u=.5+Math.tan(a)*f*k
        }
        ray.setFromCamera(new T.Vector2(u*2-1,v*2-1),camera)
        ray.near=camera.near/ray.ray.direction.dot(camera.getWorldDirection(new T.Vector3()))
        const p=ray.intersectObjects(scene.children,true).find(r=>r.object.visible&&r.face&&!r.object.name.includes("canopy"))
        return [x,y,p?.object.name,p?.faceIndex,p&&[p.face.a,p.face.b,p.face.c].map(i=>[0,1,2].map(j=>+p.object.geometry.attributes.position.array[i*3+j].toFixed(3))),p?.point.toArray().map(n=>+n.toFixed(3))]
      })
      if(q.foot&&Math.max(...access)<10)throw Error('Not accessible '+access)
      const clear=q.eye[1]-query.height(x,z)
      return {clear,jpg:renderer.domElement.toDataURL('image/jpeg',.969),access,pixels}
    }
    window.cleanup=()=>{
      query.dispose()
      renderer.dispose()
      return true
    }
  }
  run().catch(e=>window.failure=e.message+' '+e.stack)
`
function makeViews(){
  const out={}
  const capture=(id,eye,target,fov,foot=false)=>out[id]={eye,target,fov,w:1088,h:748,foot}
  capture('square',[-536,80,-111],[-502,9,-189],57)
  capture('junction',[-514,57,-119],[-536,10,-146],62)
  capture('platform',[-512.85,0,-168.1],[-490,17,-217],62,true)
  capture('track',[-509.28,0,-192],[-504,13,-219],61,true)
  capture('platform2',[-503.6,0,-184.5],[-521,13,-152],62,true)
  capture('north',[-493,0,-220],[-516,14,-175],65,true)
  capture('curve',[-515,0,-146],[-499,15,-225],62,true)
  capture('south',[-528,0,-133],[-520,18,-219],56,true)
  capture('street',[-554,0,-100],[-531,15,-162],56,true)
  capture('station',[-499,0,-167],[-558,33,-160],64,true)
  capture('trackDusk',[-509.28,0,-192],[-504,13,-219],61,true)
  out.trackDusk.dusk=true
  capture('mapN',[-506,114,-183],[-506,9,-183.001],35)
  capture('mapS',[-530,114,-135],[-530,9,-135.001],36)
  for(const p of require("./mala_views.json")){
    out[p.key]=p
    out[p.key+"Free"]={...p.fly,w:1120,h:700,foot:true}
  }
  Object.assign(out,JSON.parse(process.env.MLPOSE||'{}'))
  return out
}
async function run(){
  const views=makeViews()
  const ids=process.argv.length>2?process.argv.slice(2):[]
  const picks=JSON.parse(process.env.MLSAMPLE||'{}')
  fs.mkdirSync(folder,{recursive:true})
  const scratch=fs.mkdtempSync(path.join(folder,'offline-'))
  const script=path.join(scratch,'check.js'),html=path.join(scratch,'index.html')
  let browser
  try{
    buildSync({stdin:{contents:app,resolveDir:fs.realpathSync(base)},bundle:true,outfile:script,target:'es2022',
      loader:{'.bin':'binary','.webp':'dataurl','.jpg':'dataurl','.png':'dataurl'}})
    fs.writeFileSync(html,'<meta charset="utf-8"><script src="check.js" defer></script>')
    browser=await chromium.launch({channel:'chrome',headless:true})
    const page=await browser.newPage()
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
    page.on('request',r=>{if(/^https?:/.test(r.url()))errors.push('Unexpected request '+r.url())})
    await page.goto(pathToFileURL(html).href)
    await page.waitForFunction(()=>window.draw||window.failure,null,{timeout:90000})
    if(await page.evaluate(()=>window.failure))throw Error(await page.evaluate(()=>window.failure))
    console.log(JSON.stringify(await page.evaluate(()=>window.summary), null, 2))
    const built=await page.evaluate(()=>window.built)
    Object.assign(views,built)
    fs.writeFileSync(path.join(folder,'frames.json'),JSON.stringify(views,null,2))
    if(!ids.length)ids.push(...Object.keys(views).filter(k=>!k.startsWith('castle')||k.length===7&&+k.at(-1)<4))
    for(const id of ids){
      const pose=views[id]
      if(!pose)throw Error('Unknown view '+id)
      const {jpg,access,pixels,clear}=await page.evaluate(q=>window.draw(q),{...pose,sample:picks[id]||[]})
      const buf=Buffer.from(jpg.split(',')[1],'base64')
      if(buf.length<12000||errors.length)throw Error(errors.join('\n')||'Incomplete shot '+id)
      fs.writeFileSync(path.join(folder,id+'.jpg'),buf)
      console.log(id,buf.length,clear.toFixed(3),access.length?JSON.stringify(access):'')
      for(const p of pixels){
        console.log(id,JSON.stringify(p))
      }
    }
    await page.evaluate(()=>window.cleanup())
  }finally{
    await browser?.close()
    for(const file of [script,html])fs.rmSync(file,{force:true})
    fs.rmdirSync(scratch)
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})
