import {Color} from 'three'
import {frame,mix} from '../vitus/mesh.js'
import rects from './details.json'
export const M='plaster',P='image'
export const rgb=x=>new Color(x).toArray()
export const tint=(c,k)=>c.map(v=>v*k)
export const stone=rgb(0xd6c5ac),lime=rgb(0xe7d9c3),wall=rgb(0xe4d9c9),shale=rgb(0x84786c)
export const base=rgb(0xc7bbaf),white=rgb(0xf2eee5),iron=rgb(0x353335),frameGrey=rgb(0xb6aca0)
export const dark=rgb(0x302b2c),oak=rgb(0x54423b),seam=rgb(0x766656),clay=rgb(0xa34d31)
export const span=(n,fn)=>Array.from({length:n+1},(_,i)=>fn(i/n,i))
export function uv(key,u,v){
  const [x,y,w,h]=rects[key]
  return [(x+.5+u*(w-1))/2048,(y+.5+v*(h-1))/2048]
}
export function block(b,f,x,w,lo,hi,back,front,c){
  b.prism(M,f,x-w/2,x+w/2,lo,hi,back,front,c)
}
export function panel(b,f,l,r,lo,hi,d,c,nu=2,nv=2){
  b.grid(M,nu,nv,(u,v)=>f(mix(l,r,u),mix(lo,hi,v),d),null,c)
}
export function patch(b,f,key,l,r,lo,hi,d,light=1,nu=1,nv=1){
  b.grid(P,nu,nv,(u,v)=>f(mix(l,r,u),mix(lo,hi,v),d),(u,v)=>uv(key,u,1-v),light)
}
export function line(b,f,x,y,x2,y2,d,r,c,s=5){
  b.line(M,f(x,y,d),f(x2,y2,d),r,s,c)
}
export function band(b,f,l,r,outline,c){
  // Interior subdivisions on a straight, untextured moulding do not
  // affect its section. Preserve all knots on circular and clipped runs.
  let slices=Math.max(1,Math.ceil((r-l)/1.4))
  if(slices>1&&outline.every(([y,d])=>{
    const a=f(l,y,d),z=f(r,y,d)
    for(let k=1;k<slices;k++){
      const p=f(mix(l,r,k/slices),y,d)
      if(p.some((x,i)=>Math.abs(x-mix(a[i],z[i],k/slices))>1e-6))return false
    }
    return true
  }))slices=1
  b.grid(M,slices,outline.length-1,(u,v,i,j)=>{
    const [y,d]=outline[j]
    return f(mix(l,r,u),y,d)
  },null,c)
}
export function profile(b,f,path,outline,c){
  b.grid(M,path.length-1,outline.length-1,(u,v,i,j)=>{
    const [x,h]=path[i],[rise,d]=outline[j]
    return f(x,h+rise,d)
  },null,c)
}
export function mirror(x,path){
  return [...path.slice(1).reverse().map(([a,h])=>[x-a,h]),...path.map(([a,h])=>[x+a,h])]
}
// A stepped keystone or apron. Variable half-widths follow the measured
// moulding and the sides close back into the plaster.
export function taper(b,f,x,profile,depth,c){
  const corners=(u,j)=>{
    const [h,w,d]=profile[j]
    return f(x+w*(2*u-1),h,d)
  }
  const n=profile.length-1
  b.grid(M,1,n,(u,v,i,j)=>corners(u,j),null,c)
  for(const a of [-1,1]){
    b.grid(M,1,n,(u,v,i,j)=>{
      const [h,w,d]=profile[j]
      return f(x+a*w,h,mix(depth,d,u))
    },null,tint(c,.83))
  }
  for(const [h,w,d] of [profile[0],profile[n]])if(Math.abs(depth-d)>.002){
    b.face(M,f(x-w,h,depth),f(x+w,h,depth),f(x+w,h,d),f(x-w,h,d),c)
  }
}
export function recess(b,f,x,w,lo,hi,d,back,c){
  for(const a of [-1,1]){
    const u=x+a*w
    b.face(M,f(u,lo,d),f(u,hi,d),f(u,hi,back),f(u,lo,back),c)
  }
  for(const v of [lo,hi])b.face(M,f(x-w,v,d),f(x+w,v,d),f(x+w,v,back),f(x-w,v,back),c)
}
export function shell(b,f,l,r,lo,hi,openings,c,depth=0,key){
  function fill(a,e,h,t){
    if(e-a<.0001||t-h<.0001)return
    const w=Math.ceil((e-a)/.91),v=Math.ceil((t-h)/1.25)
    if(key)patch(b,f,key,a,e,h,t,depth,c,w,v)
    else panel(b,f,a,e,h,t,depth,c,w,v)
  }
  let x=l
  for(const [u,w,h,t] of openings){
    fill(x,u-w,lo,hi)
    fill(u-w,u+w,lo,h)
    fill(u-w,u+w,t,hi)
    x=u+w
  }
  fill(x,r,lo,hi)
}

// Survey frames, u to the right in each elevation and d towards the street.
// The shallow deflection on no. 33 comes from the three-view adjustment.
export const W=frame([-569.739,-73.098],[-566.819,-86.049])
export const Z=frame([-564.698,-94.327],[-557.448,-127.227])
export const E=frame([-549.232,-82.677],[-548.833,-68.709])
export function local(f,x,z){
  const a=x-f.a[0],b=z-f.a[1]
  return [a*f.dx+b*f.dz,b*f.dx-a*f.dz]
}
export const axes33=[2.9507,6.1671,9.3808,12.6273,15.8446,19.0745,22.0395,25.1181,27.7681]
export const zFace=u=>u<16.74?mix(.1805,.7754,u/16.74):
  u<28.42?mix(.7754,.6039,(u-16.74)/11.68):.6039
export const tower=(u,y,d=0)=>Z(u,y,d+zFace(u))
export const west=(u,y,d=0)=>W(u,y,d+.22+.145*u/10.49)
export const bayFace=u=>u<5.316?.612*u/5.316:u<8.606?.612:mix(.612,.076,(u-8.606)/5.368)
export const east=(u,y,d=0)=>E(u,y,d+bayFace(u))
export const shadow=rgb(0x4c413b),sand=rgb(0xc2b5a2),sand2=rgb(0xab9d8a)
export const metal=rgb(0x565254),paint=rgb(0xe5e1d6)
export function shift(f,d){
  return (x,y,z=0)=>f(x,y,z+d)
}
// The four faces of a projecting flat surround. Return at the reveals
// and a second stepped fillet catch the light at grazing angles.
export function casing(b,f,x,w,lo,hi,s=.111,d=.051,c=sand){
  const ring=(w,h,t)=>[[x-w,h],[x+w,h],[x+w,t],[x-w,t],[x-w,h]]
  const profiles=[[-.006,0],[0,d*.63],[.017,d],[s-.014,d],[s,d*.77],[s,0]]
  b.grid(M,4,profiles.length-1,(u,v,i,j)=>{
    const [q,depth]=profiles[j],a=ring(w+q,lo-q,hi+q)
    return f(...a[i],depth)
  },null,(u,v,p,i,j)=>tint(c,[.68,.80,1,1,.74,.68][j]))
}
export function windowPane(b,f,x,w,lo,hi,key,settings={}){
  const {depth=.15,trim=sand,edge=.122,level=1,bar=oak,post=.028,transom=.615,
    ledge=.1,top=.061}=settings
  if(edge)casing(b,f,x,w,lo,hi,edge,top,trim)
  recess(b,f,x,w,lo,hi,.003,-depth,tint(trim,.52))
  patch(b,f,key,x-w,x+w,lo,hi,-depth,level)
  if(post){
    block(b,f,x,post,lo,hi,-depth+.004,-depth+.039,bar)
    if(transom){
      const y=mix(lo,hi,transom)
      block(b,f,x,2*w,y-.017,y+.019,-depth+.002,-depth+.033,bar)
    }
  }
  if(ledge){
    const l=x-w-edge-.018,r=x+w+edge+.018
    band(b,f,l,r,[[lo-edge-.056,.002],[lo-edge-.027,ledge-.018],
      [lo-edge-.022,ledge],[lo-edge+.01,ledge],[lo-edge+.023,top*.64]],tint(trim,.838))
  }
}
export function crown(b,f,x,w,lo,hi,rise,key,s=.13,d=.15,back=-.23,trim=sand,level=1){
  const n=16
  const coord=(u,t=0)=>[x-(w+t)*Math.cos(u*Math.PI),hi-rise+(rise+t)*Math.sin(u*Math.PI)]
  // Masonry above the arch and the intrados follow the same profile.
  b.grid(M,n,1,(u,v)=>{const [m,h]=coord(u);return f(m,mix(h,hi,v),0)},null,trim)
  b.grid(M,n,1,(u,v)=>f(...coord(u),mix(back,d*.72,v)),null,tint(trim,.45))
  const profile=[[0,d*.72],[.016,d],[s-.016,d],[s,d*.77],[s,-.01]]
  const arc=span(n,u=>u)
  b.grid(M,n,profile.length-1,(u,v,i,j)=>f(...coord(arc[i],profile[j][0]),profile[j][1]),null,trim)
  for(const side of [-1,1]){
    block(b,f,x+side*(w+s/2),s,lo,hi-rise,-.007,d*.875,trim)
    const at=x+side*w
    b.face(M,f(at,lo,back),f(at,hi-rise,back),f(at,hi-rise,d*.72),f(at,lo,d*.72),tint(trim,.48))
  }
  b.face(M,f(x-w,lo,back),f(x+w,lo,back),f(x+w,lo,d*.72),f(x-w,lo,d*.72),tint(trim,.7))
  function surface(u,v){
    const [a,y]=coord(u)
    return [(a-x+w)/(2*w),(mix(lo,y,v)-lo)/(hi-lo)]
  }
  if(typeof key==='string'){
    b.grid(P,n,1,(u,v)=>{const [a,y]=coord(u);return f(a,mix(lo,y,v),back)},
      (u,v)=>{const [s,t]=surface(u,v);return uv(key,s,1-t)},level)
  }else if(key)b.grid(M,n,1,(u,v)=>{const [a,y]=coord(u);return f(a,mix(lo,y,v),back)},null,key)
}
export function quoin(b,f,l,r,lo,hi,c,period=.36){
  const n=Math.round((hi-lo)/period)
  for(let j=0;j<n;j++){
    const y=mix(lo,hi,j/n),t=mix(lo,hi,(j+1)/n)
    band(b,f,l,r,[[y,.016],[y+.015,.057],[t-.016,.057],[t,.016]],c)
  }
}
export function returnTo(b,f,x,p,lo,hi,c){
  const [a,z]=p
  b.face(M,f(x,lo),f(x,hi),[a,hi,z],[a,lo,z],c)
}
export function kerbstone(b,f,x,y,s=1){
  const [a,,z]=f(x,y,.12)
  b.lathe(M,a,y,z,[[-.14,.248*s],[.16,.221*s],[.54*s,.14*s],[.65*s,.093*s],[.68*s,.008]],7,sand2)
}
export function plaque(b,f,key,x,y,w,h,d=.061){
  block(b,f,x,w+.028,y-h*.5-.014,y+h*.5+.014,d-.051,d,metal)
  patch(b,f,key,x-w*.5,x+w*.5,y-h*.5,y+h*.5,d+.003)
}

// Drop only collapsed cells at the tips of fan-shaped heads and rounded
// finials. Position buffers stay untouched for the survey indices.
export function trimTips(geometry){
  const p=geometry.attributes.position
  const indices=geometry.index.array
  let n=0
  for(let j=0;j<indices.length;j+=3){
    const a=indices[j],b=indices[j+1],c=indices[j+2]
    const x=p.getX(a),y=p.getY(a),z=p.getZ(a)
    const u=p.getX(b)-x,v=p.getY(b)-y,w=p.getZ(b)-z
    const r=p.getX(c)-x,s=p.getY(c)-y,t=p.getZ(c)-z
    if((v*t-w*s)**2+(w*r-u*t)**2+(u*s-v*r)**2<=4e-16)continue
    indices[n++]=a
    indices[n++]=b
    indices[n++]=c
  }
  if(n<indices.length)geometry.setIndex(Array.from(indices.subarray(0,n)))
}
