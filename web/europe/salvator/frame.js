import * as T from 'three'
import geometry from './model.json'
import sheets from './regions.json'
import {workshop,line} from '../inside/stone.js'

export const G=geometry
export const angle=G.angle*Math.PI/180
const c=Math.cos(angle),s=Math.sin(angle)
export const world=(u,d)=>[G.x-s*u-c*d,G.z+c*u-s*d]
export const local=(x,z)=>[c*(z-G.z)-s*(x-G.x),-c*(x-G.x)-s*(z-G.z)]
export const F=G.front,W=G.rear
export const pi=Math.PI,tau=pi*2
export const blend=(x,y,t)=>x+(y-x)*t
export const palette={
  plaster:0xdacfb9,stone:0xc8b9a3,light:0xe0d6c2,shade:0xb7a68c,ash:0xad9a82,trim:0xa99882,
  rose:0x9c7d69,dark:0x786452,bronze:0x625238,tarnish:0x504634,gold:0xcaa767, slate:0x5b5754,
}
export {line}

// Supersede the west elevation, octagon and the two old pyramids.
// Survey ownership, roof intersections and all other 81330 triangles
// remain addressable. Prior display masks may already contain exclusions.
export function maskSalvator(meshes,header){
  const id=header.features.findIndex(f=>f[0]==='81330')
  if(id===-1)return
  for(const [kind,m] of Object.entries(meshes)){
    if((kind!=='roofs'&&!kind.startsWith('wall'))||!m.owners?.includes(id))continue
    const {indices,position:p,owners}=m
    for(let i=0;i<owners.length;i++){
      if(owners[i]!==id)continue
      const a=indices[3*i]*3,b=indices[3*i+1]*3,d=indices[3*i+2]*3
      const minX=Math.min(p[a],p[b],p[d]),maxX=Math.max(p[a],p[b],p[d])
      const low=Math.min(p[a+1],p[b+1],p[d+1]),high=Math.max(p[a+1],p[b+1],p[d+1])
      const front=maxX<221.15
      const westRoof=kind==='roofs'&&low>24&&high>29.99&&minX<231&&maxX>249&&maxX<253
      const oct=minX>252.71&&maxX<265.41&&low>=27.68&&high>=34.4
      const top=minX>276.66&&low>35.54&&high>35.69
      if(front||oct||top||westRoof){
        m.superseded??=new Uint8Array(owners.length)
        m.superseded[i]=1
      }
    }
  }
}

// The porch in the 2023 street layer shares a draw call with cafés east
// of the square. Remove only this disconnected component. Restoring an
// index on disposal also permits a second mount against the same survey.
export function unproject(prague){
  const mesh=prague.group.getObjectByName('Praha · frontage0')
  if(!mesh)return ()=>{}
  const g=mesh.geometry,old=g.index,ids=old.array,p=g.attributes.position
  const kept=[]
  for(let j=0;j<ids.length;j+=3){
    const a=ids[j],b=ids[j+1],d=ids[j+2]
    const x=(p.getX(a)+p.getX(b)+p.getX(d))/3,z=(p.getZ(a)+p.getZ(b)+p.getZ(d))/3
    if(x>198&&x<223&&z>24&&z<54)continue
    kept.push(a,b,d)
  }
  g.setIndex(new T.BufferAttribute(new ids.constructor(kept),1))
  return ()=>g.setIndex(old)
}

// All architectural surfaces are in metres. Supplied p(u,v) coordinates
// are bottom to top. Detail patches have their own normalized UV bounds.
export function joints(materials,title){
  const k=workshop(materials,'Salvátor · '+title)
  const box=(x,y,d,w,h,z,t=palette.plaster,r=0)=>k.box('plain',x,y,d,w,h,z,t,r)
  const rib=(pts,r,t=palette.stone,n=7)=>k.rib('plain',pts,r,t,n)
  const lathe=(x,z,profile,t=palette.stone,n=12,phase=0,flat=false)=>k.lathe('plain',x,z,profile,n,t,phase,flat)
  const grid=(key,w,h,p,t=0xffffff)=>{
    const [a,b,l,m]=sheets[key]
    k.grid('sculpted',w,h,(u,v)=>{
      const [x,y,z,i=u,j=v,g=1]=p(u,v)
      return [x,y,z,a+l*i,b+m*j,g]
    },t)
  }
  const picture=(key,x,y,z,w,h,t,mirror=false)=>grid(key,1,1,(u,v)=>[
    x+w*(u-.5),y+h*v,z,mirror?1-u:u,v],t)
  const quad=(a,b,c,d,t=palette.stone)=>k.quad('plain',a,b,c,d,t)
  const points=(p,q,n)=>line(n,s=>p.map((x,i)=>blend(x,q[i],s)))
  // Sweep a straight cornice or a convex pilaster plinth. Each course
  // is an actual step in the projection, including the shadow reveals.
  function course(x,d,z,w,profile){
    for(let i=1;i<profile.length;i++){
      const [a,off,t]=profile[i-1],[b,l]=profile[i]
      const pt=(s,y,q)=>[x+s*(w/2+q),y,d+q]
      const A=pt(-1,a,off),B=pt(1,a,off),C=pt(1,b,l),D=pt(-1,b,l)
      quad(A,B,C,D,t)
      for(const [p,r] of [[A,D],[B,C]])quad(p,r,[r[0],b,d-z],[p[0],a,d-z],t)
    }
  }
  return {k,box,rib,lathe,grid,picture,quad,points,course,done:k.finish}
}
