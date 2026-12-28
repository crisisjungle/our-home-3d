// Run from the temporary Prague directory after hill registration.
// Real WebGL geometry and survey logic with no network access or server.
const base=__dirname
const pkg=require('module').createRequire(base+'/_hill.js')
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {buildSync}=pkg('esbuild')
const {chromium}=pkg('playwright-core')
const folder=path.resolve(process.env.HLDIR||'hill/base')
const sourceRoot=path.resolve(base,'../../..')
if(folder===sourceRoot||folder.startsWith(sourceRoot+path.sep)){
  throw Error('Use the temporary Prague workspace for the castle hillside checks')
}
const photos=['parapet','survey0','survey1','survey2','survey3','detail','map0','map1','map3','map4','focus0','focus1','leaf','canopy0','canopy1','outlook0','horizon',...Array.from({length:8},(_,i)=>'wall'+i)]
const app=`
  import * as T from 'three'
  import {verifyHill} from './hill_verify.js'
  import {decode,survey} from '../../../web/europe/prague/survey.js'
  import {material,loadPhotos} from '../../../web/europe/prague/materials.js'

  import {vitusExterior,vitusObstacle,vitusStep,maskProvost,basilicaClearance} from '../../../web/europe/prague/vitus/exterior.js'
  import {hill,maskHill,hillObstacle} from '../../../web/europe/prague/hill/index.js'
  import {foliage} from '../../../web/europe/prague/trees.js'
  import {atmosphere} from '../../../web/europe/sky.js'
  import {details} from '../../../web/europe/prague/details.js'
  import {prepareSlopes,roofing} from '../../../web/europe/fabric/index.js'
  import {data as fronts,images as frontImages} from '../../../web/europe/prague/streets/index.js'
  import {named,itinerary} from '../../../web/europe/journeys.js'

  import surveyRelief from '../../../web/europe/fabric/attics.webp'
  import data from '../../../web/europe/prague/data/city.bin'
  ${photos.map(key=>"import "+key+" from '../../../web/europe/prague/data/"+key+".webp'").join('\n')}
  async function run(){
    const {meshes,header,cloud}=decode(data)

    const parts=decode(fronts)
    prepareSlopes(meshes,header)
    maskProvost(meshes,header)
    maskHill(meshes,header)
    const query=survey(meshes,header,[])
    const state={treeRange:{value:86},night:{value:0},outlook:{value:false},original:{value:false},mask:query.mask,station:header.outlook}
    const scene=new T.Scene(),group=new T.Group()
    scene.add(group)
    const pics=await loadPhotos({surveyRelief,...frontImages,${photos.join(',')}})
    for(const [key,r]of Object.entries({...meshes,...parts.meshes})){
      if(!key.match(/^(frontage|awning|wall|roofs|terrain|survey|finials|clayRidge|canopy|outlook|distant|obeliskCrown)/))continue
      r.geometry.computeVertexNormals()
      const mesh=new T.Mesh(r.geometry,material(key,header.atlas,pics,state))
      mesh.name='Praha · '+key
      mesh.castShadow=key!=='terrain'&&key!=='distant'
      mesh.receiveShadow=key!=='distant'
      group.add(mesh)
    }

    const extra=await details(group,query.ground,meshes,header,pics,query.walk)
    group.add(foliage(cloud,pics.leaf,state))
    const vitus=await vitusExterior(group,meshes,header,state,query)
    const caps=await hill(group,meshes,header,state,query)
    const updater=await roofing({group})
    const circuit=itinerary({surface:(x,z)=>Math.max(query.height(x,z),basilicaClearance(x,z)??-Infinity)})
    const t0=circuit.startAt('castle')
    const built={}
    for(const t of [-35,-29,-23,-17,-12,-6,-4,-2,0,2,4,6,7,10,13,17,20]){
      const pose=circuit.sample(t0+t)
      built['flight'+(t<0?'m'+(-t):t)]={...pose,w:1120,h:680}
    }
    for(const [i,q]of named.castle.views.entries())built['castle'+i]={...q,w:1120,h:680}
    window.built=built
    const retired=[]
    const {position,indices,owners}=meshes.roofs
    for(const [id,time]of [['71806','201109'],['335293','202003']]){
      const idx=header.features.findIndex(t=>t[0]===id&&t[1]===time)
      const selected=Array.from(owners.keys()).filter(i=>owners[i]===idx)
      if(selected.length!==4||selected.some(i=>!meshes.roofs.retired[i]))throw Error('Check temporary roof '+id)
      for(const original of [false,true]){
        query.setOriginal(original)
        let hits=0,land=0,accessible=0
        for(const qi of selected.slice(0,2)){
          const iv=Array.from(indices.slice(qi*3,qi*3+3),k=>3*k)
          for(let i=0;i<=18;i++)for(let j=0;j<=18-i;j++){
            const p=k=>position[iv[0]+k]*i/18+position[iv[1]+k]*j/18+position[iv[2]+k]*(18-i-j)/18
            const x=p(0),z=p(2),q=query.lookup(x,z)
            if(q.id===id)throw Error('Retired collision '+[x,z,id])
            hits++
            if(q.layer==='land')land++
            if(q.y-query.walk(x,z)<1.088)accessible++
          }
        }
        retired.push({id,original,hits,land,accessible})
      }
    }
    query.setOriginal(false)
    const ray=new T.Raycaster()
    scene.updateMatrixWorld(true)
    window.summary={verification:verifyHill(circuit,t0,query,caps),retired,data:caps.userData,roof:caps.children.map(a=>a.userData),verts:caps.children.flatMap(a=>a.children.map(m=>m.geometry.attributes.position.count)),t0,skyline:named.castle.views.length,route:circuit.total}
    const camera=new T.PerspectiveCamera(55,1,.092,4192)
    const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true})
    const air=await atmosphere(scene,renderer,false)
    window.draw=q=>{
      query.setOriginal(Boolean(q.original))
      state.original.value=Boolean(q.original)
      const [x,,z]=q.eye
      if(q.foot)q.eye[1]=query.walk(x,z)+1.63
      state.outlook.value=q.eye[2]>1600
      const outlook=group.getObjectByName('Praha · outlook0')
      if(outlook)outlook.visible=outlook.castShadow=outlook.receiveShadow=state.outlook.value
      camera.position.set(...q.eye)
      camera.up.set(...(q.up||[0,1,0]))
      camera.lookAt(...q.target)
      camera.aspect=q.w/q.h
      camera.fov=q.fov
      camera.setViewOffset(q.w,q.h,(q.hShift||0)*q.w*.5,(q.shift||0)*q.h*.5,q.w,q.h)
      camera.updateProjectionMatrix()
      state.night.value=air.update(0,0,camera,q.night?2:q.dusk?1:0,true)
      state.treeRange.value=86*Math.max(1,camera.projectionMatrix.elements[5]/1.9)
      vitus?.(0)
      updater(camera)
      extra.update(state.night.value)
      renderer.setSize(q.w,q.h)
      renderer.render(scene,camera)
      if(renderer.getContext().isContextLost())throw Error('WebGL context lost')
      const access=[]
      const blocked=(x,z)=>hillObstacle(x,z)||vitusObstacle(x,z)||query.lookup(x,z).y-query.walk(x,z)>1.09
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
        ray.setFromCamera(new T.Vector2(x/q.w*2-1,1-y/q.h*2),camera)
        const p=ray.intersectObjects(scene.children,true).find(r=>r.object.visible&&r.face&&!r.object.name.includes("canopy"))
        return [x,y,p?.object.name,p?.faceIndex,p&&[p.face.a,p.face.b,p.face.c].map(i=>[0,1,2].map(j=>+p.object.geometry.attributes.position.array[i*3+j].toFixed(3))),p?.point.toArray().map(n=>+n.toFixed(3))]
      })
      if(q.foot&&Math.max(...access)<10)throw Error('Not accessible '+access)
      const clear=q.eye[1]-query.height(x,z)
      return {clear,jpg:renderer.domElement.toDataURL('image/jpeg',.969),access,pixels}
    }
    window.cleanup=()=>{
      const materials=new Set(),maps=new Set()
      caps.traverse(m=>{ if(m.material)materials.add(m.material) })
      for(const m of materials)if(m.map)maps.add(m.map)
      let released=0
      for(const map of maps)map.addEventListener('dispose',()=>released++)
      for(const m of materials)m.dispose()
      if(released!==3)throw Error('Own texture disposal count '+released)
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
  capture('garden',[-714.21,60.09,-393.779],[-734.06,60.91,-384.54],62,true)
  capture('path',[-723.2672,60.33,-389.3933],[-707.12,61.12,-408.69],59,true)
  capture('tubs',[-724.8,91.12,-376.92],[-715.22,58.01,-398.79],52)
  capture('bench',[-709.377,60.041,-400.74851],[-727.87,61.55,-390.48],68,true)
  capture('terrace',[-715.089,61.28,-386.145],[-703,61.224,-412.536],62,true)
  capture('front',[-727.3185,60.5,-397.4918],[-711.75,67.53,-416.3],61,true)
  capture('court',[-707.8136,59.36,-411.077],[-730.16,59.96,-393.5],51,true)
  capture('closer',[-717.8363,59.889,-397.79],[-708.58,59.62,-399.],49,true)
  capture('loggia',[-721.713,60.03,-411.643],[-732.36,66.268,-418.34],64,true)
  capture('return',[-714.979,60.04,-409.153],[-743.417,66.87,-411.758],62,true)
  capture('south',[-728,138,-258],[-757,90,-420],40)
  capture('west',[-867,135,-308],[-870,98,-413],43)
  capture('east',[-567,136,-333],[-682,93,-463],44)
  capture('long',[-241,28,55],[-761,100,-455],10)
  capture('vladislav',[-642,108,-421],[-677,96,-459],47)
  capture('wing',[-685,116,-395],[-778,93,-381],33)
  capture('royal',[-855,108,-351],[-777,98,-370],32)
  capture('below',[-722,82,-284],[-685,80,-431],28)
  capture('slate',[-675,115,-333],[-695,101,-427],32)
  capture('west2',[-952,131,-403],[-856,94,-406],39)
  capture('palace',[-855,184,-378],[-854,90,-382],44)
  for(const v of [...require('./hillViews.json'),...require('./hill_checks.json')]){
    out[v.key]=v
    out[v.key+'N']={...v,original:true}
    out[v.key+'Free']={...v.fly,w:1120,h:680}
  }
  for(const [name,record]of Object.entries(require('./registered.json'))){
    if(!['ref27452','ref44880','ref11167'].includes(name))continue
    out[name]={eye:record.p,target:record.look,up:record.up,fov:record.fov,w:1024,h:576,night:name==='ref27452'}
  }
  return out
}
async function run(){
  const views=makeViews()
  const ids=process.argv.length>2?process.argv.slice(2):[]
  const picks=JSON.parse(process.env.HLSAMPLE||'{}')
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
    console.log(await page.evaluate(()=>window.cleanup()),'material maps released')
  }finally{
    await browser?.close()
    for(const file of [script,html])fs.rmSync(file,{force:true})
    fs.rmdirSync(scratch)
  }
}
run().catch(e=>{console.error(e);process.exitCode=1})
