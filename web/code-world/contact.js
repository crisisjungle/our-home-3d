// Coordinates here are metres in the same unrotated flight frame as sail(),
// cloudWake() and waveField(). A turn must leave the spent wake behind it.
import {MathUtils} from 'three'
import {random} from '../outside-art.js'
import {jets,jetPath,sampleJet,throwLength} from '../skylands/fall-course.js'
import {spillways} from '../skylands/rock-mesas.js'
const {sin,cos,exp,abs,hypot,sqrt}=Math
const {clamp,smoothstep,lerp}=MathUtils
export const limit=5100
const rate=1/90

// Probe the jets at the height of the roof and the balloon shoulder. Water
// falls onto both even at hover. Dry gaps between curtains remain passable.
export function contacts(x,y,z,t){
  const hits=[]
  for(const o of spillways){
    if(abs(x-o.x)>o.w*.88+14||z>o.z+13||z<o.z-throwLength(o)*1.31-14)continue
    for(const [h,r] of [[5.8,5.5],[26,9.1]]){
      const dist=o.y-.047-y-h
      if(dist<0||dist>o.y+249)continue
      const u=sqrt(dist/(o.y+249))
      for(const jet of jets){
        const [a,b]=jet
        for(let across=a*o.w+.54;across<b*o.w;across+=2.3){
          const j=jetPath(o,jet,across),p=sampleJet(j,u,t)
          const dx=p[0]-x,dz=p[2]-z,k=hypot(dx,dz)/r
          if(k>=1)continue
          hits.push({x:p[0],y:p[1]-r*.34*k*k,z:p[2],dx:dx/r,dz:dz/r,
            flow:j.volume*(1-.56*k),fall:sqrt(19.62*dist),front:j.run/sqrt(2*j.drop/9.81)})
        }
      }
    }
  }
  return hits
}

export function contactSpray(touch=()=>{}){
  const rnd=random(530029),particles=[],v={x:0,y:0,z:0}
  let last=null,remain=0,spume=0,falls=0,air=0,wet=0,cloud=0,impact=0
  let nextHit=0,pulses=0
  const between=(lo,hi)=>lerp(lo,hi,rnd())
  const put=(x,y,z,vx,vy,vz,kind,size,life,seed)=>{
    if(particles.length>=limit)return
    particles.push({x,y,z,vx,vy,vz,kind,size,life,age:0,seed:seed??Math.floor(rnd()*64)})
  }
  function reset(){
    last=null;remain=spume=falls=air=wet=cloud=impact=0
    pulses=nextHit=0
    particles.length=0
  }
  function update(dt,f,atlas){
    if(!f?.active||f.hike){reset();return}
    const m=f.motion
    if(m?.frozen||dt<=0)return
    const p={x:f.x,y:f.alt+(m?.heave||0),z:f.z}
    if(!last)last=p
    v.x=(p.x-last.x)/dt;v.y=(p.y-last.y)/dt;v.z=(p.z-last.z)/dt
    const speed=hypot(v.x,v.y,v.z)
    if(speed>155||dt>.3){reset();last=p;return}
    const s=sin(f.yaw),c=cos(f.yaw),sgn=f.speed<0?-1:1
    const through=Math.min(1,abs(f.speed)/36)
    const field=atlas?.outside?.wake?.field
    const sea=f.alt-(m?.waterGap??Infinity)
    const density=atlas?.outside?.cloudAt
    const now=atlas?.outside?.cloudField?.uniforms.seconds.value??m.time
    wet=m.wet??0;cloud=0;impact=0
    // Impulse once per real touchdown. Subsequent jets are emitted by
    // distance travelled, not by the number of frames being drawn.
    spume+=Math.round((m.splash||0)*360)
    remain+=dt
    while(remain>=rate){
      remain-=rate
      const w=1-remain/dt
      const x=lerp(last.x,p.x,w),y=lerp(last.y,p.y,w),z=lerp(last.z,p.z,w)
      nextHit=Math.max(0,nextHit-rate)
      for(let j=particles.length-1;j>=0;j--){
        const a=particles[j]
        a.age+=rate
        if(a.kind===0){
          // Counter-rotating rolls, then entrainment in the local wind.
          const mix=exp(-rate*1.42)
          a.vx=lerp((m.windX*c+m.windZ*s)*.65,a.vx,mix)
          a.vz=lerp((m.windZ*c-m.windX*s)*.65,a.vz,mix)
          a.vy=(a.vy+rate*3.3*sin(a.age*4.6+a.seed))*mix
        }else if(a.kind===3){
          // A short-lived torn glyph curls back to its attachment point.
          const b=a.bind
          const vector=[x+c*b.u+s*b.w,y+b.h,z+c*b.w-s*b.u]
          const dt2=Math.max(.04,a.life-a.age)
          a.vx+=(vector[0]-a.x-a.vx*dt2)*rate*2/(dt2*dt2)
          a.vy+=(vector[1]-a.y-a.vy*dt2)*rate*2/(dt2*dt2)
          a.vz+=(vector[2]-a.z-a.vz*dt2)*rate*2/(dt2*dt2)
        }else{
          const drag=exp(-rate*(a.kind===2?.3:.69))
          a.vx*=drag;a.vz*=drag
          a.vy=a.vy*drag-9.81*rate
        }
        a.x+=rate*a.vx;a.y+=rate*a.vy;a.z+=rate*a.vz
        if(a.age>=a.life||a.y<sea+(field?.sample(a.x,a.z)??0)){
          particles[j]=particles[particles.length-1];particles.pop()
        }
      }
      // Split and launch the pressure crest on the two sides of the keel.
      // The second emitter produces the finer mist at the rim of the wake.
      spume+=rate*through*wet*560
      while(spume>=1&&Number.isFinite(sea)){
        spume--
        const side=rnd()<.5?-1:1,u=side*between(2.4,4.05),b=sgn*between(-4.4,5.7)
        const X=x+c*u+s*b,Z=z+c*b-s*u
        const power=through+Math.min(1,abs(m.vertical)/14)
        const kick=side*between(2.6,7.7)*(.53+power),carry=f.speed*between(.04,.52)
        const lift=between(1.5,7.1)*(.56+power*.65)
        put(X,sea+.15+Math.max(0,field?.sample(X,Z)??0),Z,c*kick+s*carry,lift,c*carry-s*kick,1,between(.16,.53),between(.57,1.66))
      }
      const vapour=density&&speed>1.3?Math.max(density(x,y+4,z),density(x,y+22,z)):0
      cloud=Math.max(cloud,vapour)
      if(!nextHit&&(wet>.08||vapour>.09)){
        const side=pulses++%2?1:-1,upper=vapour>.09&&pulses%4<2
        if(wet>.08)touch(side*2.83,.02,sgn*4.46,.45*wet+.23*through)
        else touch(side*(upper?5:2),upper?22:4,sgn*(upper?7.4:5),-.94*sqrt(through*vapour))
        nextHit=wet>.08?.39:.225
      }
      air+=rate*18*Math.min(speed,66)*sqrt(vapour)
      while(air>=1){
        air--
        const side=rnd()<.5?-1:1,h=between(.6,31),r=h<10?4.1:8.2
        const u=r*side,b=sgn*between(-6,2),X=x+c*u+s*b,Z=z+c*b-s*u
        const kick=side*between(4,16),lift=between(-4,4)+3*cos(h*.25)
        put(X,y+h,Z, v.x*.31+c*kick,lift+v.y*.34,v.z*.31-s*kick,0,between(.22,.78),between(.86,2.3))
        if(rnd()<.17&&particles.length<limit){
          put(X,y+h,Z,v.x*.72+c*kick*1.4,lift+v.y,v.z*.72-s*kick*1.4,3,.48,.78)
          particles.at(-1).bind={u,h,w:b}
        }
      }
      if(atlas?.id!=='cliffs')continue
      const hits=contacts(x,y,z,now-remain)
      if(hits.length){
        const strength=hits.reduce((k,h)=>k+h.flow,0)
        impact=Math.max(impact,smoothstep(strength,0,5))
        if(!nextHit){
          const q=hits[Math.floor((.24+.52*(pulses++%2))*hits.length)]
          touch(c*(q.x-x)-s*(q.z-z),q.y-y,s*(q.x-x)+c*(q.z-z),.36+.64*impact)
          nextHit=.155
        }
        falls+=Math.min(1350,strength*140)*rate
        while(falls>=1){
          falls--
          const q=hits[Math.floor(rnd()*hits.length)]
          const a=Math.atan2(q.dz,q.dx)+between(-.67,.67)
          const impulse=between(.09,.32)*q.fall
          put(q.x,q.y,q.z,v.x*.46+cos(a)*impulse,between(-.14,.19)*q.fall,
              v.z*.46+sin(a)*impulse-q.front*.55,2,between(.2,.71),between(.74,1.94))
          if(rnd()<.23&&particles.length<limit){
            put(q.x,q.y,q.z,v.x+cos(a)*impulse,impulse,v.z+sin(a)*impulse,3,.49,.76)
            particles.at(-1).bind={u:c*(q.x-x)-s*(q.z-z),h:q.y-y,w:s*(q.x-x)+c*(q.z-z)}
          }
        }
      }
    }
    last=p
  }
  return {update,particles,reset,get state(){return {wet,cloud,impact,count:particles.length}}}
}
