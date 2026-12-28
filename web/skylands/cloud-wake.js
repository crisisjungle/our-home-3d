import * as T from 'three'
import {sampler} from './sky-volume.js'

// A small, local displacement volume. Each history sample represents a
// parcel of cloudy air accelerated by the hull. Keep the parcels in *world*
// metres so a turn leaves the older part of the wake behind. Rasterising the
// flow once lets the bank, valley mist and foreground veil use the same data
// without walking every segment at every step of every ray.
const nx=64,ny=36,nz=64,cell=3.5
const step=1/9,life=2.6
const {min,max,round,ceil,floor}=Math
const {smoothstep,lerp}=T.MathUtils
const scale=new T.Vector3(1/(nx*cell),1/(ny*cell),1/(nz*cell))

export const flowShader=`
uniform highp sampler3D wakeFlow;
uniform vec3 wakeMin,wakeScale;
uniform bool wakeLive;
vec4 wakeAt(vec3 p){
  if(!wakeLive)return vec4(0.);
  vec3 uv=(p-wakeMin)*wakeScale;
  if(any(greaterThan(abs(uv-.5),vec3(.5))))return vec4(0.);
  return (texture(wakeFlow,uv)*255.-128.)*vec4(.125,.125,.125,1./127.);
}
`

export function cloudWake(air){
  const data=new Uint8ClampedArray(nx*ny*nz*4),peak=new Uint8Array(nx*ny*nz)
  const texture=new T.Data3DTexture(new Uint8Array(data.buffer),nx,ny,nz)
  texture.needsUpdate=true
  texture.format=T.RGBAFormat
  texture.minFilter=texture.magFilter=T.LinearFilter
  const live={value:false},origin=new T.Vector3()
  const uniforms={wakeLive:live,wakeFlow:{value:texture},wakeMin:{value:origin},wakeScale:{value:scale}}
  const [sx,sy,sz,sa]=[0,1,2,3].map(c=>sampler(texture,c))
  function mistAt(x,y,z){
    if(!live.value)return air(x,y,z)
    const u=(x-origin.x)*scale.x,v=(y-origin.y)*scale.y,w=(z-origin.z)*scale.z
    if(u<=0||u>=1||v<=0||v>=1||w<=0||w>=1)return air(x,y,z)
    const pressure=(sa(u,v,w)*255-128)/127
    return min(1,air(x-(sx(u,v,w)*255-128)*.125,y-(sy(u,v,w)*255-128)*.125,
      z-(sz(u,v,w)*255-128)*.125)*(1+pressure))
  }
  const trail=[]
  let prev=null,elapsed=0
  function record(pos,velocity,age){
    const {x,y,z}=pos
    const dx=6*velocity.c,dz=-6*velocity.s
    const d=max(air(x,y-9,z),air(x,y,z),air(x,y+9,z),air(x-dx,y,z-dz),air(x+dx,y,z+dz))
    if(d<.012)return false
    trail.push({...pos,...velocity,age,strength:Math.sqrt(d)*min(1,velocity.speed/29)})
    return true
  }
  function stamp(a){
    const t=a.age
    const u=a.strength*(1-smoothstep(t,.22,life))
    // Air pulled along by the craft loses momentum to the background wind.
    // The centre clears first; two counter-rotating rolls draw the flanks in
    // as they expand, eventually dispersing back into undisturbed cloud.
    const drag=.225*(1-Math.exp(-t*2.45))
    const dx=a.vx*drag,dy=a.vy*drag,dz=a.vz*drag
    const px=a.x+a.wx*t+dx,py=a.y+dy,pz=a.z+a.wz*t+dz
    const x0=(px-origin.x)/cell-.5,y0=(py-origin.y)/cell-.5,z0=(pz-origin.z)/cell-.5
    const r=(18+4.3*t)/cell,h=(26+4.6*t)/cell
    const ix=1/r,iy=1/h,roll=2.9*Math.sin(t*2.1)
    const j0=max(1,ceil(y0-h)),j1=min(ny-2,floor(y0+h))
    const k0=max(1,ceil(z0-r)),k1=min(nz-2,floor(z0+r))
    for(let k=k0;k<=k1;k++){
      const z=(k-z0)*ix
      for(let j=j0;j<=j1;j++){
        const y=(j-y0)*iy,b=y*y+z*z
        if(b>=1)continue
        const span=r*Math.sqrt(1-b)
        const lo=max(1,ceil(x0-span)),hi=min(nx-2,floor(x0+span))
        for(let i=lo,n=lo+nx*(j+ny*k);i<=hi;i++,n++){
          const x=(i-x0)*ix,q=b+x*x
          const fade=u*(1-q)*(1-q),force=round(255*fade)
          if(force<=peak[n])continue
          peak[n]=force
          const shift=min(1,fade*1.96),edge=1-smoothstep(q,.09,.38)
          const spread=8.4+y*roll*3
          const p=n*4
          data[p]=128+round(8*shift*(.66*dx+x*spread))
          data[p+1]=128+round(8*shift*(.66*dy+y*4.3+(y*y-q+.14)*roll*3))
          data[p+2]=128+round(8*shift*(.66*dz+z*spread))
          data[p+3]=128+round(127*shift*(.91-1.9*edge))
        }
      }
    }
  }
  function raster(){
    live.value=trail.length>0
    if(!trail.length)return
    let X=-Infinity,Y=-Infinity,Z=-Infinity,x=Infinity,y=Infinity,z=Infinity
    for(const a of trail){
      x=min(x,a.x);y=min(y,a.y);z=min(z,a.z)
      X=max(X,a.x);Y=max(Y,a.y);Z=max(Z,a.z)
    }
    // Bias the bounds towards the current bow at boost speed, then snap
    // to world cells to avoid sliding the grid over last frame's vortices.
    const head=trail.at(-1)
    origin.set(round((.4*(x+X)+.2*head.x)/cell)-nx*.5,round((.4*(y+Y)+.2*head.y)/cell)-ny*.5,
      round((.4*(z+Z)+.2*head.z)/cell)-nz*.5).multiplyScalar(cell)
    peak.fill(0);data.fill(128)
    for(const a of trail)stamp(a)
    texture.needsUpdate=true
  }
  function clear(){
    trail.length=0;elapsed=0;prev=null;live.value=false
  }
  function tick(dt,f,emit){
    if(!f.active){clear();return false}
    const pos={x:f.x,y:f.alt+13+(f.motion?.heave||0),z:f.z}
    if(!prev||dt<=0){prev=pos;return true}
    const dx=pos.x-prev.x,dy=pos.y-prev.y,dz=pos.z-prev.z
    const speed=Math.hypot(dx,dy,dz)/dt
    // Changing worlds or joining another pilot is not a flight segment.
    if(speed>145||dt>.25){clear();prev=pos;return false}
    for(const a of trail)a.age+=dt
    while(trail.length&&trail[0].age>=life)trail.shift()
    let tip=false
    if(speed>1.4&&!f.motion?.frozen){
      const c=Math.cos(f.yaw||0),s=Math.sin(f.yaw||0)
      const wx=f.motion?.windX||0,wz=f.motion?.windZ||0
      const velocity={vx:dx/dt,vy:dy/dt,vz:dz/dt,speed,c,s,wx:wx*c+wz*s,wz:wz*c-wx*s}
      // Sample at a fixed cadence even when rendering falls below 30 Hz.
      elapsed+=dt
      while(elapsed>=step){
        elapsed-=step
        const k=elapsed/dt
        record({x:lerp(pos.x,prev.x,k),y:lerp(pos.y,prev.y,k),z:lerp(pos.z,prev.z,k)},velocity,elapsed)
      }
      // A temporary tip at render cadence prevents visible 9 m jumps at
      // 82 m/s. Only the fixed samples persist into the following frame.
      tip=elapsed>.001&&record(pos,velocity,0)
      emit(prev,pos,velocity,dt)
    }
    prev=pos
    raster()
    if(tip)trail.pop()
    return true
  }
  return {uniforms,tick,mistAt,dispose(){clear();texture.dispose()}}
}
