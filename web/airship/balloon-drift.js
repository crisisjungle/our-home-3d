import {Euler,MathUtils,Quaternion,Vector3} from 'three'
import {anchor} from './cottage.js'
import {canopyCapacity,minLift,perBundle,tie,radius as fullRadius} from './lift.js'

const {sin,cos,exp,floor,hypot,PI}=Math
const {clamp,smoothstep}=MathUtils
const Y=new Vector3(0,1,0)
const noise=i=>{const x=sin(i*12.9898)*43758.5453;return x-floor(x)}
export const driftCapacity=canopyCapacity*2
export const tailSegments=10

// Lay out a fixed-length chain from the knot, preserving each segment's
// tangent between frames. The travelling recoil decays into a ribbon-like
// flutter. The free end lags behind in the local slipstream.
function tail(a,dt){
  const {p,v,up,wind,phase,points,n,age}=a
  const base=a.radius*tie
  points[0]=p.x-base*up.x;points[1]=p.y-base*up.y;points[2]=p.z-base*up.z
  const length=a.length/n*(a.long?1:.08+.92*smoothstep(age,.03,.61))
  const slipX=clamp((wind.x-v.x)*.098,-1.76,1.76),slipZ=clamp((wind.z-v.z)*.098,-1.76,1.76)
  const gravity=clamp(.69+.039*v.y,.31,1.3),recoil=.92*exp(-2.3*age)
  for(let j=1;j<=n;j++){
    const i=6*j,h=i-6,lag=j/n,angle=phase+age*6.2-(a.long?5.9:3.1)*lag
    const pulse=.11+lag*(.41+recoil),drag=1-exp(-(16-9*lag)*dt)
    const x=points[i+3]*(1-drag)+drag*(slipX*(.55+lag)+pulse*sin(angle))
    const y=points[i+4]*(1-drag)-drag*gravity
    const z=points[i+5]*(1-drag)+drag*(slipZ*(.55+lag)+pulse*cos(angle*1.12))
    const d=1/hypot(x,y,z)
    points[i+3]=x*d;points[i+4]=y*d;points[i+5]=z*d
    points[i]=points[h]+length*x*d;points[i+1]=points[h+1]+length*y*d;points[i+2]=points[h+2]+length*z*d
  }
}

// Spatial hash for contacts between newly free balloons, the remaining
// canopy and replacements. Cell size bounds a pair of full-height envelopes.
function contacts(){
  const cell=2.5*fullRadius
  const first=new Int32Array(32768),next=new Int32Array(driftCapacity+canopyCapacity)
  const entries=new Array(next.length)
  const hash=(i,j,k)=>(i*73856093^j*19349663^k*83492791)&(first.length-1)
  const centre=new Vector3()
  let count=0
  function put(item,x,y,z,r){
    const key=hash(floor(x/cell),floor(y/cell),floor(z/cell))
    item.cx=x;item.cy=y;item.cz=z;item.cr=r
    entries[count]=item;next[count]=first[key];first[key]=count++
  }
  return (slots,loaded,origin,attitude,velocity,drifting)=>{
    first.fill(-1);count=0
    for(let i=0;i<loaded;i++){
      const b=slots[i]
      if(b.scale<=.001)continue
      centre.set(b.px,b.py,b.pz).applyQuaternion(attitude).add(origin)
      put(b,centre.x,centre.y,centre.z,b.scale*b.size)
    }
    for(const a of drifting){
      const {p,v,radius}=a
      const I=floor(p.x/cell),J=floor(p.y/cell),K=floor(p.z/cell)
      for(let i=I-1;i<=I+1;i++)for(let j=J-1;j<=J+1;j++)for(let k=K-1;k<=K+1;k++){
        for(let n=first[hash(i,j,k)];n!==-1;n=next[n]){
          const b=entries[n],r=radius+b.cr
          const x=p.x-b.cx,y=(p.y-b.cy)*.84,z=p.z-b.cz,d2=x*x+y*y+z*z
          if(d2>=r*r||d2<1e-10)continue
          const d=Math.sqrt(d2),w=b.v ? .5 : 1,correction=w*(r/d-1)
          p.x+=x*correction;p.y+=y*correction/.84;p.z+=z*correction
          const u=b.v||velocity
          const impulse=clamp(w*((u.x-v.x)*x+(u.y-v.y)*y+(u.z-v.z)*z)/d2,0,70)
          v.x+=x*impulse;v.y+=y*impulse;v.z+=z*impulse
          if(b.v){
            b.p.x-=x*correction;b.p.y-=y*correction/.84;b.p.z-=z*correction
            u.x-=x*impulse;u.y-=y*impulse;u.z-=z*impulse
          }
        }
      }
      put(a,p.x,p.y,p.z,radius)
    }
    entries.fill(null,0,count)
  }
}

export function freeFlight(){
  const drifting=[],collide=contacts()
  const body=new Quaternion(),heading=new Quaternion(),attitude=new Quaternion(),euler=new Euler()
  const craft=new Vector3(),origin=new Vector3(),velocity=new Vector3(),wind=new Vector3()
  const q0=new Quaternion(),arm=new Vector3(),previousArm=new Vector3(),tmp=new Vector3()
  let sampled=false,interval=0
  // Capture in the previous displayed pose, before a change of course or
  // first step of descent. Neither the release wind nor the free velocities
  // is ever re-rotated with the house.
  function cut(s,serial){
    const p=new Vector3(s.px,s.py,s.pz),v=velocity.clone()
    if(interval>0){
      tmp.copy(p).applyQuaternion(q0).add(previousArm)
      tmp.sub(p.applyQuaternion(attitude)).sub(arm).multiplyScalar(-1/interval).clampLength(0,15)
      v.add(tmp)
    }else p.applyQuaternion(attitude)
    p.add(origin)
    const up=new Vector3(s.ux,s.uy,s.uz).applyQuaternion(attitude)
    const seed=serial*3371+s.index+1
    const sector=floor((Math.atan2(s.z,s.x)+PI)*1.45)
    const phase=6.283*noise(121*serial+sector)
    const spread=6.283*noise(seed+277)
    const outward=tmp.set(s.px,0,s.pz).applyQuaternion(attitude).normalize()
    const fan=outward.clone().multiplyScalar(2.9+1.92*smoothstep(hypot(s.px,s.pz),2,7))
    v.addScaledVector(outward,1.77+.76*cos(phase)+.67*sin(spread))
    v.y+=1.75+.87*sin(phase)+.48*cos(spread)
    const long=!s.below,n=long?tailSegments:5,radius=s.size*s.scale
    const length=long?3.8+2.4*noise(seed):1.05+1.43*noise(seed)
    const points=new Float64Array(6*(n+1))
    const dir=long?tmp.subVectors(origin,p).normalize():tmp.copy(up).negate()
    for(let j=0;j<=n;j++){
      const i=6*j,d=length*j/n*(long?1:.08)
      points[i]=p.x-radius*tie*up.x+d*dir.x
      points[i+1]=p.y-radius*tie*up.y+d*dir.y
      points[i+2]=p.z-radius*tie*up.z+d*dir.z
      dir.toArray(points,i+3)
    }
    const life=10+5*noise(seed+432)
    const a={p,v,up,phase,spread,radius,s,age:0,opacity:1,wind:wind.clone(),fan,
      life,fade:life-2.9,long,length,n,points}
    drifting.push(a)
    return a
  }
  function frame(dt,f,group){
    const m=f.motion||{},yaw=f.yaw||0
    interval=sampled?dt:0
    q0.copy(attitude);previousArm.copy(arm)
    heading.setFromAxisAngle(Y,yaw)
    body.setFromEuler(euler.set(m.pitch||0,0,m.roll||0)).premultiply(heading)
    attitude.multiplyQuaternions(body,group.quaternion)
    arm.fromArray(anchor).applyQuaternion(body);arm.y+=m.heave||0
    if(interval>0)tmp.copy(craft)
    craft.set(f.x||0,f.alt||0,f.z||0)
    origin.copy(craft).add(arm)
    if(interval>0&&f.x!=null&&f.z!=null){
      velocity.subVectors(craft,tmp).multiplyScalar(1/dt).clampLength(0,125)
    }else velocity.set(0,f.v||0,f.speed||0).applyQuaternion(heading)
    wind.set(m.windX??2.8,0,m.windZ??-1.3).applyQuaternion(heading)
    sampled=true
  }
  function step(dt,physics){
    if(!drifting.length)return
    if(drifting.length>driftCapacity)drifting.splice(0,drifting.length-driftCapacity)
    // Leave headroom for another full cut. Stagger retirement of the oldest
    // flights before more replacements can clear the rack.
    const reserve=canopyCapacity-minLift*perBundle
    for(let i=0;i<drifting.length+reserve-driftCapacity;i++){
      const a=drifting[i]
      if(a.age<a.fade){
        a.fade=a.age
        a.life=Math.min(a.life,a.age+.41+.26*noise(a.s.index))
      }
    }
    let n=0
    for(const a of drifting){
      const {p,v,wind,phase,spread,life}=a
      const t=a.age+=dt
      const distance=p.distanceTo(craft)
      if(t>=life||distance>=198)continue
      a.opacity=(1-smoothstep(t,a.fade,life))*(1-smoothstep(distance,128,198))
      drifting[n++]=a
      // Neighbours share a pocket of rising air for a moment. Wind shear
      // then separates the little groups by size and terminal velocity.
      const w=smoothstep(t,.26,2.5),k=.86+.42*cos(phase)+.17*w*sin(spread)
      const angle=phase+t*.83,wake=smoothstep(t,.09,1.21)
      const x=MathUtils.lerp(a.fan.x,wind.x+2.18*cos(angle)+3.1*w*cos(spread+.67*t),wake)
      const y=5.58+1.39*sin(phase)+1.97*w*sin(spread)+.53*sin(1.82*t+spread)
      const z=MathUtils.lerp(a.fan.z,wind.z+1.93*sin(angle)+2.94*w*sin(spread+.83*t),wake)
      const lateral=1-exp(-k*dt),vertical=1-exp(-1.68*dt)
      p.x+=x*dt+(v.x-x)*lateral/k;p.z+=z*dt+(v.z-z)*lateral/k
      p.y+=y*dt+(v.y-y)*vertical/1.68
      v.x+=(x-v.x)*lateral;v.z+=(z-v.z)*lateral;v.y+=(y-v.y)*vertical
      tmp.set(clamp(.032*(x-v.x),-.47,.47)+.128*sin(t*3.7+spread),1,
        clamp(.032*(z-v.z),-.47,.47)+.11*cos(t*3.2+phase))
      a.up.lerp(tmp,1-exp(-4*dt)).normalize()
    }
    drifting.length=n
    if(dt>0&&n){
      collide(physics.slots,physics.total,origin,attitude,velocity,drifting)
      for(const a of drifting)tail(a,dt)
    }
  }
  function reset(){drifting.length=0;sampled=false;interval=0}
  return {drifting,cut,frame,step,reset,craft,attitude,arm}
}
