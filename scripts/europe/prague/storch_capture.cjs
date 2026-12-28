// Run from the temporary Prague directory after storch_register.py.
// Real WebGL geometry and survey logic with no network access or server.
const base=__dirname
const pkg=require('module').createRequire(base+'/_storch.js')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {buildSync}=pkg('esbuild')
const {chromium}=pkg('playwright-core')
const folder=path.resolve(process.env.STDIR||'storch/qa')
const sourceRoot=path.resolve(base,'../../..')
if(folder===sourceRoot||folder.startsWith(sourceRoot+path.sep)){
  throw Error('Use the temporary Prague workspace for the southern frontage checks')
}
const photos=['parapet','survey0','survey1','survey2','survey3','detail','map2','focus3',...Array.from({length:8},(_,i)=>'wall'+i)]
const app=`
  import * as T from 'three'
  import {decode,survey} from '../../../web/europe/prague/survey.js'
  import {material,loadPhotos} from '../../../web/europe/prague/materials.js'

  import {maskSouthRow,southRow} from '../../../web/europe/prague/southRow/index.js'
  import {maskStorch,storch,storchObstacle} from '../../../web/europe/prague/storch/index.js'
  import {oldHall,maskOldHall} from '../../../web/europe/prague/oldHall/index.js'
  import {details} from '../../../web/europe/prague/details.js'
  import {prepareSlopes,roofing} from '../../../web/europe/fabric/index.js'
  import {data as fronts,images as frontImages} from '../../../web/europe/prague/streets/index.js'
  import {axes} from '../../../web/europe/prague/storch/frame.js'
  import {terrace} from '../../../web/europe/prague/storch/terrace.js'
  import {masonry} from '../../../web/europe/prague/vitus/mesh.js'
  import {paths} from '../../../web/europe/people/routes.js'
  import {named,itinerary} from '../../../web/europe/journeys.js'

  import surveyRelief from '../../../web/europe/fabric/attics.webp'
  import data from '../../../web/europe/prague/data/city.bin'
  ${photos.map(key=>"import "+key+" from '../../../web/europe/prague/data/"+key+".webp'").join('\n')}
  async function run(){
    const {meshes,header}=decode(data)

    const parts=decode(fronts)
    prepareSlopes(meshes,header)
    maskOldHall(meshes,header)
    maskSouthRow(meshes,header,parts.meshes)
    maskStorch(meshes,header,parts.meshes)
    const query=survey(meshes,header,[])
    const state={treeRange:{value:86},night:{value:0},outlook:{value:false},original:{value:false},mask:query.mask}
    const scene=new T.Scene(),group=new T.Group()
    const sky=new T.HemisphereLight(0xe6f4ff,0xffefdb,1.87)
    const sun=new T.DirectionalLight(0xfff5d7,2.04)
    sun.position.set(-.4,.76,.68)
    scene.add(group,sky,sun)
    const pics=await loadPhotos({surveyRelief,...frontImages,${photos.join(',')}})
    for(const [key,r]of Object.entries({...meshes,...parts.meshes})){
      if(!key.match(/^(frontage|awning|wall|roofs|terrain|survey|finials|clayRidge)/))continue
      r.geometry.computeVertexNormals()
      const mesh=new T.Mesh(r.geometry,material(key,header.atlas,pics,state))
      mesh.name='Praha · '+key
      group.add(mesh)
    }

    const extra=await details(group,query.ground,meshes,header,pics,query.walk)
    const hall=await oldHall(group,meshes,header,state)
    const row=await storch(group,meshes,header,state,query)
    await southRow(group,meshes,header,state,query)
    const updater=await roofing({group})
    // Check the actual furniture triangles, not just their centres.
    const fixture=new T.Group()
    const b=masonry(fixture,{work:new T.MeshBasicMaterial(),front:new T.MeshBasicMaterial()})
    terrace(b,query.walk)
    b.finish()
    let samples=0,miss=0
    for(const mesh of fixture.children){
      const v=mesh.geometry.attributes.position
      for(let i=0;i<v.count;i++){
        const x=v.getX(i),y=v.getY(i),z=v.getZ(i)
        if(y-query.walk(x,z)>1.9)continue
        samples++
        if(!storchObstacle(x,z))miss++
      }
      mesh.geometry.dispose()
      mesh.material.dispose()
    }
    if(miss||samples<5000)throw Error('Furniture collision '+miss+' of '+samples)
    for(const i of [2,3,4]){
      const f=axes[i]
      for(const d of [.734,8.921]){
        for(let u=0;u<f.w;u+=.08){
          const [x,z]=f.plan(u,d)
          if(storchObstacle(x,z))throw Error('Door or outer lane blocked '+[i,x,z,d])
        }
      }
    }
    let route=0
    for(const {line,width,id,room}of paths([])){
      if(id||room)continue
      for(let q=0;q<line.total;q+=.1)for(const drift of [-width,0,width]){
        const {x,z}=line.sample(q,drift)
        if(x<693||x>784||z< -130||z> -49)continue
        if(storchObstacle(x,z))throw Error('Existing walking lane obstructed '+[x,z])
        route++
      }
    }
    const menu=named.tyn.views
    const expected=['row10','row19','row33','row90']
    for(let i=0;i<expected.length;i++){
      const key=expected[i]
      if(!menu.some(v=>v.reference===key))throw Error('Missing '+key)
    }
    for(const v of menu){
      const [x,y,z]=v.eye
      if(y<13&&storchObstacle(x,z))throw Error('Existing menu view obstructed '+v.label)
    }
    const circuit=itinerary({surface:query.height})
    let tracked=0
    for(let t=0;t<circuit.total;t+=.05){
      const {eye:[x,y,z],id}=circuit.sample(t)
      if(id!=='tyn')continue
      if(y<40&&storchObstacle(x,z))throw Error('Circuit intersects '+[x,z])
      tracked++
    }
    if(!route||!tracked)throw Error('Check route and itinerary inputs')
    const check=maskStorch(meshes,header)
    if(check!==maskStorch(meshes,header)||check.flues.length!==38)throw Error('Survey changes')
    for(const mesh of row.group.children){
      const {position,normal,pitchUV}=mesh.geometry.attributes
      if(!position.array.every(Number.isFinite)||!normal.array.every(Number.isFinite))throw Error('Nonfinite '+mesh.name)
      if(pitchUV&&(pitchUV.count!==position.count||!pitchUV.array.every(Number.isFinite)))throw Error('Invalid roll UV')
    }
    console.log('samples',samples,route,tracked)
    const ray=new T.Raycaster()
    scene.updateMatrixWorld(true)
    window.summary={samples,route,tracked,record:row.group.userData,count:row.group.children.map(m=>[m.name,m.geometry.index.count/3])}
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
      row.update(state.night.value,camera)
      updater(camera)
      extra.update(state.night.value)
      renderer.setSize(q.w,q.h)
      renderer.render(scene,camera)
      if(renderer.getContext().isContextLost())throw Error('WebGL context lost')
      const access=[]
      const blocked=(x,z)=>storchObstacle(x,z)||query.lookup(x,z).y-query.walk(x,z)>1.09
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
          if(ray.intersectObject(hall.group,true).length)throw Error('Parapet covers tower comparison')
        }
      }
      const pixels=(q.sample||[]).map(([x,y])=>{
        ray.setFromCamera(new T.Vector2(x/q.w*2-1,1-y/q.h*2),camera)
        const p=ray.intersectObjects(scene.children,true).find(r=>r.object.visible)
        return [x,y,p?.object.name,p?.faceIndex,p&&[p.face.a,p.face.b,p.face.c].map(i=>[0,1,2].map(j=>+p.object.geometry.attributes.position.array[i*3+j].toFixed(3))),p?.point.toArray().map(n=>+n.toFixed(3))]
      })
      if(q.foot&&Math.max(...access)<10)throw Error('Not accessible '+access)
      return {jpg:renderer.domElement.toDataURL('image/jpeg',.969),access,pixels}
    }
    window.cleanup=()=>{
      const textures=new Set(row.group.children.map(m=>m.material.map).filter(Boolean))
      let released=0
      for(const t of textures)t.addEventListener('dispose',()=>released++)
      hall.dispose()
      row.dispose()
      if(row.group.parent||released!==textures.size)throw Error('Incomplete dispose')
      extra.dispose()
      renderer.dispose()
      return released
    }
  }
  run().catch(e=>window.failure=e.message+' '+e.stack)
`
function makeViews(){
  const out={}
  const capture=(id,eye,target,fov,foot=false)=>out[id]={eye,target,fov,w:1088,h:748,foot}
  const inputs=[...require('./storchViews.json'),require('./storchLookout.json')]
  for(const v of inputs){
    const {key,eye,target,fov,up,hShift,shift,frame:[w,h]}=v
    out[key]={eye,target,fov,up,hShift,shift,w,h,keepClear:!!v.fly}
    if(v.walk)out[key+'walk']={...v.walk,w:1184,h:784,foot:true}
    if(v.fly)out.fly90={...v.fly,w:1184,h:762,keepClear:true}
  }
  capture('shop0',[752,9.6,-85.4],[754,10.01,-79.6],61,true)
  capture('shop1',[740,9.58,-83.22],[743,10.32,-76.3],54,true)
  capture('shop2',[728,9.58,-79.22],[731,10.32,-72.3],53,true)
  capture('shop3',[716,9.58,-74.32],[719,10.32,-67.3],61,true)
  capture('shop4',[705,9.4,-67.22],[710,10.31,-60.3],61,true)
  capture('shop5',[778.01,9.88,-87.78],[764,13,-81.56],68,true)
  capture('canopy',[725,9.58,-75.74],[723,9,-71.3],61,true)
  capture('tables',[723,9.58,-78.94],[718,9,-70.3],54,true)
  capture('rowGround',[728,58.2,-76.1],[732,8,-76.09],52)
  capture('east',[743,12,-93],[743,6,-75],56)
  capture('west',[738,9,-89],[720,9,-73],57)
  capture('south',[717,9,-79],[742,10,-81],57)
  capture('chimney',[719.57,39.52,-54.26],[748.44,30.93,-70.13],44)
  capture('rear',[747.28,41.56,-41.8],[756.92,33.45,-71.65],39)
  capture('light',[776,47,-40.44],[773.48,31.59,-74.95],41)
  capture('skylights',[779,41,-53.94],[766,30.92,-73.95],44)
  capture('eave',[734,36,-84.33],[745.63,30.41,-65.52],47)
  capture('late',[696.5,9,-84],[746,15,-78],62)
  out.late.night=1
  return out
}
async function run(){
  const views=makeViews()
  const ids=process.argv.length>2?process.argv.slice(2):Object.keys(views)
  const picks=JSON.parse(process.env.STSAMPLE||'{}')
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
    fs.rmdirSync(scratch)
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})
