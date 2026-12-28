import {MathUtils,Vector3} from 'three'

const {clamp,damp,smoothstep}=MathUtils
export const radius=2200
export function datum(id){return id==='sea'?405:id==='cliffs'?245:0}
export const draft=.55
const levels=[-405+draft,-283,-204,-134,-78,-27,12,68,142,236,350,488,646]
// Normal equilibrium altitude for each bundle count at steady state.
export function trim(id,balloons){
  const n=clamp((balloons-6)*.5,0,12),a=Math.floor(n)
  const at=i=>id==='cliffs'&&levels[i]<0?(i?levels[i]*.55:-245+draft):levels[i]
  return MathUtils.lerp(at(a),at(Math.min(12,a+1)),n-a)
}
// When an operator reverses the winch mid-climb, the previous equilibrium
// may still be far above the house. Brake, then travel in the new direction
// without jumping to a different altitude or snapping the current velocity.
export function retune(f,id,delta){
  const nominal=trim(id,f.balloons)
  const minimum=trim(id,6)
  const reach=Math.min(28,Math.abs(delta)*8)
  const next=delta>0?Math.max(f.alt+reach,nominal):delta<0?Math.min(f.alt-reach,nominal):nominal
  f.level=clamp(next,minimum,646)
  f.setting=f.balloons
}
// An 18 m half-span covers the fully loaded, banking canopy. A padded
// footprint on a 4.5 m lattice touches every 5 m collision cell it covers,
// including narrow ridges between two rays and the awning on the far side.
const footprint=[]
for(let a=-4;a<=4;a++)for(let b=-4;b<=4;b++)
  if(a||b)footprint.push([a*4.5,b*4.5])
export function ground(terrain,x,z){
  let floor=terrain(x,z)
  for(const [dx,dz] of footprint)floor=Math.max(floor,terrain(x+dx,z+dz))
  return floor
}
export function sail(f,id,terrain,dt,steer,drive,boost,vertical=0){
  const cliff=id==='cliffs'
  const water=-datum(id),base=water+draft
  const floor=(x,z)=>{
    if(!cliff)return base
    const h=ground(terrain,x,z)
    return h>water+.001?h+4.5:base
  }
  f.turn=damp(f.turn,steer,7,dt)
  f.yaw+=dt*f.turn*(boost?.57:.84)
  const wet=f.motion?.wet||0,cloud=f.motion?.cloud||0
  const drag=1+.74*wet+.084*cloud
  f.speed=damp(f.speed,(drive>0?1:.64)*(boost?82:35)*drive/drag,(drive?1.65:2.55)*drag,dt)
  if(Math.abs(f.speed)<.013)f.speed=0
  const dx=Math.sin(f.yaw)*f.speed,dz=Math.cos(f.yaw)*f.speed
  let status='',safe=floor(f.x,f.z)
  // Sweep, rather than sampling just the endpoint, so a fast frame cannot
  // cross a narrow pillar. Slide over small slopes, stop at high walls.
  const steps=Math.ceil(Math.abs(f.speed)*dt/1.65)
  for(let i=0;i<steps;i++){
    const x=f.x+dx*dt/steps,z=f.z+dz*dt/steps
    if(x*x+z*z>radius*radius){
      status='已到航区边缘，请转向或后退';f.speed=0;break
    }
    const h=floor(x,z)
    if(h>f.alt+1.5){
      status='前方有岩壁，请加球升高或转向';f.speed=0;break
    }
    f.x=x;f.z=z;safe=h
  }
  if(cliff&&Math.abs(f.speed)>2){
    // Braking warning only; do not teleport the house up the cliff face.
    const ahead=floor(f.x+dx*.68,f.z+dz*.68)
    if(ahead>f.alt+12)status='接近岩壁，松开前进键或加球'
  }
  if(f.setting!==f.balloons)retune(f,id,f.setting?f.balloons-f.setting:0)
  const target=Math.max(safe,f.level)
  // Keep downward momentum until the keel actually meets the water. The
  // damped hull takes the impact while the navigation origin stays afloat.
  // Pressure on the vertical controls takes precedence over the winch.
  // Accelerate smoothly and limit closing speed over the last few waves.
  const direct=vertical*(boost?69:35)
  const v=vertical?clamp(direct,-Math.min(69,10+.62*(f.alt-safe)),Math.min(69,(660-f.alt)*2)):
    clamp((target-f.alt)*.89-(target===base&&f.alt>base?7:0),-31,33)
  // A severed load unweights the suspension before the full descent
  // develops. Bound acceleration even when several lines are cut together.
  const rate=vertical?(f.v*v<0?86:boost?49:34):f.v*v<0?19.5:v<0?9.8:13.8
  const dv=damp(f.v,v,3.8,dt)-f.v
  f.v+=Math.abs(v)<Math.abs(f.v)&&v*f.v>=0?dv:clamp(dv,-rate*dt,rate*dt)
  f.alt=clamp(f.alt+dt*f.v,safe,660)
  if(f.alt===safe&&f.v<0||f.alt>=660&&f.v>0)f.v=0
  if(!vertical&&Math.abs(f.alt-target)<.03&&Math.abs(f.v)<.07){f.alt=target;f.v=0}
  if(!status&&safe>f.level&&f.alt<=safe+.25)status='已到树梢高度，请加球升高'
  return status
}

const offset=new Vector3(),centre=new Vector3(),up=new Vector3(0,1,0)
const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
export function orbit(camera,f,terrain,scene,t){
  const clouds=scene==='sea',cliffs=scene==='cliffs',wide=camera.aspect>=1
  let vfov=wide?44:55
  const framing=(.92+.08*f.balloons/18)*(wide?1:.77)
  const nearWater=1-smoothstep(f.motion?.waterGap??Infinity,1,38)
  // Pull back briefly after a cut, without disturbing a deliberately
  // framed close-up of the roof or changing the pilot's stored zoom.
  const whole=smoothstep(f.zoom,.68,1)
  const release=reduced?.matches?0:(f.motion?.release||0)*whole
  const r=clamp((48+8*whole)*framing/Math.min(1,camera.aspect*1.78)*f.zoom*(1+.26*release+.13*nearWater*whole),15.4,140)
  const a=f.orbit+(f.motion?.follow||0)
  // A close inspection can orbit the eaves, but cannot move up through the
  // underside of the canopy. Ease the limit away as the lens retreats.
  const y=Math.min(f.tilt+.23*nearWater-.052*release,.49+.67*smoothstep(r,17,39))
  // Wheeling in transitions from a portrait of the complete rig to an
  // architectural close-up. The camera never enters the house or balloons.
  const hull=smoothstep(f.zoom,.38,.96)
  const cy=3.25+(10.33+.103*f.balloons)*hull-4.35*nearWater*whole+3.65*release
  centre.set(2.7,cy,-.5)
  offset.set(Math.sin(a)*Math.cos(y)*r,Math.sin(y)*r+.09*Math.sin(t*.78),Math.cos(a)*Math.cos(y)*r)
  camera.position.copy(centre).add(offset)
  if(cliffs){
    // A vertical cliff can be higher than the full length of the camera arm.
    // Trace a padded corridor *from* the house. Keep the near plane on the
    // clear side of the first face and widen the lens to preserve framing.
    offset.applyAxisAngle(up,f.yaw)
    const count=Math.ceil(Math.hypot(offset.x,offset.z)/.9)
    let dy=offset.y,arm=1
    for(let j=1;j<=count;j++){
      const k=j/count,x=f.x+k*offset.x,z=f.z+k*offset.z
      const h=Math.max(terrain(x,z),terrain(x-.72,z),terrain(x+.72,z),terrain(x,z-.72),terrain(x,z+.72))-f.alt+1.35
      const raise=(h-cy)/k
      if(raise>Math.max(offset.y,r*.31)){
        arm=Math.max(0,(j-2)/count)
        break
      }
      dy=Math.max(dy,raise)
    }
    if(arm<1){
      camera.position.lerpVectors(centre,camera.position,arm)
      vfov=Math.min(103,Math.atan(Math.tan(vfov*Math.PI/360)/Math.max(.1,arm))*360/Math.PI)
    }
    camera.position.y=cy+arm*dy
    if(arm<1&&arm*Math.hypot(offset.x,offset.z)<16.5){
      camera.position.y=Math.min(12.25,camera.position.y)
    }
  }else if(!clouds){
    offset.applyAxisAngle(up,f.yaw)
    let above=camera.position.y
    for(let j=1;j<=25;j++){
      const k=j/25
      const floor=terrain(f.x+k*offset.x,f.z+k*offset.z)-f.alt+1.8
      above=Math.max(above,cy+(floor-cy)/k)
    }
    camera.position.y=Math.min(cy+r*.6,above)
  }else camera.position.y=Math.max(camera.position.y,-401-f.alt)
  if(camera.fov!==vfov){camera.fov=vfov;camera.updateProjectionMatrix()}
  camera.lookAt(centre)
}
