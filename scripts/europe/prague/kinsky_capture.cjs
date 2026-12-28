// Offline isolated IPR, Kinský Palace and 605/13 overlap inspection.
// Run kinsky_roof.py from the temporary Prague workspace first.
const base=__dirname
const fs=require('node:fs')
const path=require('node:path')
const {pathToFileURL}=require('node:url')
const {buildSync}=require('esbuild')
const {chromium}=require('playwright-core')
const folder=path.resolve(process.env.KDIR||'kin/qa')
const sourceRoot=path.resolve(base,'../../..')
if(folder===sourceRoot||folder.startsWith(sourceRoot+path.sep)){
  throw Error('Use the temporary Prague workspace for Kinský captures')
}
const photos=['survey0','survey1','survey2','survey3','detail','map2','focus3',...Array.from({length:8},(_,i)=>'wall'+i)]
const app=`
  import * as T from 'three'
  import {decode,survey} from '../../../web/europe/prague/survey.js'
  import {material,loadPhotos} from '../../../web/europe/prague/materials.js'

  import {maskStoneBell,stoneBell} from '../../../web/europe/prague/stoneBell/index.js'
  import {kinsky} from '../../../web/europe/prague/kinsky/model.js'
  import {roads} from '../../../web/europe/fabric/streets.js'
  import {relief} from '../../../web/europe/fabric/relief.js'
  import {ridgeCaps,ridgeFinish} from '../../../web/europe/fabric/ridges.js'
  import {inspectPalace} from './kinsky_inspection.js'
  import surveyRelief from '../../../web/europe/fabric/attics.webp'
  import data from '../../../web/europe/prague/data/city.bin'
  ${photos.map(key=>"import "+key+" from '../../../web/europe/prague/data/"+key+".webp'").join('\n')}
  async function run(){
    const {meshes,header}=decode(data)

    meshes.surveyRelief=relief(header)
    meshes.clayRidge=ridgeCaps(meshes.roofs,header)
    const owner=header.features.findIndex(x=>x[0]==='78900')
    const preserved=k=>meshes[k].indices.filter((v,j)=>meshes[k].owners[Math.floor(j/3)]!==owner)
    const prev=Object.fromEntries(['surveyRelief','clayRidge','roofs','wall1','wall2','wall3'].map(k=>[k,preserved(k)]))
    const site=kinsky(meshes,header)
    for(const [k,original]of Object.entries(prev)){
      const mesh=meshes[k],current=preserved(k)
      if(mesh.superseded?.some((hidden,i)=>hidden&&mesh.owners[i]!==owner))throw Error('Other building masked: '+k)
      if(current.length!==original.length||current.some((v,i)=>v!==original[i]))throw Error('Another owner changed: '+k)
    }
    maskStoneBell(meshes,header)
    const query=survey({...meshes,kinskyRoof:site.survey},header,[])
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
    const bell=await stoneBell(group)
    const update=await site.add(group,query,state)
    ridgeFinish(group)
    const local=group.children.at(-1)
    const ray=new T.Raycaster()
    scene.updateMatrixWorld(true)
    const assets=new Set(),maps=new Map()
    local.traverse(item=>{
      const g=item.geometry
      if(!g)return
      if(Object.values(g.attributes).some(a=>a.array.some(v=>!Number.isFinite(v))))throw Error(item.name+' invalid')
      assets.add(item.material)
      assets.add(g)
      const t=item.material.map
      if(t&&!maps.has(t)){
        maps.set(t,0)
        t.addEventListener('dispose',()=>maps.set(t,maps.get(t)+1))
      }
    })

    const summary=inspectPalace({...query,group})
    window.summary={...summary,materials:maps.size}
    // The roof and three surveyed elevations must also survive the
    // far-distance culling of the sculpture and balustrade meshes.
    const distant=new T.PerspectiveCamera(64,1,.1,1200)
    distant.position.set(21,43,-147)
    update(0,distant)
    for(const key of ['west','south','north','tiles','court']){
      const mesh=local.getObjectByName('Kinský · '+key)
      if(!mesh?.visible)throw Error('Long-range shell missing '+key)
    }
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
      bell.update(state.night.value,camera)
      update(state.night.value,camera)
      renderer.setSize(q.w,q.h)
      renderer.render(scene,camera)
      if(renderer.getContext().isContextLost())throw Error('WebGL context lost')
      if(q.paving){
        const gl=renderer.getContext(),color=new Uint8Array(4)
        for(const [u,v]of q.paving){
          gl.readPixels(u,q.h-v-1,1,1,gl.RGBA,gl.UNSIGNED_BYTE,color)
          if(color[0]>1.33*color[1]||color[0]<7)throw Error('Recheck pavement south of Kinský at '+[u,v,...color])
        }
      }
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
        ray.setFromCamera(new T.Vector2(x/q.w*2-1,1-y/q.h*2),camera)
        const p=ray.intersectObjects(scene.children,true).find(r=>r.object.visible)
        if(q.paving?.some(([a,b])=>a===x&&b===y)&&p?.object.name!=='Praha · terrain')throw Error('Covered paving '+[x,y])
        return [x,y,p?.object.name,p?.point.toArray().map(n=>+n.toFixed(3))]
      })
      if(q.foot&&access.some(n=>n<40))throw Error('K86 access changed: '+access)
      return {jpg:renderer.domElement.toDataURL('image/jpeg',.969),access,pixels}
    }
    window.cleanup=()=>{
      for(const asset of assets)asset.dispose()
      bell.dispose()
      site.dispose()
      for(const [image,n]of maps)if(n!==1)throw Error(image.name+' disposed '+n+' times')
      renderer.dispose()
      return maps.size
    }
  }
  run().catch(e=>window.failure=e.message+' '+e.stack)
`
async function run(){

  const views=JSON.parse(fs.readFileSync('kin/cals.json'))
  const shot=(eye,target,fov=57,w=1118,h=798)=>({eye,target,fov,w,h})
  const crop=(camera,x,y,w,h)=>{
    const t=Math.tan(camera.fov*Math.PI/360)
    return {...camera,w,h,fov:360/Math.PI*Math.atan(t*h/2560),shift:(2*y+h-2560)/h,hShift:(2*x+w-3840)/w}
  }
  Object.assign(views,{
    rear:crop(views.K36,1282,293,1572,553),
    court:shot([760.85,37,-185.20],[776.49,24.86,-188.03],49,1260,752),
    yard:shot([754.64,51.94,-179.4],[774.4,26.32,-190.3],48,1342,993),
    street:shot([801.0,47.253,-202.37],[775.17,27.664,-191.493],48,1412,936),
    roofLight:shot([762.2,26.4,-191.24],[768.02,25.02,-188.79],41,942,591),
    dormer:shot([765.81,28.5,-188.2],[768.02,25.02,-188.79],59,945,781),
    attic:crop(views.K36,663,963,1179,561),
    svent:crop(views.K36,1588,539,1017,914),
    mvent:crop(views.K36,1321,551,340,497),
    nvent:crop(views.K36,429,438,896,795),
    slit:crop(views.K28,599,512,994,495),
    southNear:shot([732.52,22.74,-131.996],[732.31,24.06,-142.784],45,1024,768),
    bell:shot([731.132,8.8,-134.49],[736.61,14.17,-144.468],57,1024,768),
    reach:shot([721.463,8.68,-133.93],[727.33,13.36,-140.86],62,1094,846),
    north:shot([713.11,24.56,-191.14],[720,24.7,-179.32],58),
    south:shot([725.9,24.788,-129.74],[731.24,24.41,-142.163],54),
    lintel:shot([735.92,21.5,-137.68],[730.463,23.156,-140.92],58),
    return:shot([716.934,17.32,-128.45],[730.612,22.75,-140.684],39),
    corner:shot([720.41,9.07,-131.41],[729.19,20.05,-140.52],64),
    kiosk:shot([715.72,8.648,-183.604],[725.36,14.84,-181.16],65),
    overview:shot([712.21,47.43,-143.974],[725.66,25.23,-158.24],56,1346,872),
    front:shot([690.63,31.836,-151.694],[723.35,26.815,-160.54],35,1352,831),
    back:shot([755.16,54.051,-166.519],[730.62,26.08,-161.503],62,1327,883),
    axis:shot([710.767,51.786,-179.21],[724.41,25.081,-163.77],62),
    hip:shot([733.508,36.62,-131.411],[732.85,25.779,-144.58],56),
    top:shot([727.147,65.902,-160.746],[727.147,23.88,-160.804],66,973,1318),
    east:shot([745.638,46.18,-150.42],[730.223,29.611,-158.642],56,1142,888),
    el:shot([703.043,18.694,-187.01],[716.783,23.88,-180.07],39),
    ridge:shot([746.815,42.27,-128.261],[733.75,31.734,-151.371],34),
    vent:shot([724.1,30.36,-160.675],[725.295,30.32,-159.517],53),
    high:shot([729.03,37.46,-140.263],[729.43,32.25,-157.745],41),
  })
  // These eight pixels lie on the old eave projection between 78900
  // and 79642. Check both the geometry and square paving material.
  if(views.K36.w===1280&&views.K36.h===853){
    views.K36.paving=[[741,800],[749,796],[757,792],[765,781],[773,774],[781,767],[789,759],[797,754]]
  }
  const ids=process.argv.length>2?process.argv.slice(2):Object.keys(views)
  const picks=JSON.parse(process.env.KSAMPLE||'{}')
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
      const {jpg,access,pixels}=await page.evaluate(q=>window.draw(q),{...pose,sample:[...(pose.paving||[]),...(picks[id]||[])]})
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
