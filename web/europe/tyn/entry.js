// Staroměstské náměstí 604/14. Footpaths 1178281348, 28703289, 28703290,
// entrances 11299657513 and 315528563, in the same local AEQD grid as IPR.
import * as T from 'three'
import { buildEntry } from './entry-geometry.js'
import { pavingY } from './paving.js'
import { furniture } from './terrace.js'

export const path=[
  [725.90,-110.78],[734.596,-115.636],[739.351,-117.114],[744.241,-118.299],
  [748.269,-119.455],[750.398,-119.718],
  [753.04,-119.97],[770.35,-126.07],[771.48,-126.34],[777.11,-127.64],
]
const yaw=Math.atan(.313),cos=Math.cos(yaw),sin=Math.sin(yaw)
const ox=777.05,oz=-127.30
const along=(x,z)=>(x-ox)*cos-(z-oz)*sin
const across=(x,z)=>(x-ox)*sin+(z-oz)*cos

// The low infill on the two gables closes the mapped access route.
// Trim only those faces. Interpolate every attribute at the cut, including
// normalised atlas UVs and roof coordinates if prepareSlopes already ran.
export function openPassage(meshes,header){
  const owner=header.features.findIndex(f=>String(f[0])==='79966')
  if(owner<0)return 0
  let cuts=0
  for(const [name,mesh] of Object.entries(meshes)){
    if(!name.startsWith('wall')||!mesh.owners?.includes(owner))continue
    const {indices,owners,geometry,position:p,slots}=mesh
    const selected=new Map(),extra=[]
    for(let i=0;i<owners.length;i++){
      if(owners[i]!==owner)continue
      const tri=[indices[3*i],indices[3*i+1],indices[3*i+2]]
      const x=tri.map(n=>along(p[n*3],p[n*3+2]))
      const z=tri.map(n=>across(p[n*3],p[n*3+2]))
      const square=x.every(d=>d> -30.01&&d< -29.48)
      const court=x.every(d=>d> -8.92&&d< -8.48)&&z.every(d=>d> -5.16&&d<5.76)
      if(!square&&!court)continue
      const top=square?13.326:11.842
      if(tri.every(n=>p[n*3+1]>=top))continue
      const clipped=[]
      for(let j=0;j<3;j++){
        const a=tri[j],b=tri[(j+1)%3],ya=p[3*a+1],yb=p[3*b+1]
        if(ya>=top)clipped.push(a)
        if((ya<top)!==(yb<top)){
          clipped.push(p.length/3+extra.length)
          extra.push([a,b,(top-ya)/(yb-ya)])
        }
      }
      selected.set(i,clipped)
    }
    if(!selected.size)continue
    let count=owners.length-selected.size
    for(const poly of selected.values())count+=Math.max(0,poly.length-2)
    const ind=new Uint32Array(3*count),ids=new Uint16Array(count)
    const kept=slots?new slots.constructor(count):null
    let j=0
    function put(i,a,b,c){
      ind[j*3]=a;ind[j*3+1]=b;ind[j*3+2]=c
      ids[j]=owners[i]
      if(kept)kept[j]=slots[i]
      j++
    }
    for(let i=0;i<owners.length;i++){
      const clip=selected.get(i)
      if(clip){
        for(let k=2;k<clip.length;k++)put(i,clip[0],clip[k-1],clip[k])
      }else put(i,indices[i*3],indices[i*3+1],indices[i*3+2])
    }
    for(const [key,attribute] of Object.entries(geometry.attributes)){
      const {array,itemSize:n,normalized}=attribute
      const values=new array.constructor(array.length+extra.length*n)
      values.set(array)
      let offset=array.length
      for(const [a,b,t] of extra)for(let k=0;k<n;k++){
        values[offset++]=array[n*a+k]*(1-t)+array[n*b+k]*t
      }
      geometry.setAttribute(key,new T.BufferAttribute(values,n,normalized))
    }
    mesh.position=geometry.attributes.position.array
    mesh.indices=ind;mesh.owners=ids
    if(kept)mesh.slots=kept
    geometry.setIndex(new T.BufferAttribute(ind,1))
    cuts+=selected.size
  }
  return cuts
}

// Three 17 cm rises and 32 cm treads, then the raised stone threshold.
// The centreline drifts north through the school and returns to the axis
// of the church in the small open courtyard.
export function obstacle(x,z){
  if(x<733||x>779||z< -136||z> -105)return false
  return furniture(along(x,z),across(x,z))
}
export function approach(x,z){
  if(x<744||x>778||z< -133||z> -112)return null
  const d=along(x,z),u=across(x,z)
  if(d< -32.1||d> -.476||furniture(d,u))return null
  if(d< -28.88&&Math.abs(u+1.3575)>=1.484)return null
  if(d< -25.03&&d>= -28.88&&(u< -2.51||u>1.61))return null
  if(d>= -25.03&&d< -6.71&&Math.abs(u+.177+(d+25.103)*.03555)>.925)return null
  if(d< -6.71)return pavingY(d,u)
  if(u< -1.777-(d+6.74)*.094||u>2.18)return null
  const width=Math.abs(u+.087)
  if(d>= -1.76&&width>1.358)return null
  if(d>= -.535)return width<.804?8.65:null
  if(d>= -2.456&&width<1.62){
    return 8.10+.17*Math.min(3,Math.floor((d+2.456)/.32)+1)
  }
  return pavingY(d,u)
}

export async function passage(ground){
  const model=await buildEntry(ground)
  model.group.position.set(ox,0,oz)
  model.group.rotation.y=yaw
  model.group.updateMatrixWorld(true)
  return {...model,approach,obstacle,height(x,z){
    return x<729||x>782||z< -145||z> -107 ? 0 : model.height(along(x,z),across(x,z))
  }}
}
