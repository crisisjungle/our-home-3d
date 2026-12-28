// Run from the temporary Prague directory after oldHall_register.py.
// Real WebGL geometry and survey logic with no network access or server.
const base=__dirname
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {buildSync}=require('esbuild')
const {chromium}=require('playwright-core')
const folder=path.resolve(process.env.HALL_CAPTURE||'hall/qa')
const sourceRoot=path.resolve(base,'../../..')
if(folder===sourceRoot||folder.startsWith(sourceRoot+path.sep)){
  throw Error('Use the temporary Prague workspace for Old Town Hall captures')
}
const photos=['parapet','survey0','survey1','survey2','survey3','detail','map2','focus3',...Array.from({length:8},(_,i)=>'wall'+i)]
const app=`
  import * as T from 'three'
  import {decode,survey} from '../../../web/europe/prague/survey.js'
  import {material,loadPhotos} from '../../../web/europe/prague/materials.js'

  import {oldHall,maskOldHall} from '../../../web/europe/prague/oldHall/index.js'
  import {details} from '../../../web/europe/prague/details.js'
  import {roads} from '../../../web/europe/fabric/streets.js'
  import {relief} from '../../../web/europe/fabric/relief.js'
  import {ridgeCaps} from '../../../web/europe/fabric/ridges.js'

  import surveyRelief from '../../../web/europe/fabric/attics.webp'
  import data from '../../../web/europe/prague/data/city.bin'
  ${photos.map(key=>"import "+key+" from '../../../web/europe/prague/data/"+key+".webp'").join('\n')}
  async function run(){
    const {meshes,header}=decode(data)

    meshes.surveyRelief=relief(header)
    meshes.clayRidge=ridgeCaps(meshes.roofs,header)
    const hidden=maskOldHall(meshes,header)
    const query=survey(meshes,header,[])
    const state={treeRange:{value:86},night:{value:0},outlook:{value:false},original:{value:false},mask:query.mask}
    const scene=new T.Scene(),group=new T.Group()
    const sky=new T.HemisphereLight(0xe6f4ff,0xffefdb,1.87)
    const sun=new T.DirectionalLight(0xfff5d7,2.04)
    sun.position.set(-.4,.76,.68)
    scene.add(group,sky,sun)
    const pics=await loadPhotos({surveyRelief,${photos.join(',')}})
    for(const [key,r]of Object.entries(meshes)){
      if(!key.match(/^(wall|roofs|terrain|survey|finials|clayRidge)/))continue
      r.geometry.computeVertexNormals()
      const mesh=new T.Mesh(r.geometry,material(key,header.atlas,pics,state))
      mesh.name='Praha · '+key
      group.add(mesh)
    }

    await roads({group})
    const extra=await details(group,query.ground,meshes,header,pics,query.walk)
    const hall=await oldHall(group,meshes,header,state)
    const ray=new T.Raycaster()
    scene.updateMatrixWorld(true)
    let modes=0,total=0
    for(const original of [true,false]){
      query.setOriginal(original)
      for(const ids of [[1,14,30],Array.from({length:30},(_,i)=>i+1),[]]){
        query.setHiddenStatues(ids)
        let count=0
        for(const [key,m]of Object.entries(meshes)){
          if(!m.slots)continue
          const idx=m.geometry.index.array
          let active=0
          for(let i=0;i<m.slots.length;i++){
            if(m.superseded?.[i])continue
            if(ids.includes(m.slots[i])){count++;continue}
            for(let j=0;j<3;j++){
              if(m.indices[i*3+j]!==idx[active++])throw Error('Slot mask '+[key,original,ids,i])
            }
          }
          if(m.geometry.drawRange.count!==active)throw Error('Bad index length '+key)
        }
        if(ids.length&&count<=0)throw Error('Missing statues')
        total=Math.max(total,count)
        modes++
      }
    }
    const seen={}
    for(const [key,m]of Object.entries(meshes)){
      if(!m.superseded)continue
      const idx=m.geometry.index.array,t=m.geometry.drawRange.count
      let maxY=0,bad=0
      for(let i=0;i<t;i+=3){
        const verts=[idx[i],idx[i+1],idx[i+2]].map(n=>m.position.slice(3*n,3*n+3))
        const [x,y,z]=verts.reduce((a,b)=>a.map((p,j)=>p+b[j]/3),[0,0,0])
        if(Math.abs(x-656)<7&&Math.abs(z+60)<7&&y>47.85){bad++;if(maxY<y)maxY=y}
      }
      if(bad)throw Error("Remaining survey cap "+key+" "+bad)
      seen[key]=[m.indices.length,t,m.superseded.reduce((a,b)=>a+b,0),bad,maxY]
    }
    window.summary={materials:hall.group.children.map(m=>[m.material.name.split(" · ").pop(),m.geometry.attributes.position.count,m.geometry.index.count/3]),modes,total,hidden,seen,triangles:hall.group.children.reduce((a,m)=>a+m.geometry.index.count/3,0),size:group.children.length,tip:query.lookup(656.27,-59.93)}
    if(window.summary.tip.id!=='80697'||Math.abs(window.summary.tip.y-64.98)>.018)throw Error('Survey changed')
    const camera=new T.PerspectiveCamera(55,1,.092,900)
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    window.draw=q=>{
      const [x,y,z]=q.eye
      if(q.foot)q.eye[1]=query.walk(x,z)+1.63
      camera.position.set(...q.eye)
      camera.up.set(...(q.up||[0,1,0]))
      camera.lookAt(...q.target)
      camera.aspect=q.w/q.h
      camera.fov=q.fov
      camera.setViewOffset(q.w,q.h,(q.hShift||0)*q.w*.5,(q.shift||0)*q.h*.5,q.w,q.h)
      camera.updateProjectionMatrix()
      state.night.value=q.night||0
      scene.background=new T.Color(q.night?0x16213e:0xb4c9da)
      scene.fog=new T.Fog(scene.background,122,560)
      sun.intensity=q.night?0:2.04
      sky.intensity=q.night?.19:1.87
      hall.update(state.night.value,camera)
      extra.update(state.night.value)
      renderer.setSize(q.w,q.h)
      renderer.render(scene,camera)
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
      if(q.keepClear){
        for(let i=-4;i<=4;i++)for(let j=-4;j<=4;j++){
          ray.setFromCamera(new T.Vector2(i/4,j/4),camera)
          if(ray.intersectObject(hall.group,true).length)throw Error('Covered old K36 position')
        }
      }
      const pixels=(q.sample||[]).map(([x,y])=>{
        ray.setFromCamera(new T.Vector2(x/q.w*2-1,1-y/q.h*2),camera)
        const p=ray.intersectObjects(scene.children,true).find(r=>r.object.visible)
        return [x,y,p?.object.name,p?.faceIndex,p&&[p.face.a,p.face.b,p.face.c].map(i=>[0,1,2].map(j=>+p.object.geometry.attributes.position.array[i*3+j].toFixed(3))),p?.point.toArray().map(n=>+n.toFixed(3))]
      })
      if(q.foot&&access.some(n=>n<40))throw Error('Old Town Hall access changed: '+access)
      return {jpg:renderer.domElement.toDataURL('image/jpeg',.969),access,pixels}
    }
    window.cleanup=()=>{
      const textures=new Set(hall.group.children.map(m=>m.material.map).filter(Boolean))
      let released=0
      for(const t of textures)t.addEventListener('dispose',()=>released++)
      hall.dispose()
      if(hall.group.parent||released!==2)throw Error('Incomplete dispose')
      extra.dispose()
      renderer.dispose()
      return released
    }
  }
  run().catch(e=>window.failure=e.message+' '+e.stack)
`
async function run(){

  const angle=-.450905844,s=Math.sin(angle),c=Math.cos(angle)
  const see=(d,u,y,h,fov,w=750,height=1050)=>({
    eye:[656.211797+s*u+c*d,y,-59.924606-c*u+s*d],target:[656.211797,h,-59.924606],fov,w,h:height
  })
  const views={
    north:see(.57,36,32,39,55), east:see(38,0,32,39,55), en:see(48,23,8.87,27,60),
    low:see(24,0,9.1,19,68), high:see(24,8.9,57,47.5,54), top:see(22,-3.1,60,56,58),
    orloj:see(0,-33,8.94,26,66), gallery:see(15,0,50,48.89,43,821,575),
    tower:see(5.4,17.33,50.24,44.25,52,814,662),
    K36:{...require('./palaceCameras.json')[1],keepClear:true,w:1280,h:853},
  }
  const controls=JSON.parse(fs.readFileSync('hall/controls.json'))
  const compared=require('./oldHallViews.json')
  for(const o of [...controls,...compared]){
    const [w,h]=o.photo.size,key=o.key.slice(4)
    views['H'+key]={...o,w,h}
    if(compared.includes(o))views['W'+key]={...o.walk,w:1024,h:768,night:o.night||0,foot:true}
  }
  for(const k of ['H67','H116','orloj','low','gallery','north','en'])views[k+'n']={...views[k],night:1}
  const ids=process.argv.length>2?process.argv.slice(2):Object.keys(views)
  const picks=JSON.parse(process.env.HALL_SAMPLE||'{}')
  fs.mkdirSync(folder,{recursive:true})
  const script=path.join(folder,'check.js'),html=path.join(folder,'index.html')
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
    console.log(await page.evaluate(()=>window.summary))
    for(const id of ids){
      const pose=views[id]
      if(!pose)throw Error('Unknown view '+id)
      const {jpg,access,pixels}=await page.evaluate(q=>window.draw(q),{...pose,sample:picks[id]||[]})
      const buf=Buffer.from(jpg.split(',')[1],'base64')
      if(buf.length<12000||errors.length)throw Error(errors.join('\n')||'Incomplete shot '+id)
      fs.writeFileSync(path.join(folder,id+'.jpg'),buf)
      console.log(id,buf.length,access.length?JSON.stringify(access):'')
      for(const p of pixels){
        console.log(id,JSON.stringify(p))
      }
    }
    console.log(await page.evaluate(()=>window.cleanup()),'material maps released')
  }finally{
    await browser?.close()
    for(const file of [script,html])fs.rmSync(file,{force:true})
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})
