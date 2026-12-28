import R from '@dimforge/rapier3d-compat'
import {Euler,MathUtils,Quaternion,Vector3} from 'three'

const {clamp,damp,smoothstep}=MathUtils
const step=1/90, mass=4200
const {sin,cos,tanh}=Math
const floats=[[-3.15,-5.15],[3.15,-5.15],[-3.15,5.15],[3.15,5.15]]

// A small moving reference frame. Route guidance and the swept terrain test
// own translation and yaw. The suspended body is free to pitch, bank and
// heave. Its equilibrium includes the static weight carried by the rigging.
// R.init() is shared with the apartment, but no furniture can collide here.
export function suspension(takeoff=false){
  const world=new R.World({x:0,y:0,z:0})
  world.timestep=step
  const hull=world.createRigidBody(R.RigidBodyDesc.dynamic().setCanSleep(false)
    .enabledTranslations(false,true,false).enabledRotations(true,false,true))
  world.createCollider(R.ColliderDesc.cuboid(3.5,.9,5.65).setMass(mass),hull)
  const inertia=hull.principalInertia()
  const pos=new Vector3(),q=new Quaternion(),angles=new Euler(),point=new Vector3(),force=new Vector3()
  const m={pitch:0,roll:0,heave:0,windX:0,windZ:0,ax:0,ay:0,az:0,
    gust:0,cloud:0,impact:0,splash:0,spray:0,wet:0,surge:0,vertical:0,airSpeed:0,
    release:0,releaseAge:Infinity,slack:takeoff?1:0,
    time:0,follow:0,showCanopy:true,frozen:false,waterGap:Infinity}
  let prev=null,left=0,wasWet=false,cooldown=0,stopped=false
  function readPose(){
    pos.copy(hull.translation());q.copy(hull.rotation())
    angles.setFromQuaternion(q,'XYZ')
  }
  function update(dt,f,{water=-Infinity,waves,cloudAt,frozen=false,showCanopy=true}={}){
    const {x,z,alt,yaw}=f
    const c=cos(yaw),s=sin(yaw)
    if(!prev)prev={x,z,alt,yaw,vx:0,vz:0,vy:0,balloons:f.balloons}
    m.splash=0;m.showCanopy=showCanopy;m.frozen=frozen
    m.waterGap=alt-water
    f.motion=m
    if(frozen||dt<=0)return m
    const vx=(x-prev.x)/dt,vz=(z-prev.z)/dt,vy=(alt-prev.alt)/dt
    const approach=Math.hypot(prev.vx,prev.vz)
    const k=1/Math.max(1/240,dt)
    const ax=(vx-prev.vx)*k,az=(vz-prev.vz)*k
    m.ax=damp(m.ax,clamp(c*ax-s*az,-62,62),8,dt)
    m.az=damp(m.az,clamp(s*ax+c*az,-75,75),8,dt)
    m.ay=damp(m.ay,clamp((vy-prev.vy)*k,-50,50),8,dt)
    m.vertical=damp(m.vertical,vy,12,dt)
    const change=f.balloons-prev.balloons
    m.releaseAge=change<0?0:m.releaseAge+dt
    m.release=damp(m.release,m.releaseAge<.92?1:0,m.releaseAge<.92?6:2.5,dt)
    const lag=m.follow+prev.yaw-yaw
    m.follow=clamp(Math.atan2(sin(lag),cos(lag))*Math.exp(-dt*4.4),-.24,.24)
    Object.assign(prev,{x,z,alt,yaw,vx,vz,vy,balloons:f.balloons})
    const t=m.time+=dt,u=x*.014+t*.78,v=z*.018-t*.63,w=alt*.024+t*.37
    // Only a new departure takes up slack. Joining a flight and changing
    // destinations keep the lines loaded, without a second lift-off jolt.
    if(m.slack>0){
      const slack=1-smoothstep(t,.08,.92)
      if(slack<.16&&m.slack>=.16)hull.applyImpulse(force.set(0,mass*.96,0),true)
      m.slack=slack
    }
    // Wind and updrafts live in world space. The same weather acts on the
    // canopy, detached balloons, pennants, streamers, hull and cockpit.
    const cloud=cloudAt?Math.max(cloudAt(x,alt+4,z),.84*cloudAt(x,alt+21,z)):0
    m.cloud=damp(m.cloud,clamp(cloud,0,1),6,dt)
    const gust=sin(2.61*u+1.53*v+w)*.48+cos(v*1.74-u*.79)*.32+sin(3.4*w+.43*v)*.2
    m.gust=clamp(.33+.32*gust+.6*m.cloud,0,1)
    const wx=3.6+3.1*sin(u+v*.3)+3*gust, wz=1.6+2.5*cos(v-w)+1.7*gust
    m.windX=wx*c-wz*s;m.windZ=wx*s+wz*c
    m.airSpeed=Math.hypot(vx-wx,vz-wz,vy)
    m.surge=smoothstep(m.airSpeed,9,81)
    const speed=Math.abs(f.speed)
    const bumpy=(.024+.29*m.surge+.37*m.cloud)*(.43+m.gust)
    const jolt=sin(7.9*t+.4*u)+.58*sin(12.2*t+.8*v)+.39*sin(18.3*t-w)
    const turbulence=bumpy*jolt
    const surface=1-smoothstep(m.waterGap,.7,3.9)
    const roll=(-.225*tanh(m.ax/27)-.033*f.turn-.003*m.windX+.009*sin(v)+.068*turbulence)*(1-.86*surface)
    const pitch=(.12*tanh(m.az/36)+.032*tanh(f.speed/21)+.002*m.windZ+.053*turbulence+.007*cos(u))*(1-.88*surface)
    const up=.071*sin(1.27*t)+.069*gust-.12*tanh(m.ay/14)+.67*turbulence
    m.impact*=Math.exp(-dt*4.2)
    cooldown-=dt
    if(change)hull.applyImpulse(force.set(0,mass*clamp(.39*change,-1.5,1.5),0),true)
    if(!stopped&&speed<.03&&approach>4){
      m.impact=Math.max(m.impact,Math.min(1,approach/66))
      hull.applyTorqueImpulse(force.set(-inertia.x*.54*m.impact,0,0),true)
    }
    stopped=speed<.03
    left+=Math.min(.1,dt)
    while(left>=step){
      left-=step
      readPose()
      const spin=hull.angvel(),velocity=hull.linvel()
      hull.resetForces(true);hull.resetTorques(true)
      hull.addTorque(force.set(inertia.x*(34*(pitch-angles.x)-6.4*spin.x),0,
                                  inertia.z*(29*(roll-angles.z)-5.45*spin.z)),true)
      hull.addForce(force.set(0,mass*(32*(up-pos.y)-6.35*velocity.y),0),true)
      let immersed=0
      if(surface>0)for(const [a,b] of floats){
        point.set(a,-.91,b).applyQuaternion(q).add(pos)
        const px=x+c*a+s*b,pz=z+c*b-s*a
        const wave=.054*sin(t*2.5+.18*px+.34*pz)+.39*clamp(waves?.sample(px,pz)||0,-.36,.56)
        const depth=wave-m.waterGap-point.y
        if(depth<=0)continue
        const closing=velocity.y+spin.z*point.x-spin.x*point.z
        immersed+=Math.min(.25,depth*1.2)
        // A submerged corner resists its own velocity. Opposite corners
        // have different lever arms, creating a real righting moment.
        const lift=clamp(54*depth-6*closing,0,36)
        hull.addForceAtPoint(force.set(0,mass*.25*lift,0),point,true)
      }
      if(immersed>0&&!wasWet&&cooldown<=0){
        const sink=Math.max(0,-vy,-m.vertical,-velocity.y)
        m.splash=clamp(.18+.064*sink+.004*speed,.18,1)
        m.impact=Math.max(m.impact,m.splash)
        hull.applyImpulse(force.set(0,mass*1.94*m.splash,0),true)
        cooldown=1.2
      }
      wasWet=immersed>0||wasWet&&m.waterGap<1.34
      m.wet=damp(m.wet,immersed,12,step)
      world.step()
    }
    readPose()
    m.pitch=clamp(angles.x,-.198,.198)
    m.roll=clamp(angles.z,-.328,.328)
    m.heave=clamp(pos.y,-.52,.64)
    const spray=Math.min(.76,m.wet*speed*.026)+.23*m.cloud
    m.spray=Math.max(m.splash,damp(m.spray,spray,spray>m.spray?4.1:.92,dt))
    return m
  }
  return {update,get state(){return m},dispose(){world.free()}}
}
