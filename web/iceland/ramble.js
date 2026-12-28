import {MathUtils} from 'three'
import {deckAt,en,threshold,underHouse,flightRadius} from './mooring.js'
import {traceStep} from './footprints.js'

const {clamp,damp,smoothstep,lerp}=MathUtils
const porchRadius=.676
export function walker(site,returning=false){
  // Leave space for the entire inward swing including the brass handle.
  const z=returning?-site.end-.94:-4.012
  const [e,n]=en(site,threshold,z)
  return {x:threshold,z,e,n,h:site.h,kind:'wood',deck:true,entry:true,leaf:0,prints:[],
    yaw:returning?Math.PI:0,pitch:returning?.11:-.122,lens:1,
    lead:returning?0:1,stairs:!returning,speed:0,bob:0,step:0,travel:0,floor:site.h,run:false}
}
export function footstep(data,site,p,dx,dz){
  const x=p.x+dx,z=p.z+dz,u=Math.abs(x-threshold)
  const [e,n]=en(site,x,z)
  if(Math.hypot(e-18,n+44)>flightRadius)return null
  const y=deckAt(site,x,z)
  if(y!==null){
    // Poles and balusters are not entrances. Use the centre of the lower
    // tread, then the same width as the inner doorway past the doormat.
    if(!p.deck&&p.z> -site.end+.04)return null
    if(z> -7.38&&x<threshold-.32&&p.leaf>.45)return null
    if(z> -6.57&&(u>.336||p.leaf<.88&&z< -4.047&&z<p.z))return null
    const h=site.h+y
    if(Math.abs(h-p.h)>.34)return null
    return {x,z,e,n,h,kind:'wood',deck:true}
  }
  if(p.deck&&z>=-site.end)return null
  if(underHouse(site,x,z)&&!(z< -site.end&&u<porchRadius))return null
  const hit=data.walk(e,n,p,e-p.e,n-p.n)
  if(!hit)return null
  return {x,z,e,n,h:hit.h,kind:hit.kind,deck:false}
}
// Move in short steps even on slow frames. Along a railing, project the
// remainder of a blocked stride onto the best available tangent.
export function advance(data,site,p,dx,dz){
  const span=Math.hypot(dx,dz)
  if(span<.00001)return 0
  const count=Math.ceil(span/.084)
  let progress=0
  const x=dx/count,z=dz/count
  for(let i=0;i<count;i++){
    let next=footstep(data,site,p,x,z)
    if(!next){
      const along=Math.abs(x)>Math.abs(z)
      const slide=(u,v)=>Math.hypot(u,v)>.00001&&footstep(data,site,p,u,v)
      next=along?slide(x,0)||slide(0,z):slide(0,z)||slide(x,0)
      if(!next&&!p.deck){
        for(const a of [.66,-.66,1.047,-1.047]){
          const c=Math.cos(a),s=Math.sin(a)
          next=slide(c*(c*x+s*z),c*(c*z-s*x))
          if(next)break
        }
      }
    }
    if(!next)break
    traceStep(p,next)
    progress+=Math.hypot(next.x-p.x,next.z-p.z)
    Object.assign(p,next)
  }
  return progress
}
export function walkFrame(data,site,p,dt,down,joy,stepSound,reduced){
  const key=(...k)=>Number(down(...k))
  if(key('ArrowLeft','ArrowRight','KeyQ','KeyE','PageUp','PageDown')){
    p.face=null;p.stairs=false
  }
  if(p.face){
    const a=p.face
    a.t+=dt
    const u=reduced?1:smoothstep(a.t,0,a.duration)
    p.yaw=a.yaw+a.turn*u;p.pitch=lerp(a.pitch,a.look,u)
    if(u>=1)p.face=null
  }
  p.yaw+=(key('ArrowLeft','KeyQ')-key('ArrowRight','KeyE'))*dt*1.63
  p.pitch=clamp(p.pitch+(key('PageUp')-key('PageDown'))*dt*1.031,-1.42,1.44)
  let x=key('KeyD')-key('KeyA')+joy.x,z=key('KeyS','ArrowDown')-key('KeyW','ArrowUp')+joy.y
  const d=Math.hypot(x,z)
  if(d>.04)p.lead=0
  // Lead the eye just as far as the mat, then leave the whole walk to the player.
  if(p.lead>0){
    p.lead+=dt
    if(p.z<=-6.905||Math.abs(p.yaw)>.35)p.lead=0
    else if(p.lead>1.93)z=-Math.min(1,(-p.z<6?1:7.03+p.z)*2.3)
  }
  const len=Math.hypot(x,z),pace=p.run||down('ShiftLeft','ShiftRight')
  const speed=p.deck?1.41:pace?4.96:1.79
  p.speed=damp(p.speed,speed*Math.min(1,len),len?14:23,dt)
  const c=Math.cos(p.yaw),s=Math.sin(p.yaw)
  const dist=len>.015?dt*p.speed/len:0
  const moved=dist>0?advance(data,site,p,(c*x+s*z)*dist,(-s*x+c*z)*dist):0
  if(moved>0){
    p.travel+=moved
    const prior=Math.floor(p.step)
    p.step+=moved/(p.deck?.482:pace?1.18:.765)
    if(Math.floor(p.step)!==prior)stepSound(p.kind,pace&&!p.deck)
  }
  p.bob=damp(p.bob,reduced?0:clamp(moved/Math.max(.001,dt)/1.7,0,1.26),10,dt)
  p.floor=damp(p.floor,p.h,p.deck||p.kind==='steel'?14:20,dt)
  if(p.zoomGoal!==undefined){
    p.lens=reduced?p.zoomGoal:damp(p.lens,p.zoomGoal,9.8,dt)
    if(Math.abs(p.lens-p.zoomGoal)<.0003){p.lens=p.zoomGoal;p.zoomGoal=undefined}
  }
  if(p.stairs&&!reduced){
    const t=smoothstep(-p.z,5.8,7.9)*(1-smoothstep(-p.z,site.end-1.7,site.end+.6))
    p.pitch=damp(p.pitch,-.105-.279*t,4,dt)
    if(-p.z>site.end+1.65)p.stairs=false
  }
  const near=p.deck||(-p.z<site.end+1.31&&p.z< -5&&Math.abs(p.x-threshold)<1.34)
  p.leaf=clamp(p.leaf+dt*(near?1.18:-1.32),0,1)
  p.entry=near||p.leaf>0
  return p.z>=-3.954&&p.deck
}
export function eyePose(camera,p,site,eyeHeight){
  camera.position.set(2.7+p.x,p.floor-site.h+eyeHeight-.022*p.bob*Math.cos(p.step*2*Math.PI),p.z-.5)
  camera.rotation.set(p.pitch-.0021*p.bob*Math.sin(p.step*2*Math.PI),p.yaw,.0031*p.bob*Math.sin(p.step*Math.PI),'YXZ')
  const target=(camera.aspect<1?78:67)*p.lens
  if(camera.fov!==target){camera.fov=target;camera.updateProjectionMatrix()}
}
