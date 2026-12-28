import {MathUtils} from 'three'

const {smoothstep:smooth,clamp,lerp}=MathUtils
const {abs,hypot,exp}=Math

// Gear travel follows immersion, not a cutscene clock. The four linkages in
// capsule.fit share this stroke: pontoons, winches, fins/periscope, visor.
// A spring smooths the stroke but can reverse at *any* point.
export function amphibian(world,avatar,pilot){
  let stroke=10.2,previous=null,role=-1,wet=true,tilt=0,heel=0
  function reset(){
    previous=null;role=-1;tilt=heel=0
    world.surface.clearImpacts?.()
  }
  function track(time,dt){
    const p=pilot.position,v=pilot.velocity
    const id=avatar.index
    const close=abs(p.y)<4
    const height=world.surface.height
    const wave=close?height(p.x,p.z,time):0
    const h=p.y-wave
    // The expanded keel is ~0.36 m below the driving point. Its rounded
    // belly displaces water before the camera or the centre crosses zero.
    // A swimmer without pontoons uses its own waterline.
    const reach=id?0:.316
    const contact=h-reach
    const fresh=role!==id||previous===null
    if(fresh)wet=contact<0
    // A small dead band keeps a floating craft from sending up spray on
    // every swell. A whale handles its own head, flukes and delayed impact.
    if(!fresh&&dt>0&&avatar.form.id!=='whale'&&((wet&&contact>.045)||(!wet&&contact<-.055))){
      wet=!wet
      const speed=Math.min(18,Math.max(abs(v.y),abs(h-previous)/dt))
      if(speed>.42&&abs(h-previous)<8){
        const f=clamp(contact/(h-previous),0,1)
        world.surface.impact?.({kind:wet?'entry':'breach',x:p.x-v.x*dt*f,z:p.z-v.z*dt*f,
          vx:v.x,vz:v.z,radius:id?clamp(avatar.form.size*.22,.055,.32):.52,
          // Inclined floats push some forward momentum into the spray.
          time:time-dt*f,speed:Math.min(18,hypot(speed,(id?.36:.73)*v.x,(id?.36:.73)*v.z))})
      }
    }
    role=id;previous=h
    if(id)return
    const target=1.48*(1-smooth(h,.12,1.32))+1.69*(1-smooth(h,-.29,.68))
      +2.75*(1-smooth(h,-1.24,-.16))+4.28*(1-smooth(h,-2.84,-1.03))
    const k=fresh?1:1-exp(-dt*12.8)
    stroke=lerp(stroke,target,k)
    const water=1-smooth(abs(h),0,.54)
    const tip=water?.3*(height(p.x,p.z-.45,time)-height(p.x,p.z+.45,time)):0
    const rock=water?.55*(height(p.x+.29,p.z,time)-height(p.x-.29,p.z,time)):0
    tilt=lerp(tilt,tip+clamp(v.y*.065,-.26,.24)*(1-smooth(abs(h),2.2,6.5)),k)
    heel=lerp(heel,rock,k)
  }
  return {reset,track,get stroke(){return stroke},get tilt(){return tilt},get heel(){return heel},
    get flying(){return !avatar.index&&stroke<.14},get wet(){return wet}}
}
