// The 2023 street mesh is a separate, unowned overlay. Its selection
// extended 10.4 m from the opposite arcade across Celetná, capturing
// fragments of the shop and its pavement. Cut at the party wall,
// preserving the texture coordinates of the neighbouring triangles.
import {BufferAttribute} from 'three'
import {faces,local} from './frame.js'

function removeOverlap(mesh){
  const {indices,position,geometry}=mesh
  const uv=geometry.getAttribute('uv')
  const kept=[],points=[],tex=[]
  // At u = -4.1 the source retains a small, isolated tetrahedron
  // 50–78 cm above the mosaic. The triangle joining it to Celetná
  // reaches u = -7.61. The adjacent arcade starts beyond d = 6.5.
  const front=faces[3]
  const coord=i=>local(front,position[i*3],position[i*3+2])
  let removed=0,split=0
  function intersect(a,b,t){
    const i=position.length/3+points.length/3
    for(let j=0;j<3;j++)points.push(position[a*3+j]*(1-t)+position[b*3+j]*t)
    for(let j=0;j<2;j++)tex.push(Math.round(uv.array[a*2+j]*(1-t)+uv.array[b*2+j]*t))
    return i
  }
  for(let n=0;n<indices.length;n+=3){
    const a=indices[n],b=indices[n+1],c=indices[n+2]
    const x=(position[a*3]+position[b*3]+position[c*3])/3
    const z=(position[a*3+2]+position[b*3+2]+position[c*3+2])/3
    const [u,d]=local(front,x,z)
    if(u< -8.1||u>front.w+3.5||d< -1.94||d>4.6){
      kept.push(a,b,c)
      continue
    }
    const ids=[a,b,c],along=ids.map(i=>coord(i)[0])
    if(Math.max(...along)<=-7.84||Math.min(...along)>=front.w){
      kept.push(...ids)
      continue
    }
    removed++
    for(const cut of [-7.84,front.w]){
      const outside=[]
      for(let i=0;i<3;i++){
        const j=(i+1)%3
        const p=along[i]-cut,q=along[j]-cut
        if(cut<0?p<=0:p>=0)outside.push(ids[i])
        if(p*q<0)outside.push(intersect(ids[i],ids[j],p/(p-q)))
      }
      if(outside.length>=3)split++
      for(let i=2;i<outside.length;i++)kept.push(outside[0],outside[i-1],outside[i])
    }
  }
  if(!removed)return null
  const vertices=new Float32Array(position.length+points.length)
  const mapped=new Uint16Array(uv.array.length+tex.length)
  vertices.set(position)
  vertices.set(points,position.length)
  mapped.set(uv.array)
  mapped.set(tex,uv.array.length)
  mesh.position=vertices
  mesh.indices=Uint32Array.from(kept)
  geometry.setAttribute('position',new BufferAttribute(vertices,3))
  geometry.setAttribute('uv',new BufferAttribute(mapped,2,true))
  geometry.setIndex(new BufferAttribute(mesh.indices,1))
  return {removed,split}
}
export function maskStreet(fronts){
  const cuts=[]
  for(const [name,mesh]of Object.entries(fronts)){
    if(!name.startsWith('frontage')||mesh.owners)continue
    const report=removeOverlap(mesh)
    if(report)cuts.push({name,...report})
  }
  return cuts
}
