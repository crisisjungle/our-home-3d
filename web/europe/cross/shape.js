import * as T from 'three'
import {workshop} from '../inside/stone.js'
import regions from './regions.json'
import Model from '../../../scripts/europe/cross/model.json'

export const {origin, dims:d}=Model
export const bearing=Model.bearing*Math.PI/180
const cs=Math.cos(bearing),sn=Math.sin(bearing)
export const world=(x,z)=>[origin[0]+x*cs-z*sn,origin[2]+z*cs+x*sn]
export const local=(x,z)=>[(x-origin[0])*cs+(z-origin[2])*sn,(z-origin[2])*cs-(x-origin[0])*sn]
export const oct=(r,w,y=0)=>[[-w,y,r],[w,y,r],[r,y,w],[r,y,-w],[w,y,-r],[-w,y,-r],[-r,y,-w],[-r,y,w]]
export const inside=(x,z,r,w,offset=0)=>
  Math.max(Math.abs(x),Math.abs(z))<=r+offset&&Math.abs(x)+Math.abs(z)<=r+w+Math.SQRT2*offset
export const mix=(a,b,t)=>a.map((x,k)=>x+t*(b[k]-x))
export const quarter=(offset=0)=>Array.from({length:4},(_,i)=>new T.Matrix4().makeRotationY(offset+i*Math.PI/2))
export const lift=([x,y,z],h)=>[x,y+h,z]

export function patterns(materials,name,step=Infinity){
  const kit=workshop(materials,name)
  function photo(key,p,q,r,s,gain=1,transpose=false,tint=0xffffff){
    const [x,y,w,h]=regions[key]
    const count=(a,b)=>Math.max(1,Math.ceil(Math.hypot(a[0]-b[0],a[2]-b[2])/step))
    kit.grid('relief',Math.max(count(p,q),count(r,s)),Math.max(count(p,s),count(q,r)),(u,v)=>{
      const a=transpose?v:u,b=transpose?u:v
      return [
        ...mix(mix(p,q,u),mix(s,r,u),v),
        (x+.5+a*(w-1))/2048,1-(y+.5+(1-b)*(h-1))/1536,
        typeof gain==='number'?gain:gain(u,v)
      ]
    },tint)
  }
  function ring(foot,head,key,gain=1,n=1,transpose=false){
    for(let i=0;i<foot.length;i++){
      const j=(i+1)%foot.length
      const count=typeof n==='number'?n:n[i%2]
      for(let k=0;k<count;k++){
        const a=k/count,b=(k+1)/count
        photo(typeof key==='string'?key:key[i],mix(foot[i],foot[j],a),mix(foot[i],foot[j],b),
          mix(head[i],head[j],b),mix(head[i],head[j],a),gain,transpose)
      }
    }
  }
  function courses(rows){
    let base
    for(const [y,r,w,key='bronze',gain=1,n=1,transpose=false] of rows){
      const top=oct(r,w,y)
      if(base)ring(base,top,key,gain,n,transpose)
      base=top
    }
  }
  return {...kit,photo,ring,courses}
}
