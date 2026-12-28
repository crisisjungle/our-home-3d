// North to south along Tomášská 26/4. Distances are metres. Positive
// depth faces the street. The break at the sixth metre in from the hotel
// is on OPL 1000262664925, not on the old municipal hip.
import {Color} from 'three'
import {frame,mix} from '../../vitus/mesh.js'
import rects from './details.json'
export const W=frame([-470.985,-268.266],[-472.519,-247.662])
export const axes=[1.441,3.542,5.916,8.991,11.075,13.237,16.774,19.001]
export const bays=[0,4.937,10.116,14.363,W.w]
export function local(x,z){
  const a=x-W.a[0],b=z-W.a[1]
  return [a*W.dx+b*W.dz,b*W.dx-a*W.dz]
}
export function setback(u,k){
  const l=bays[k],r=bays[k+1]
  const a=[0,-.0657,-.0906,.06076],c=[-.0657,.0582,.06076,0]
  return mix(a[k],c[k],(u-l)/(r-l))+(k===1?.096:0)
}
export const plane=k=>(x,y,z=0)=>W(x,y,setback(x,k)+z)
export const M='deerStone',P='deerDetail'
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
  b.grid(M,Math.max(1,Math.ceil((r-l)/1.4)),outline.length-1,(u,v,i,j)=>{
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
