import {buildInStages,finishBuild} from './assembly.js'
import {headlands} from './headland.js'
import {cloudBank} from './stratus.js'
import {southernBeds,tintBeds} from './bench.js'
import {skyFraction} from './twilight.js'
import * as T from 'three'
import {inflateMap} from './decode.js'
import {random} from '../outside-art.js'
import {createGround} from './ground.js'
import {footing} from './footing.js'
import {hikerMeadow} from './hiker-meadow.js'
import {slowShutter} from './shutter.js'
import {ledges} from './ledges.js'
import {fragments} from './talus.js'
import {poolGaussians,rockGaussians,surveyGaussians} from './gaussian.js'
import {fjord} from './fjord.js'
import {buildFalls,riverHeight} from './falls.js'
import {riverShadow} from './cascade-shadow.js'
import {basaltShelf} from './shelf.js'
import sill from './sill.webp'
import brink from './brink.webp'
import elbowPhoto from './elbow.webp'
import nosePhoto from './nose.webp'
import fissures from './fissures.webp'
import covePhoto from './cove.webp'
import landingPhoto from './landing.webp'
import {bridgeSlopes} from './landing.js'
import peatPhoto from './peat.webp'
import scarpPhoto from './scarp.webp'
import {peatBank} from './peat.js'
import gravelPhoto from './shingle.webp'
import spillPhoto from './spill-face.webp'
import sodPhoto from './sod.webp'
import sodGroundPhoto from './sod-ground.webp'
import bankMeadowPhoto from './terrace35.webp'
import pierPhoto from './piers.webp'
import {rockReturn} from './alcove.js'
import alcovePhoto from './alcove.webp'
import rimMap from './rim.webp'
import {buildSettlement} from './settlement.js'
import streetMap from './street.webp'
import {skyVertex,skyFragment,surfaceVertex,landFragment} from './light.js'
import cover from './land.webp'
import crags from './crags.webp'
import valleySignal from './south-albedo.json'
import {meadow,valleySurvey} from './fen.js'
import {sedgeCoverage} from './sedge.js'
import lichen from './lichen.webp'
import basalt from './basalt.webp'
import reliefShade from './shade.webp'
import nightSky from './night.webp'
import daySky from './day.webp'
import duskSky from './dusk.webp'
import harvestSky from './harvest.webp'
import marineSky from './marine.webp'
import clouds from './skylight.json'
import sun from './sun.json'
import {maySun} from './spring.js'
import {hnausar} from './hnausar.js'
import farm from './farm.webp'
import northPhoto from './northern.webp'
import flankPhoto from './flank.webp'
import westPhoto from './west.webp'
import slopePhoto from './slope.webp'
import crownPhoto from './crown-grain.webp'
import eastPhoto from './eastern-bench.webp'
import bankPhoto from './bank.webp'
import turf from './turf.webp'
import cliffAtlas from './faces.webp'
import joints from './joints.webp'
import summer from './summer.json' with {type:'json'}
import volume from './cumulus.json' with {type:'json'}
import exposure from './exposure.webp'

export const base=25
export const origin=new T.Vector3(-18,base,-44)
export const skies=['极光','落日','白昼','秋暮','秋晴','晴昼','春雾']
const homeCenter=new T.Vector3(2.7,0,-.5),Y=new T.Vector3(0,1,0)
const suns=[new T.Vector3(-.94,.33,-.12),new T.Vector3(...sun.dusk),new T.Vector3(...sun.day),new T.Vector3(...summer.sun),new T.Vector3(...maySun)]
const mixes=[new T.Vector3(0,0,1),new T.Vector3(0,1,0),new T.Vector3(1,0,0),new T.Vector3(.08,.92,0),new T.Vector3(1,0,0),new T.Vector3(1,0,0),new T.Vector3(1,0,0)]
function textures(manager){
  const loader=new T.TextureLoader(manager),rnd=random(27422)
  const tex={}
  const maps={cover,crags,lichen,basalt,reliefShade,nightSky,daySky,duskSky,harvestSky,marineSky,fissures,streetMap,
    farm,slopePhoto,westPhoto,flankPhoto,northPhoto,crownPhoto,eastPhoto,bankPhoto,turf,cliffAtlas,joints,exposure,sill,brink,elbowPhoto,nosePhoto,covePhoto,peatPhoto,scarpPhoto,landingPhoto,gravelPhoto,spillPhoto,sodPhoto,sodGroundPhoto,bankMeadowPhoto,pierPhoto,alcovePhoto,rimMap}
  for(const [key,url] of Object.entries(maps)){
    const t=loader.load(url)
    const repeat=['lichen','basalt','farm','turf','joints','rimMap','fissures','streetMap'].includes(key)
    if(repeat||key.endsWith('Sky'))t.wrapS=T.RepeatWrapping
    if(repeat)t.wrapT=T.RepeatWrapping
    t.anisotropy=key.endsWith('Photo')||key==='cliffAtlas'||key==='sill'||key==='brink'?6:repeat||key==='crags'?4:1
    tex[key]={value:t}
  }
  // Keep noise and the sky's low-frequency opacity in separate channels.
  // Ground, farm and airship sample it without using an extra texture unit.
  const opacity=inflateMap(clouds.depth)
  if(clouds.size!==256||opacity.length!==256*256)throw Error('Invalid sky opacity field')
  // Each pair of spare bytes holds 3 x 4 local sun visibility bits and a
  // filtered 4-bit average for distant flights. No extra sampler is bound.
  const july=inflateMap(summer.mask)
  if(july.length!==256*256*2)throw Error('Invalid summer sunlight mask')
  const channels=new Uint8Array(256*256*4)
  for(let i=0;i<opacity.length;i++){
    channels[i*4]=Math.floor(rnd()*256)
    channels[i*4+1]=opacity[i]
    channels[i*4+2]=july[i*2]
    channels[i*4+3]=july[i*2+1]
  }
  // The mountain mask is sampled only inside its one-percent border.
  // Reuse those four BA rows for a 64 x 32 filtered solar projection.
  const shade=inflateMap(volume.shadow)
  if(shade.length!==64*32)throw Error('Invalid cloud shadow')
  for(let j=0;j<32;j++){
    const row=(j>>3)+(j<16?0:252)
    const offset=(row*256+((j>>1)&3)*64)*4+2+(j&1)
    for(let i=0;i<64;i++)channels[offset+4*i]=shade[j*64+i]
  }
  const grain=new T.DataTexture(channels,256,256,T.RGBAFormat)
  grain.minFilter=grain.magFilter=T.LinearFilter
  grain.wrapS=grain.wrapT=T.RepeatWrapping;grain.needsUpdate=true
  tex.grain={value:grain}
  // Only the sky shader reads this volume. Keep the ground's sampler budget.
  const [nx,ny,nz]=volume.size
  const packed=inflateMap(volume.data)
  if(packed.length!==nx*ny*nz)throw Error('Invalid cloud field')
  const data=new Uint8Array(packed.length*2)
  for(let i=0;i<packed.length;i++){
    const t=packed[i],d=17*(t&15)
    data[2*i]=d
    data[2*i+1]=Math.round((t>>4)*d/15)
  }
  const size=48,drop=random(1743)
  const fine=Uint8Array.from({length:size**3*4},()=>Math.floor(drop()*256))
  const micro=new T.Data3DTexture(fine,size,size,size)
  micro.format=T.RGBAFormat
  micro.minFilter=micro.magFilter=T.LinearFilter
  micro.wrapS=micro.wrapT=micro.wrapR=T.RepeatWrapping
  micro.needsUpdate=true
  tex.cloudNoise={value:micro}
  const clouds3d=new T.Data3DTexture(data,nx,ny,nz)
  clouds3d.format=T.RGFormat
  clouds3d.minFilter=clouds3d.magFilter=T.LinearFilter
  clouds3d.needsUpdate=true
  tex.cloudVolume={value:clouds3d}
  tex.duskBank={value:cloudBank()}
  tex.southBeds={value:southernBeds()}
  tex.grass={value:valleySurvey()}
  // Fine relative reflectance, 2 m centres, north row first. The indices
  // are signed. Expand them for filtering on mobile as well as desktop.
  const side=valleySignal.side,field=inflateMap(valleySignal.data)
  if(field.length!==side*side)throw Error('Invalid south valley measurements')
  for(let i=0;i<field.length;i++)field[i]=128+(field[i]<<24>>24)*8
  const valley=new T.DataTexture(field,side,side,T.RedFormat)
  valley.anisotropy=6
  valley.generateMipmaps=true;valley.minFilter=T.LinearMipmapLinearFilter
  valley.magFilter=T.LinearFilter;valley.needsUpdate=true
  tex.valleyDetail={value:valley}
  tex.sedge={value:sedgeCoverage()}
  return tex
}
// A data URI still takes time to decode. Keep the current scene in place
// until all maps are ready instead of drawing a black first frame.
export function loadIcelandTextures(){
  return new Promise((resolve,reject)=>{
    const batch=new T.LoadingManager(()=>resolve(loaded),undefined,()=>reject(Error('冰岛景物读取失败')))
    const loaded=textures(batch)
  })
}
export function createIceland(tex=textures(),studio){
  return finishBuild(assemble(tex,studio))
}
export function prepareIceland(tex,studio,onStep){
  return buildInStages(assemble(tex,studio,true),tex,studio,onStep)
}
function* assemble(tex,studio,staged=false){
  const scene=new T.Scene(),resources=[]
  // dispose() can run while the generator is suspended at its first yield.
  let paths=null
  // An early cancellation can happen while the driver is still linking
  // terrain shaders. Release those programs only after their jobs settle.
  const queued=[]
  async function cancel(){
    await Promise.allSettled(queued)
    dispose()
  }
  const status=(label,ready)=>({label,ready,dispose:cancel})
  const checkpoint=staged?status:null
  yield status('准备山体和岩层…')
  const terrain=createGround()
  const eye=new T.PerspectiveCamera(67,1,.48,32000)
  // Queue the terrain programs while constructing the river and houses.
  // Use the same linear render target as the first exterior draw. It is
  // restored by the studio before returning to the home camera.
  function prepare(){
    if(!staged||!studio?.prepareFlight||!studio.renderer?.compileAsync||!studio.renderer.extensions?.has('KHR_parallel_shader_compile'))return
    studio.prepareFlight(()=>{
      queued.push(studio.renderer.compileAsync(scene,eye))
      studio.renderer.getContext().flush()
    })
  }
  const lightMix=mixes[0].clone(),craft=origin.clone(),sunDir=suns[0].clone()
  const {peatPhoto:bankMap,scarpPhoto,...maps}=tex
  const uniforms={...maps,seconds:{value:0},lightMix:{value:lightMix},sunDir:{value:sunDir},duskEV:{value:0},riverStage:{value:1},
    autumn:{value:0},harvest:{value:0},july:{value:0},spring:{value:0},phase:{value:0},craft:{value:craft},flying:{value:0},
    settled:{value:new T.Vector4(1,0,0,0)},screenHeight:{value:900}}
  const rock=new T.ShaderMaterial({uniforms,vertexShader:surfaceVertex,fragmentShader:landFragment})
  const localBank=new T.ShaderMaterial({uniforms,vertexShader:surfaceVertex,fragmentShader:landFragment,defines:{BANK_GRID:1}})
  // A disjoint patch has its own material. Reuse the peninsula sampler
  // without binding another fragment texture unit in the terrain pass.
  const myrar=new T.ShaderMaterial({defines:{MYRARHYRNA:1},
    uniforms:Object.assign(Object.create(uniforms),{slopePhoto:uniforms.westPhoto,crags:uniforms.valleyDetail}),
    vertexShader:surfaceVertex,fragmentShader:landFragment})
  const sky=new T.Mesh(new T.SphereGeometry(1,48,24),new T.ShaderMaterial({
    uniforms,vertexShader:skyVertex,fragmentShader:skyFragment,side:T.BackSide,depthWrite:false
  }))
  sky.name='云层 · 极光';sky.frustumCulled=false;sky.renderOrder=8
  const field=rockGaussians(terrain,uniforms)
  const banks=['elbow','basin','nose','throat','sod'].map(zone=>poolGaussians(uniforms,zone))
  banks.push(...surveyGaussians(terrain,uniforms))
  for(const bank of banks)scene.add(bank.mesh)
  resources.push(field,...banks)
  yield status('铺设山坡和海岸…')
  const cape=hnausar(terrain,uniforms)
  const landTiles=yield* terrain.buildTiles(rock,myrar,localBank,checkpoint)
  const steps=ledges(terrain,rock)
  tintBeds(tex.southBeds.value,landTiles,steps)
  const west=headlands(uniforms)
  scene.add(sky,west,landTiles,steps,fragments(terrain,uniforms),field.mesh,cape.mesh)
  prepare()
  yield status('生成两级瀑布…')
  const falls=yield* buildFalls(scene,uniforms,terrain,checkpoint)
  // The water material owns this texture. Bind the same normal/colour
  // map on the six riparian tiles so a receding wave reveals its own bed.
  // Keep the shared table live. The yard adds gateCover after the banks.
  uniforms.riverStones=falls.riverStones
  yield status('连接桥面和河岸…')
  bridgeSlopes(scene,uniforms)
  peatBank(scene,{...uniforms,peatPhoto:bankMap,scarpPhoto},terrain)
  const shelf=basaltShelf(scene,uniforms,terrain)
  const alcove=rockReturn(scene,uniforms,terrain)
  prepare()
  yield status('铺设步道和公路…')
  const town=yield* buildSettlement(scene,uniforms,terrain,checkpoint)
  yield status('准备峡湾和天光…')
  const valley=meadow(scene,uniforms,terrain)
  const nearGrass=hikerMeadow(scene,uniforms,terrain)
  const sea=fjord(scene,uniforms,terrain,field.mesh)
  const bankLight=riverShadow(scene)
  resources.push(sea,bankLight)
  prepare()
  // Two additional CPU geometries take about 52 MiB. Keep the existing
  // one-at-a-time path on small devices and unknown touch devices.
  const device=globalThis.navigator
  const prepareWater=staged&&(device?.deviceMemory>=8||(!device?.deviceMemory&&device?.maxTouchPoints===0))
  if(prepareWater){
    yield status('准备丰水时的瀑布…')
    falls.prepareStage(2)
    yield status('准备枯水时的河床…')
    falls.prepareStage(0)
  }
  yield status('准备窗外光影…',Promise.all(queued))
  queued.length=0
  const facing=new T.Quaternion(),sz=new T.Vector2()
  const shutter=slowShutter()
  resources.push(shutter)
  let mode=0,meterAge=0,adaptTime=0,targetEV=0,sharedDepth=false,onFoot=false,site=null,framed=false
  let canExpose=false,viewfinder=false
  function exposure(renderer,source,screen){
    canExpose=!!source
    if(!framed||!source){shutter.clear();return}
    return shutter.sample(renderer,source,screen,eye,uniforms.seconds.value,mode,falls.stage)
  }
  function setSky(next,instant=false){
    if(Number.isInteger(next)&&mixes[next]){
      mode=next
      if(instant)lightMix.copy(mixes[next])
    }
  }
  function tick(dt,t,f){
    meterAge+=dt
    adaptTime+=dt
    uniforms.seconds.value+=dt
    const blend=1-Math.exp(-dt*3.5)
    function fade(channel,target){
      channel.value=T.MathUtils.lerp(channel.value,target,blend)
      if(Math.abs(target-channel.value)<.001)channel.value=target
    }
    fade(uniforms.autumn,mode===3?1:0)
    // In early May much of the slope still carries last year's straw.
    fade(uniforms.harvest,mode===4||mode===6?1:0)
    fade(uniforms.july,mode===5?1:0)
    fade(uniforms.spring,mode===6?1:0)
    lightMix.lerp(mixes[mode],blend)
    if(lightMix.distanceToSquared(mixes[mode])<1e-6)lightMix.copy(mixes[mode])
    sunDir.set(0,0,0).addScaledVector(suns[0],lightMix.z).addScaledVector(suns[1],lightMix.y)
      .addScaledVector(suns[2],lightMix.x-uniforms.july.value-uniforms.spring.value)
      .addScaledVector(suns[3],uniforms.july.value).addScaledVector(suns[4],uniforms.spring.value).normalize()
    craft.copy(origin)
    craft.x+=f.x;craft.y+=f.alt;craft.z+=f.z
    uniforms.flying.value=f.active?1:0
    sharedDepth=!!(f.berth&&f.external&&!f.cockpit)
    onFoot=!!f.hike
    viewfinder=!!f.hike?.photo
    framed=viewfinder&&!f.hike.photo.instant&&!f.hike.face&&f.hike.zoomGoal===undefined
    site=f.berth?.site
    uniforms.settled.value.set(site?.c??1,site?.s??0,site?.end??0,f.berth?.contact||0)
    facing.setFromAxisAngle(Y,f.yaw)
  }
  // The airship rig owns its roll and pitch. Its swing should not tilt the
  // skyline or rotate the walking controls when the pilot returns indoors.
  const outdoorCamera=new T.PerspectiveCamera()
  function homeCamera(camera){
    if(!sharedDepth)return camera
    // The island and cottage have different origins. Match their depth
    // projections while on foot so a hill can occlude the parked house.
    outdoorCamera.copy(camera,false)
    outdoorCamera.near=eye.near;outdoorCamera.far=eye.far
    outdoorCamera.updateProjectionMatrix()
    return outdoorCamera
  }
  function nearClip(){
    // Keep the depth of shallow shingle banks distinguishable from the bay
    // even at high altitude. Preserve the near field beside a cliff.
    const {x,y,z}=eye.position
    const reach=T.MathUtils.clamp(.052*y,1.16,24)
    let d=y-heightAt(x-origin.x,z-origin.z)
    if(d<reach*4.6){
      for(let i=0;i<8;i++){
        const a=i*Math.PI/4
        const h=heightAt(x-origin.x+reach*Math.cos(a),z-origin.z+reach*Math.sin(a))
        d=Math.min(d,y-h)
      }
    }
    return T.MathUtils.clamp(d*.42,.45,reach)
  }
  function render(renderer,cam){
    eye.position.copy(cam.position).sub(homeCenter).applyQuaternion(facing).add(craft)
    eye.quaternion.copy(facing).multiply(cam.quaternion)
    const near=onFoot?.083:nearClip()
    if(eye.fov!==cam.fov||eye.aspect!==cam.aspect||eye.zoom!==cam.zoom||near!==eye.near){
      eye.near=near
      eye.aspect=cam.aspect;eye.fov=cam.fov;eye.zoom=cam.zoom;eye.updateProjectionMatrix()
    }
    eye.updateMatrixWorld()
    if(uniforms.autumn.value>.001){
      if(meterAge>=.084){
        targetEV=.382*Math.tanh((.393-skyFraction(eye,terrain))*19.4)
        meterAge=0
      }
      const meter=uniforms.duskEV
      meter.value+=(targetEV-meter.value)*(1.-Math.exp(-adaptTime*3.5))
    }else{
      uniforms.duskEV.value=0
      meterAge=1
    }
    adaptTime=0
    field.update(eye)
    town.update(eye)
    uniforms.screenHeight.value=renderer.getDrawingBufferSize(sz).y
    const dirty=renderer.shadowMap.needsUpdate
    renderer.shadowMap.needsUpdate=false
    bankLight.build(renderer,uniforms.july.value,uniforms.spring.value)
    // At half resolution the ground's field colour already represents
    // the subpixel grass in the water. Keep just the near-bank reeds.
    valley.group.visible=false
    nearGrass.group.visible=false
    for(const bank of banks)bank.mesh.visible=false
    sea.reflect(renderer,eye,falls.stage,mode,onFoot,viewfinder)
    for(const bank of banks)bank.update(eye)
    valley.update(eye)
    nearGrass.update(eye,onFoot?paths:null,site,falls.stage)
    renderer.render(scene,eye)
    renderer.shadowMap.needsUpdate=dirty
  }
  function heightAt(x,z){
    const e=-origin.x-x,n=origin.z+z
    const bed=terrain.elevation(e,n)
    return Math.max(terrain.lagoon?.pool(e,n)??0,bed,town.height(e,n),riverHeight(e,n,falls.stage),shelf(e,n),alcove(e,n),cape.height(e,n))
  }
  // The harbour and walking detail are outside the initial view. A
  // parallel compile can leave driver work until the first real draw.
  // Share the live geometry and restore the instance limits afterwards.
  function prepareArrival(renderer,turn=prepareWater&&(device.deviceMemory>=16||device.maxTouchPoints===0)){
    if(!renderer?.isWebGLRenderer)return
    const shore=new T.Scene(),seen=new Set(),counts=new Map(),ranges=new Map()
    shore.add(shutter.plane)
    scene.traverse(obj=>{
      // Compiling one program per material does not upload other meshes
      // that share it. On desktop, prime the rest of the harbour too.
      if(!obj.userData.prepareArrival&&!(turn&&obj.userData.prepareTurn))return
      if(!turn&&seen.has(obj.material))return
      seen.add(obj.material)
      if(obj.geometry.isInstancedBufferGeometry)counts.set(obj.geometry,obj.geometry.instanceCount)
      else if(turn)ranges.set(obj.geometry,obj.geometry.drawRange.count)
      const tile=new T.Mesh(obj.geometry,obj.material)
      tile.frustumCulled=false
      shore.add(tile)
    })
    const camera=new T.PerspectiveCamera(75,1,.5,5000)
    camera.position.set(-1340,-15,-180)
    camera.lookAt(-1580,1,-217)
    const target=new T.WebGLRenderTarget(4,4,{
      type:renderer.extensions.has('EXT_color_buffer_float')?T.HalfFloatType:T.UnsignedByteType})
    const previous=renderer.getRenderTarget(),dirty=renderer.shadowMap.needsUpdate
    try{
      renderer.shadowMap.needsUpdate=false
      // The north-wall splat uses a comparison sampler. Its depth map
      // must exist before drawing even a single warm-up instance.
      bankLight.build(renderer,uniforms.july.value,uniforms.spring.value)
      renderer.setRenderTarget(target)
      for(const g of counts.keys())g.instanceCount=1
      // Use the real index and attribute buffers. Only a single triangle
      // has to be drawn while the rest of the scene is still loading.
      for(const [g,n] of ranges)g.drawRange.count=Math.min(3,n)
      const draw=()=>renderer.render(shore,camera)
      if(prepareWater&&(device.deviceMemory>=16||device.maxTouchPoints===0))falls.uploadStages(shore,draw)
      else draw()
    }finally{
      shore.remove(shutter.plane)
      for(const [g,n] of ranges)g.drawRange.count=n
      for(const [g,count] of counts)g.instanceCount=count
      renderer.setRenderTarget(previous)
      renderer.shadowMap.needsUpdate=dirty
      target.dispose()
    }
  }
  function dispose(){
    paths=null
    const materials=new Set()
    scene.traverse(m=>{m.geometry?.dispose();if(m.material)materials.add(m.material)})
    for(const m of materials)m.dispose()
    for(const {value:t} of Object.values(tex))t.dispose()
    for(const item of resources)item.dispose()
    scene.clear()
  }
  const skyLight={autumn:uniforms.autumn,harvest:uniforms.harvest,july:uniforms.july,spring:uniforms.spring,grain:uniforms.grain,seconds:uniforms.seconds,sunDir:uniforms.sunDir,craft:uniforms.craft}
  function waterAt(x,z){
    const e=-origin.x-x,n=origin.z+z
    if(terrain.lagoon?.wet(e,n))return heightAt(x,z)<=terrain.lagoon.pool(e,n)
    return terrain.elevation(e,n)<-.1&&heightAt(x,z)===0
  }
  return {smoothEdges:true,base,render,tick,heightAt,waterAt,dispose,setSky,homeCamera,lightMix,sunDir,terrain,scene,eye,skyLight,craft,falls,prepareArrival,exposure,
    get canExpose(){return canExpose},
    get spring(){return uniforms.spring.value},
    get sharedDepth(){return sharedDepth},get paths(){return paths??=footing(terrain,scene)},
    get sky(){return mode},get autumn(){return uniforms.autumn.value},get harvest(){return uniforms.harvest.value},get july(){return uniforms.july.value}}
}
