import * as T from 'three'
import {RectAreaLightUniformsLib} from 'three/addons/lights/RectAreaLightUniformsLib.js'
import {createIceland,loadIcelandTextures} from '../../../web/iceland/scene.js'
import {readHome} from '../../../web/studio.js'
import {airship} from '../../../web/outside-ship.js'
import {lens} from './lens.js'
import {weather} from './weather.js'
import {lupines} from './lupines.js'
import {frameAt} from './tracks.js'
import {subtitles} from './type.js'

const Y=new T.Vector3(0,1,0),seat=new T.Vector3(2.7,0,-.5)
const vec=(...v)=>new T.Vector3(...v)
import {sequence} from './shutter.js'
async function loadRoom(renderer){
 const scene=new T.Scene(),archive=await (await fetch('/home')).blob()
 const {objects}=await readHome(scene,archive)
 const glass=new T.MeshBasicMaterial({color:0xb4e4fc,side:T.DoubleSide,transparent:true,opacity:.003,depthWrite:false})
 for(const item of objects)if(item){
    if(item.userData.role==='outside')item.visible=false
    if(/三联玻璃|外窗、矮墙|落地窗与插销/.test(item.name)){
      item.traverse(m=>{if(m.isMesh&&m.material?.name==='glass')m.material=glass})
    }
 }
 RectAreaLightUniformsLib.init()
 scene.add(new T.HemisphereLight(0x90a8c1,0x795140,.239))
 const lantern=objects.find(o=>o?.name?.includes('球形纸灯笼'))
 if(!lantern)throw Error('Expected the home lantern')
 const bulb=new T.PointLight(0xffbb73,2.21,5.65,1.88)
 bulb.position.copy(lantern.position)
 bulb.castShadow=true
 bulb.shadow.mapSize.set(1536,1536)
 Object.assign(bulb.shadow.camera,{near:.19,far:5.64})
 bulb.shadow.bias=-.00033;bulb.shadow.normalBias=.006;bulb.shadow.radius=7
 scene.add(bulb)
 renderer.shadowMap.enabled=true
 renderer.shadowMap.type=T.PCFShadowMap
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 // Wide, soft sources outside the window and behind the camera avoid
 // projecting a second bright bulb into the glass or onto the door jamb.
 const spill=new T.RectAreaLight(0x90e6e5,1.04,1.74,2.38)
 spill.position.set(3.68,1.51,5.28);spill.lookAt(3.72,1.3,1.03);scene.add(spill)
 const bounce=new T.RectAreaLight(0xffcc9c,.81,2.31,2.15)
 bounce.position.set(3.57,1.45,.97);bounce.lookAt(3.62,1.58,5.26);scene.add(bounce)
 return scene
}
window.ready=async function(settings){
 const {w,h,fps,spp,video,caption,options}=settings
 const factor=options.gate||1,sw=w*factor,sh=h*factor
 if(![1,2].includes(factor))throw Error('Only one or two samples per gate axis')
 const renderer=new T.WebGLRenderer({powerPreference:'high-performance',preserveDrawingBuffer:!video,antialias:false,alpha:false})
 renderer.setPixelRatio(1);renderer.setSize(sw,sh,false)
 const gl=renderer.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info')
 const gpu=dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):'unreported'
 if(video&&w>=3840&&/SwiftShader|llvmpipe/i.test(gpu))throw Error('Hardware acceleration unavailable')
 if(Math.max(sw,w*(video?2:1))>gl.getParameter(gl.MAX_TEXTURE_SIZE)||gl.drawingBufferWidth!==sw||gl.drawingBufferHeight!==sh)throw Error('Render target too large')
 const textures=await loadIcelandTextures()
 const maxAniso=renderer.capabilities.getMaxAnisotropy()
 for(const {value} of Object.values(textures))if(value?.isTexture&&value.anisotropy>1)value.anisotropy=Math.min(maxAniso,16)
 const land=createIceland(textures)
 const cam=new T.PerspectiveCamera(47,w/h,.035,3800)
 const film=lens(renderer,settings),sky=weather(land,settings),type=caption?await subtitles(w,h):null
 const mirrored=new T.PerspectiveCamera(),turnBack=new T.Quaternion()
 const f={active:false,x:0,alt:0,z:0,yaw:0,external:false,balloons:18,speed:0,turn:0}
 const climates=[]
 for(let i=0;i<7;i++){
    land.setSky(i);land.tick(12,0,f)
    climates.push({sun:land.sunDir.clone(),mix:land.lightMix.clone(),autumn:land.autumn,harvest:land.harvest,july:land.july,spring:land.spring})
 }
 const clocks=new Set()
 land.scene.traverse(o=>{const c=o.material?.uniforms?.seconds;if(c)clocks.add(c)})
 let take,ship,room,outside,substeps,lastTime,flowers
 window.probe=({xy=[],materials=false})=>{
   const seen=new Set(),list=[]
   if(materials)land.scene.traverse(o=>{
    const m=o.material;if(!m||seen.has(m))return
    seen.add(m)
    list.push([o.name||o.parent?.name||'',m.type,m.transparent,m.fragmentShader?.length,m.fragmentShader?.slice(-170)])
   })
   return {xy:xy.map(([e,n])=>[e,n,land.terrain.elevation(e,n),land.heightAt(18-e,n+44)]),list,
     climates:climates.map(c=>({...c,sun:c.sun.toArray(),mix:c.mix.toArray()}))}
 }
 // The house uses a local coordinate system about the cabin floor.
 // Reuse the water camera with the inverse yaw and seat offset. Keep its
 // off-axis projection and existing depth so banks occlude the reflection.
 const reflectHouse=(r,waterEye)=>{
    turnBack.setFromAxisAngle(Y,-f.yaw)
    mirrored.copy(waterEye,false)
    mirrored.position.sub(land.craft).applyQuaternion(turnBack).add(seat)
    mirrored.quaternion.premultiply(turnBack)
    mirrored.updateMatrixWorld()
    const clear=r.autoClear
    try{r.autoClear=false;r.render(outside,mirrored)}finally{r.autoClear=clear}
 }
 window.begin=async t=>{
   take=t
   land.scene.userData.filmMirror=t.ship&&t.mirror?reflectHouse:null
   if(t.home&&!room)room=await loadRoom(renderer)
   lastTime=undefined
   if(t.ship){
      ship?.dispose()
      ship=airship();outside=new T.Scene();outside.add(ship.group)
   }
   if(t.foot)void land.paths
   if(t.flowers)flowers??=lupines(land)
   land.falls.setStage(t.flow??1)
   substeps=sequence(t.spp||spp,!!(t.radius||t.curves?.radius))
 }
 const enu=(e,n,h)=>vec(-e,h,n).sub(land.craft).applyAxisAngle(Y,-f.yaw).add(seat)
 function expose(s,dx,dy,lx=0,ly=0){
    const flight=s.ship||s.anchor||[18,-44,25,0]
    f.x=18-flight[0];f.z=44+flight[1];f.alt=flight[2]-25;f.yaw=flight[3]||0
    f.hike=s.foot?{}:null;f.active=f.external=!!s.ship;f.speed=s.airspeed||0;f.turn=s.turn||0
    land.setSky(s.sky??2);land.tick(12,s.time,f)
    for(const c of clocks)c.value=s.time
    if(s.to!==undefined){
      const a=climates[s.sky??2],b=climates[s.to],r=s.mix??s.u
      for(const k of ['autumn','harvest','july','spring'])land.skyLight[k].value=T.MathUtils.lerp(a[k],b[k],r)
      land.lightMix.lerpVectors(a.mix,b.mix,r)
      land.sunDir.lerpVectors(a.sun,b.sun,r).normalize()
      if(s.dawn){
        // Enter the first daylight exposure continuously at the end of 00.
        const t=T.MathUtils.smoothstep(s.u,.84,1)*.04
        land.lightMix.lerp(climates[2].mix,t)
        land.sunDir.lerp(climates[2].sun,t).normalize()
      }
    }
    sky.apply(s)
    flowers?.(s)
    const [e,n,z,a,b,c,angle,bank=0]=s.home||s.pose
    cam.fov=angle;cam.aspect=w/h
    cam.position.copy(s.home?vec(e,n,z):enu(e,n,z))
    cam.lookAt(s.home?vec(a,b,c):enu(a,b,c))
    cam.rotateZ(bank)
    // Off-axis projection through a physical aperture. The plane of
    // focus stays fixed even when racking from the window to infinity.
    if(s.radius>0){
       const focal=sh/(2*Math.tan(angle*Math.PI/360)),offset=focal/(s.focus||1000)
       const x=lx*s.radius,y=ly*s.radius
       cam.translateX(x);cam.translateY(y)
       dx-=x*offset;dy+=y*offset
    }
    cam.setViewOffset(sw,sh,dx,dy,sw,sh);cam.updateMatrixWorld()
    land.eye.setViewOffset(sw,sh,dx,dy,sw,sh)
    if(s.ship){
       const dt=lastTime==null?0:Math.max(0,s.t-lastTime)
       f.motion={heave:.17*Math.sin(.94*s.time),pitch:.016*Math.cos(.74*s.time),roll:.022*Math.sin(.88*s.time)}
       ship.tick(dt,s.time,f,renderer,land)
       lastTime=s.t
    }
    film.open()
    land.render(renderer,cam)
    if(s.ship||s.home){
       renderer.autoClear=false;renderer.clearDepth()
       renderer.render(s.ship?outside:room,cam);renderer.autoClear=true
    }
 }
 window.frame=async({u,at})=>{
    const opening=performance.now()
    const bite=take.dawn?.29+.71*T.MathUtils.smoothstep(u,0,.094):1
    const n=substeps.length,shift=(take.shutter??.5)*bite/(fps*(take.duration||1))
    for(let i=0;i<n;i++){
      const [time,x,y,lx,ly]=substeps[i]
      expose(frameAt(take,u+shift*time),x,y,lx,ly)
      film.expose(i,n)
    }
    const s=frameAt(take,u)
    type?.paint(s)
    return film.finish(s,at,opening)
 }
 return gpu+' '+sw+'x'+sh+' → '+w+'x'+h+' max anisotropy '+maxAniso
}
