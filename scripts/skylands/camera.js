import * as T from 'three'
import {createCliffs} from '../../web/skylands/cliffs.js'
import {airship} from '../../web/outside-ship.js'
import {lens} from '../iceland/cinema/lens.js'
import {sequence} from '../iceland/cinema/shutter.js'
import {film,state} from './route.js'
import {atmosphere} from './sky.js'
import {filmStock} from './finish.js'
import {shore} from './water.js'
import {headland} from './headland.js'
import {windowSeat} from './room.js'
import {cataract} from './waterfall.js'

const Y=new T.Vector3(0,1,0),v=(...a)=>new T.Vector3(...a)
window.ready=async function(settings){
 const {w,h,fps,video}=settings
 const r=new T.WebGLRenderer({powerPreference:'high-performance',antialias:false,preserveDrawingBuffer:!video})
 r.setPixelRatio(1);r.setSize(w,h,false)
 const gl=r.getContext(),gpu=gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)
 if(w>=3840&&/SwiftShader|llvmpipe/i.test(gpu))throw Error('Hardware acceleration required')
 const print=lens(r,settings)
 const camera=new T.PerspectiveCamera(42,w/h,.16,16500),seat=camera.clone()
 const land=new T.Scene(),outside=new T.Scene(),effects=new T.Scene()
 const env={seconds:{value:0},craft:v(),sunDir:v(),lightMix:v(),veil:new T.Vector2()}
 const cliffs=createCliffs(land,env)
 const sky=atmosphere(env,settings)
 const falls=cataract(land,effects,env,settings)
 const water=shore(env,settings),roost=headland(land)
 let ship,last,take,samples,fogAmount,room,cords
 const turn=new T.Quaternion()
 const skyDir=v(-.061,.127,.98).normalize(),noon=v(.65,.65,-.45).normalize(),sunset=v(.97,.17,.32).normalize()
 const terrain=land.getObjectByName('风铃峡谷')
 const view=(cam,s)=>{
   const dir=turn.setFromAxisAngle(Y,s.f.yaw)
   cam.fov=s.fov
   if(s.home&&room)return room.view(cam,s)
   cam.position.set(...s.eye).applyQuaternion(dir).add(env.craft)
   cam.lookAt(v(...s.target).applyQuaternion(dir).add(env.craft))
   cam.rotateZ(s.bank)
 }
 window.probe=()=>{
   const metrics=[]
   for(const t of film.filter(t=>t.canyon)){
     let min=1e5,eyeHeight=1e5,closest=[]
     for(let j=0;j<=150;j++){
       const s=state(t,j/150),{x,alt,z}=s.f
       env.craft.set(...s.pos);view(camera,s)
       for(let i=-10;i<=10;i+=2)for(let k=-10;k<=10;k+=2)if(i*i+k*k<=100){
         const d=alt-cliffs.heightAt(x+i,z+k)
         if(d<min){min=d;closest=[j/150,x,alt,z,i,k]}
       }
       const c=camera.position
       eyeHeight=Math.min(eyeHeight,c.y-cliffs.heightAt(c.x,c.z))
     }
     metrics.push({id:t.id,min,eyeHeight,closest})
   }
   return metrics
 }
 window.begin=async t=>{
    if(t.home&&!room)room=await windowSeat(r)
    take=t;last=undefined;cords=null
    terrain.visible=t.canyon;roost.visible=!!t.landing
    ship?.dispose();outside.clear();ship=airship();outside.add(ship.group)
    samples=sequence(t.spp,!!t.radius)
    sky.set(t)
 }
 function drawShip(cam){
    // World and hull share depth. Rotate the eye back into the local,
    // right-handed frame used by the rig and its light-space shadow map.
    seat.copy(cam,false)
    const inverse=turn.setFromAxisAngle(Y,-shipYaw)
    seat.position.sub(env.craft).applyQuaternion(inverse).add(ship.group.position)
    seat.quaternion.premultiply(inverse);seat.updateMatrixWorld()
    ship.sort(seat,r)
    r.render(outside,seat)
 }
 let shipYaw=0
 function expose(s,dx,dy,lx=0,ly=0){
    const f=s.f
    env.seconds.value=s.time
    env.craft.set(...s.pos)
    env.lightMix.set(1-s.dusk,s.dusk,0)
    if(s.skySun)env.sunDir.set(...s.skySun).normalize()
    else if(s.canyon)env.sunDir.lerpVectors(noon,sunset,s.dusk).normalize()
    else env.sunDir.copy(skyDir)
    view(camera,s);shipYaw=f.yaw
    if(s.radius){
      const scale=h/(2*s.focus*Math.tan(s.fov*Math.PI/360))
      camera.translateX(lx*s.radius);camera.translateY(ly*s.radius)
      dx-=lx*s.radius*scale;dy+=ly*s.radius*scale
    }
    camera.setViewOffset(w,h,dx-s.off*w,dy,w,h)
    camera.updateMatrixWorld()
    if(s.canyon)cliffs.update(camera,r)
    if(!s.home){
      // Pre-roll the springs before the first shutter opens.
      if(last===undefined||s.time<last){
        for(let j=0;j<21;j++)ship.tick(.08,s.time,f,null,env)
      }else if(s.time-last>.1){
        const n=Math.floor((s.time-last)/.08)
        for(let j=0;j<n;j++)ship.tick(.08,s.time,f,null,env)
        last+=n*.08
      }
      if(last===undefined){
        fogAmount=filmStock(ship)
        if(s.cloud===1)cords=sky.tethers(ship)
      }
      fogAmount.value=s.cloud&&s.cloud!==2?Math.exp(-((s.u-.5)**2)*22):0
      ship.tick(Math.max(0,s.time-(last??s.time)),s.time,f,r,env)
      last=s.time
    }
    r.autoClear=false
    if(s.water)water.update(r,camera,s,eye=>{sky.draw(r,eye,s,true);drawShip(eye)})
    if(s.canyon)falls.update(r,camera,s,drawShip)
    print.open()
    const post=sky.begin(r,camera,s)
    r.clear()
    sky.draw(r,camera,s,false)
    if(s.canyon)r.render(land,camera)
    if(s.water)water.surface(r,camera,s)
    if(!s.home)drawShip(camera)
    if(s.water)water.spray(r,camera,s)
    if(s.canyon)r.render(effects,camera)
    post?.()
    cords?.(r,outside,seat)
    if(s.home)room.draw(w,h,dx,dy,lx*s.radius,ly*s.radius)
    r.autoClear=true
 }
 window.frame=async({u,at})=>{
   // Shorten exposure in the middle of an orbit. The camera is still
   // moving at full speed, but the image should hold the individual drops.
   const shutter=take.slow?.265+.215*(2*u-1)**4:.48
   const start=performance.now(),dt=shutter/(fps*take.duration)
   for(const [i,[when,dx,dy,lx,ly]] of samples.entries()){
      expose(state(take,u+when*dt),dx,dy,lx,ly)
      print.expose(i,samples.length)
   }
   const s=state(take,u)
   s.ev=s.ev??.13;s.sat=s.sat??1.12;s.glow=s.glow??.056;s.contrast=.074
   s.wb=[1.04,1,.992]
   return print.finish(s,at,start)
 }
 return gpu+' '+w+'×'+h
}
