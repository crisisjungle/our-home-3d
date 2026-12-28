// The municipal building shells follow the outer wall line. The low
// infill hides the actual public footway behind the seven stone arches
// on the south side of Malostranské náměstí. U is metres west along
// that frontage, D is distance back from it.
import * as T from 'three'
import fit from './square.json' with {type:'json'}
import {setPier,setback,bankWalk} from './square.js'
import {frame} from '../vitus/mesh.js'

const start=[-487.83,-118.96],end=[-536.95,-126.58]
export const axis=frame(start,end)
export const faceAxis=setPier(axis)
export const station=(x,z)=>axis.dx*(x-start[0])+axis.dz*(z-start[1])
export const depth=(x,z)=>axis.dz*(x-start[0])-axis.dx*(z-start[1])
// [left jamb, right jamb, spring elevation, crown elevation] in metres.
// Source photographs U0, E2, P94 and R9, checked against the IPR strip.
export const arcades=[
  {id:77638,key:'pet',a:0,b:19.676,top:15.972,arches:fit.arch},
  {id:77562,key:'cafe',a:19.676,b:35.051,top:16.158,arches:[
    [21.226,27.331,13.497,15.147],[28.534,34.148,13.749,15.216]]},
  {id:77470,key:'key',a:35.051,b:axis.w,top:16.235,arches:[
    [36.338,42.879,13.778,15.33],[44.294,49.317,13.939,15.384]]},
]
export const arcadeBack=5.272
export const arcadePier=1.188
// The transverse exit of 272/1, measured in V0. Its far jamb meets
// the cinema return. The original survey extends the oriel to grade.
export const eastExit={u:-1.912,d0:2.762,d1:5.302,spring:13.856,crown:15.103}

// Keep roof height and the cadastral lookup for aerial navigation.
// Only pedestrian clearance is granted. The fronts of piers and the
// shop thresholds at the rear are outside this mask.
export function arcadeWalk(x,z,walk){
  if(z< -117.2&&x> -490.4){
    const step=bankWalk(x,z,walk)
    if(step!=null)return step
  }
  if(x< -538||x> -485||z< -127.3||z> -113)return null
  const u=station(x,z),d=depth(x,z)
  if(d<-.36||d>arcadeBack-.34||u>axis.w-.121||u< -1.922)return null
  if(d>=arcadePier+.254&&u>.194)return walk(x,z)
  if(d>=eastExit.d0+.208&&d<arcadeBack-.481&&u<.355)return walk(x,z)
  for(const face of arcades){
    if(u<face.a||u>face.b)continue
    if(face.arches.some(([l,r])=>u>l+.238&&u<r-.238))return walk(x,z)
  }
  return null
}

// Clip the three inner party walls in depth as well as in height. A
// height-only cut would remove the entire return beyond the shops.
// Keep owner, slot and all per-vertex attributes, including atlas UVs.
export function openArcade(meshes,header){
  const owners=new Map(arcades.map(q=>[header.features.findIndex(f=>+f[0]===q.id),q]))
  if(owners.has(-1))throw Error('Missing Mostecká arcade in the cadastral export')
  const bank=setback(meshes,header,openShell)
  return bank+openShell(meshes,owners,(x,z)=>[station(x,z),depth(x,z)],(site,tri)=>{
    if(site.id===77638){
      // Replace only the projecting facets, below the roof. The return
      // beyond the cinema and the front above the arcade keep their UVs.
      if(tri.every(t=>Math.abs(t.d)<.05&&t.u>-.013))return [t=>27.896-t.y]
      if(tri.every(t=>t.u<.055&&t.d<2.22))return [t=>27.918-t.y]
      if(tri.every(t=>t.u< -1.62&&t.d>2.16))
        return [t=>eastExit.crown+.083-t.y,t=>t.d-eastExit.d0+.016,t=>eastExit.d1+.013-t.d]
    }
    return [t=>site.top-.025-t.y,t=>t.u+.059,t=>axis.w+.034-t.u,t=>t.d+.182,t=>arcadeBack-t.d]
  })
}

// Clip registered openings before any masks are indexed. Interpolate all
// attributes on the cut so the rest of each wall keeps its own atlas.
export function openShell(meshes,owners,local,clip){
  let cuts=0
  for(const [key,mesh] of Object.entries(meshes)){
    if(!key.startsWith('wall')||!mesh.owners)continue
    const {geometry,position:p,indices,slots}=mesh
    const verts=[],changed=new Map()
    const vertex=i=>{
      const x=p[3*i],z=p[3*i+2]
      const [u,d]=local(x,z)
      return {i,u,d,y:p[3*i+1]}
    }
    function split(input,test){
      const inside=[],outside=[]
      if(!input.length)return [inside,outside]
      let a=input.at(-1),da=test(a)
      for(const b of input){
        const db=test(b)
        if(da*db<0){
          const t=da/(da-db)
          const c={i:p.length/3+verts.length,u:a.u+(b.u-a.u)*t,d:a.d+(b.d-a.d)*t,y:a.y+(b.y-a.y)*t}
          verts.push([a.i,b.i,t])
          inside.push(c)
          outside.push(c)
        }
        if(db>=0)inside.push(b)
        if(db<=0)outside.push(b)
        a=b
        da=db
      }
      return [inside,outside]
    }
    for(let i=0;i<mesh.owners.length;i++){
      const site=owners.get(mesh.owners[i])
      if(!site)continue
      const tri=[0,1,2].map(k=>vertex(indices[3*i+k]))
      const tests=clip(site,tri,key)
      if(!tests||tests.some(test=>tri.every(t=>test(t)<=0)))continue
      const kept=[],mark=verts.length
      let current=tri
      for(const test of tests){
        const [inner,outer]=split(current,test)
        if(outer.length>=3)kept.push(outer)
        current=inner
        if(current.length<3)break
      }
      if(current.length<3){verts.length=mark;continue}
      changed.set(i,kept)
    }
    if(!changed.size)continue
    let count=mesh.owners.length-changed.size
    for(const polygons of changed.values())for(const poly of polygons)count+=poly.length-2
    const index=new Uint32Array(3*count),ids=new Uint16Array(count)
    const keep=slots?new slots.constructor(count):null
    let j=0
    const put=(i,a,b,c)=>{
      index[j*3]=a;index[j*3+1]=b;index[j*3+2]=c
      if(keep)keep[j]=slots[i]
      ids[j++]=mesh.owners[i]
    }
    for(let i=0;i<mesh.owners.length;i++){
      if(!changed.has(i)){put(i,indices[3*i],indices[3*i+1],indices[3*i+2]);continue}
      for(const poly of changed.get(i))for(let k=2;k<poly.length;k++)put(i,poly[0].i,poly[k-1].i,poly[k].i)
    }
    for(const [k,attribute] of Object.entries(geometry.attributes)){
      const {array,itemSize:n,normalized}=attribute
      const v=new array.constructor(array.length+verts.length*n)
      v.set(array)
      let offset=array.length
      // Later intersections can lie on an edge created by the preceding
      // clipping plane, so interpolate from the incrementally filled array.
      for(const [a,b,t] of verts)for(let r=0;r<n;r++)v[offset++]=v[n*a+r]*(1-t)+v[n*b+r]*t
      geometry.setAttribute(k,new T.BufferAttribute(v,n,normalized))
    }
    mesh.indices=index
    mesh.owners=ids
    if(keep)mesh.slots=keep
    mesh.position=geometry.attributes.position.array
    geometry.setIndex(new T.BufferAttribute(index,1))
    cuts+=changed.size
  }
  return cuts
}
