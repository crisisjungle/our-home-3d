import {MathUtils,Vector3} from 'three'
import {maxDepth} from './shelf.js'

const {clamp,smoothstep,lerp,damp}=MathUtils
const {abs,min,max,sin,cos,hypot,atan2,PI}=Math
const angle=(from,to)=>atan2(sin(to-from),cos(to-from))
const yawTo=(from,to,k,dt)=>from+clamp(damp(0,angle(from,to),k,dt),-2.54*dt,2.54*dt)
// The observation mesh is a 16 m adult. This juvenile can turn in the
// inshore channel. Its position is the centre of the torso, not the nose.
export const whaleScale=.425
const nose=7.77*whaleScale,fluke=8.23*whaleScale
const g=9.81

export function breach(world,avatar,p,v,reduce=false){
  const start=new Vector3(),aim=new Vector3(),off=new Vector3(),contact=new Vector3()
  const state={}
  let phase='swim',elapsed=0,armed=true,launchYaw=0,rollSide=-1,framing=0,surfacing=0
  let noseOut=false,waterSpeed=0,initialYaw=0,initialTurn=0,after=Infinity
  function reset(){
    phase='swim';elapsed=framing=surfacing=0;armed=true;noseOut=false;after=Infinity
    Object.assign(state,{manual:false,phase,pitch:0,bank:0,yaw:0,air:0,
      strokeTime:0,stroke:.6,curl:0,flare:0})
  }
  reset()
  const change=k=>{phase=state.phase=k;elapsed=0}
  const height=(x,z,t)=>world.surface.height(x,z,t)
  // Prefer the player's heading. If there is a beach at the predicted
  // landing, pick the nearest safe side and keep the steering live.
  function safeCourse(yaw,speed,up){
    const run=speed*(2*up/g+.55)
    const inshore=world.floor(p.x,p.z)>-3.14
    const clearance=inshore?4.6:3.25
    let best=yaw,score=-Infinity
    for(const a of [0,-.36,.36,-.76,.76,-1.21,1.21,-1.65,1.65,-2.31,2.31,PI]){
      const h=yaw+a,x=sin(h),z=cos(h)
      let depth=100
      // Sample a landing corridor as wide as the extended pectorals. The
      // exact range depends on the player's thrust and time spent turning.
      for(let l=run*.7;l<run*1.4;l+=2){
        const u=p.x-x*l,w=p.z-z*l
        depth=min(depth,-world.floor(u,w),-world.floor(u-2*z,w+2*x),-world.floor(u+2*z,w-2*x))
      }
      // A narrow reef can sit between a shallow starting point and a
      // perfectly clear landing. Leave room for the initial fluke stroke.
      if(inshore){
        for(let i=1;i<13;i++){
          const d=-world.floor(p.x-x*i*.65,p.z-z*i*.65)
          if(d<1.29)depth=min(depth,d-4)
        }
      }
      const clear=min(depth,clearance)-abs(a)*.69
      if(clear>score){score=clear;best=h}
      if(depth>clearance)break
    }
    return best
  }
  function begin(yaw,surge,lateral,fast){
    armed=false
    initialYaw=yaw;initialTurn=lateral;after=Infinity
    const speed=7.1+1.45*surge+(fast?2.12:0)
    waterSpeed=12.27+(fast?1.74:0)+min(1.25,hypot(v.x,v.z)*.103)
    launchYaw=safeCourse(yaw-.54*lateral,speed,waterSpeed)
    rollSide=lateral?Math.sign(lateral):-1
    noseOut=false
    const turn=abs(angle(state.yaw,launchYaw))
    change(p.y>-.8||world.floor(p.x,p.z)>-3.14||turn>.75?'gather':'lunge')
  }
  function impact(kind,t){
    const r=nose*cos(state.pitch)
    const x=p.x-r*sin(state.yaw),z=p.z-r*cos(state.yaw)
    const h=p.y+nose*sin(state.pitch)+.122*cos(state.pitch)-height(x,z,t)
    if(kind==='breach'?h<0:h>0)return false
    // The outward sheet surrounds the broad shoulders, just aft of the
    // rostrum. On re-entry the breaker starts at the nose itself.
    const lag=kind==='breach'?.14:0
    if(kind==='entry'){after=0;contact.set(x,.76,z)}
    world.surface.impact?.({kind,time:t,roll:rollSide,x:x-lag*v.x,z:z-lag*v.z,vx:v.x,vz:v.z,
      speed:hypot(v.x,v.y,v.z),radius:kind==='breach'?1.06:1.24})
    return true
  }
  // Clear the stomach, the leading edges of both long pectorals and the
  // flukes. Conservative probes also cover the excursion of the tail beat.
  function ground(){
    const sx=-sin(state.yaw),sz=-cos(state.yaw),a=sin(state.pitch),b=cos(state.pitch)
    const probe=(along,side,radius)=>world.floor(p.x+along*b*sx-side*sz,p.z+along*b*sz+side*sx)+radius-along*a
    let lo=max(-maxDepth,probe(0,0,avatar.form.space))
    if(p.y>lo+6)return lo
    const tail=max(0,state.curl)*.73*b,fin=max(0,state.flare)*.68*b
    lo=max(lo,probe(1.41,0,.67),probe(2.56,0,.51),probe(nose,0,.24),
      probe(-1.62,0,.56),probe(-2.58,0,.58-.52*tail),probe(-fluke,0,.71-tail))
    for(const s of [-1,1]){
      lo=max(lo,probe(.21,s*1.27,.87-.45*fin),probe(-.74,s*1.96,1.02-fin),
        probe(-fluke,s*1.04,.72-tail))
    }
    return lo
  }
  function drive(dt,now,{rise,lateral,surge,fast,yaw,pitch}){
    if(avatar.form.id!=='whale')return false
    if(!state.manual){
      state.manual=true;state.yaw=yaw;state.pitch=pitch*.61
      if(p.y>.32){p.y=.32;v.y=min(v.y,0)}
    }
    if(rise<=0)armed=true
    const count=max(1,Math.ceil(dt*100)),d=dt/count
    const form=avatar.form
    for(let i=0;i<count;i++){
      const t=now+(i+1)*d
      const surface=height(p.x,p.z,t)
      const depth=surface-p.y
      const rush=fast?form.surge:1
      const rate=form.speed*rush
      start.copy(p);elapsed+=d;after+=d
      if(phase==='swim'&&armed&&rise>0&&depth<11)begin(yaw,surge,lateral,fast)
      if(phase==='gather'){
        const ready=abs(angle(state.yaw,launchYaw))<.48&&world.floor(p.x,p.z)<-3.14
        if(ready&&(depth>1.6||elapsed>.5)||elapsed>1.54)change('lunge')
      }
      if((phase==='gather'||phase==='lunge')&&rise<0&&!noseOut)change('swim')
      const jumping=phase==='lunge'||phase==='gather'||phase==='air'
      let tilt=0,roll=0,power=.51,curl=0,flare=0
      if(jumping){
        const airborne=phase==='air'
        const gather=phase==='gather'
        // A fast, asymmetric fluke beat supplies the vertical impulse. Water
        // resistance quickly aligns the body. Aloft, inertia preserves yaw.
        const wanted=launchYaw-(lateral-initialTurn)*(airborne?.59:.33)+clamp(yaw-initialYaw,-.91,.91)
        state.yaw=yawTo(state.yaw,wanted,airborne?1.72:10,d)
        const speed=7.1+1.45*surge+(fast?2.12:0)
        if(airborne){
          const horizontal=max(.1,hypot(v.x,v.z))
          const dir=yawTo(atan2(-v.x,-v.z),wanted,1.24,d)
          v.x=-sin(dir)*horizontal;v.z=-cos(dir)*horizontal
          v.y-=g*d+(rise<0?7.2*d:0)
          const u=clamp(.5-.5*v.y/waterSpeed,0,1)
          const peak=sin(u*PI)
          tilt=atan2(v.y,horizontal)*.98
          roll=rollSide*(reduce?.43:1.31)*peak**1.16
          curl=-1.07*peak+.46*smoothstep(u,.55,.97)
          flare=.8*peak
          power=.176+.29*(1-peak)
          if(!noseOut)noseOut=impact('breach',t)
          if(noseOut&&v.y<0&&impact('entry',t))change('return')
        }else{
          const heading=gather?launchYaw:state.yaw
          v.x=damp(v.x,-sin(heading)*speed,6.7,d)
          v.z=damp(v.z,-cos(heading)*speed,6.7,d)
          const room=p.y-world.floor(p.x,p.z)
          if(gather){
            v.y=damp(v.y,-5.44*smoothstep(room,1.26,2.43),14,d)
            tilt=-.21*smoothstep(room,1.16,2.53);power=1.12
            // Sweep both fins and the flukes up through a tight turn.
            flare=.86;curl=.78
          }else{
            const acceleration=(waterSpeed**2-max(0,v.y)**2)/(2*max(.2,depth))
            v.y=min(waterSpeed,v.y+d*max(29,acceleration))
            tilt=min(1.12,atan2(v.y,max(2,hypot(v.x,v.z))))
            // Tuck the trailing flukes up while the body is pitching up
            // in a shallow lagoon. Extend them as soon as there is room.
            tilt=min(tilt,Math.asin(clamp((room-.68)/fluke,.03,1)))
            curl=.64*(1-smoothstep(room,1.31,4.1))
            power=1.12
            if(!noseOut&&v.y>0)noseOut=impact('breach',t)
            if(noseOut&&p.y>=surface-.04&&v.y>0){
              v.y=max(.91*waterSpeed,v.y)
              change('air')
            }
          }
        }
      }else if(phase==='return'){
        const wet=smoothstep(depth,-2.3,2.9)
        v.y+=d*(-g*(1-wet)+wet*(-v.y*2.92+3.45))
        v.x=damp(v.x,-sin(state.yaw)*rate*surge,wet*1.54,d)
        v.z=damp(v.z,-cos(state.yaw)*rate*surge,wet*1.54,d)
        const gap=p.y-world.floor(p.x,p.z)
        tilt=max(-1.21,atan2(v.y,max(3,hypot(v.x,v.z))))*smoothstep(gap,.91,4.1)
        power=.24+wet*.71
        curl=.47*(1-wet)
        flare=-wet*.39
        if(elapsed>1.26||depth>1&&(gap<1.89||v.y>0))change('swim')
      }else{
        const descent=rise<0&&p.y-world.floor(p.x,p.z)<form.space+1.74
        const forward=descent&&!lateral&&!surge?.87:surge
        const velocity=rate/max(1,hypot(forward,lateral,rise))
        const x=(cos(yaw)*lateral-sin(yaw)*forward*cos(pitch))*velocity
        const z=(-sin(yaw)*lateral-cos(yaw)*forward*cos(pitch))*velocity
        const up=(rise>0&&!armed?rise*smoothstep(depth,1.21,3.63):rise)+forward*sin(pitch)
        v.x=damp(v.x,x,form.thrust,d);v.z=damp(v.z,z,form.thrust,d)
        v.y=damp(v.y,up*velocity,form.thrust*1.46,d)
        state.yaw=yawTo(state.yaw,yaw-.38*lateral,3.87,d)
        tilt=clamp(.45*pitch+.55*atan2(v.y,max(2.12,hypot(v.x,v.z))),-1.13,1.14)
        const gap=p.y-world.floor(p.x,p.z)
        tilt*=smoothstep(gap,.81,3.66)
        if(tilt>0)tilt*=smoothstep(depth,.89,3.46)
        roll=-lateral*.16;power=.43+.62*min(1,v.length()/rate)
      }
      state.pitch=damp(state.pitch,tilt,phase==='lunge'||phase==='return'?12.2:6.83,d)
      state.bank=damp(state.bank,roll,5.86,d)
      state.stroke=damp(state.stroke,power,8.8,d)
      state.curl=damp(state.curl,curl,7.3,d)
      state.flare=damp(state.flare,flare,6.21,d)
      state.strokeTime+=d*(.91+1.84*min(1.51,v.length()/form.speed))*(phase==='air'?.38:1)
      p.addScaledVector(v,d)
      if(phase!=='air'||p.y<2){
        let floor=ground()
        if(world.floor(p.x,p.z)>-1.16&&phase!=='air'){
          p.x=start.x;p.z=start.z;v.x=v.z=0
          floor=ground()
        }
        // If the end of the animal would brush a ridge while pitching,
        // flatten the pose before moving the entire torso vertically.
        if(p.y<floor&&abs(state.pitch)>.015){
          const span=state.pitch>0?fluke:nose
          const flatter=max(0,abs(state.pitch)-(floor-p.y)/(span*max(.46,cos(state.pitch))))
          const original=state.pitch
          state.pitch=Math.sign(original)*flatter
          const level=ground()
          if(level>floor)state.pitch=original
          else floor=level
        }
        // Some colonies end in near-vertical walls. Brake and climb along
        // them instead of letting a fin probe teleport the whole animal
        // over a discontinuity, or push it up onto the beach.
        if(phase==='swim'&&floor>min(-.29,start.y+d*5.6)){
          const x=p.x,z=p.z
          p.x=start.x;p.z=start.z
          const prior=ground()
          if(prior<floor){
            v.x=v.z=0
            if(p.y<-.39)v.y=max(v.y,min(2.4,(floor-p.y)*3+.9))
            floor=prior
          }else{p.x=x;p.z=z}
        }
        if(p.y<floor){p.y=floor;v.y=max(0,v.y)}
      }
      if(phase==='swim'&&p.y>surface-.42&&v.y>=0){
        p.y=max(world.floor(p.x,p.z)+form.space,damp(p.y,surface-.42,17,d));v.y=0
      }
      if(v.lengthSq()<1e-6)v.setScalar(0)
      state.air=smoothstep(p.y,-1.9,1.35)
      framing=damp(framing,jumping?1:phase==='return'?.62:0,jumping?3.61:1.94,d)
      surfacing=damp(surfacing,phase==='swim'||phase==='gather'?0:1,9,d)
    }
    return true
  }
  function camera(cam,aspect,{chase,yaw,pitch,zoom,dt}){
    if(avatar.form.id!=='whale'||!state.manual)return false
    const h=state.yaw,c=cos(h),s=sin(h),tilt=state.pitch
    const fov=(degrees,minAspect)=>min(116,360/PI*Math.atan(Math.tan(degrees*PI/360)*max(1,minAspect/aspect)/zoom))
    if(!chase){
      const follow=smoothstep(framing,.024,.62)
      const front=1.65+1.36*smoothstep(tilt-pitch,.15,.84)*(1-follow)
      const ahead=front*cos(tilt)-.69*sin(tilt)
      cam.position.set(-s*ahead,front*sin(tilt)+.69*cos(tilt),-c*ahead).add(p)
      cam.position.y=max(cam.position.y,world.floor(cam.position.x,cam.position.z)+.17)
      const looking=clamp(lerp(pitch,tilt*.81,follow)-.078,-1.36,1.33)
      cam.rotation.set(looking,yaw+angle(yaw,h)*follow,reduce?0:state.bank*.21,'YXZ')
      cam.fov=fov(86,.85);cam.near=.017
    }else{
      const air=state.air,frame=framing*(reduce?.53:1)
      const side=-.95-.64*frame
      const radius=(reduce?9.08:7.09+frame*1.26)*(1+.12*max(0,1-aspect))
      const elevation=clamp(.193-pitch*(1-frame)*.47,-.33,.87)
      const b=radius*cos(elevation)
      off.set(sin(h+side)*b,sin(elevation)*radius,cos(h+side)*b)
      cam.position.copy(p).add(off)
      // A low sideline catches the broken reflection before re-entry.
      cam.position.y-=air*p.y*(reduce?.51:.777)
      // While skimming the surface the whale must stay on the visible
      // side of the interface. Rise with an actual breach only.
      cam.position.y=lerp(min(-.4,cam.position.y),cam.position.y,surfacing)
      const lead=.36+.26*frame
      aim.set(-s*lead,.33+frame*.12-air*p.y*.147,-c*lead).add(p)
      // Keep the surface in view until both wings of the returning splash
      // have unfolded. The eye lens instead follows the head immediately.
      const hold=smoothstep(after,0,.39)*(1-smoothstep(after,.72,1.18))
      if(hold){
        cam.position.y=lerp(cam.position.y,max(cam.position.y,1.24),hold)
        aim.lerp(contact,hold)
      }
      cam.position.y=max(cam.position.y,world.floor(cam.position.x,cam.position.z)+.22)
      cam.lookAt(aim)
      cam.fov=fov(51.75+frame*3.95,1.19);cam.near=.033
    }
    return true
  }
  return {reset,drive,camera,get active(){return phase!=='swim'},get state(){return state}}
}
