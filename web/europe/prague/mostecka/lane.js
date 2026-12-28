// Replace the 39 lane triangles touched by the E2 apron, keeping
// 17 clipped returns. All other dates keep the old mesh and UVs.
import * as T from 'three'
import seam from './lane16.json' with {type:'json'}

export function westernLane(mesh){
  const previous=mesh.geometry
  if(previous.attributes.position.count!==seam.vertices||previous.index.count!==seam.indices)
    throw Error('Regenerate lane16.json from the current Malá Strana lane.')
  const remove=new Set(seam.cut)
  const indices=Array.from(previous.index.array).filter((_,i)=>!remove.has(Math.floor(i/3)))
  const positions=Array.from(previous.attributes.position.array)
  const uv=Array.from(previous.attributes.uv.array)
  for(const [x,y,z,u,v]of seam.fill){
    indices.push(positions.length/3)
    positions.push(x,y,z)
    uv.push(u,v)
  }
  const october=new T.BufferGeometry()
  october.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  october.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  october.setIndex(indices)
  october.computeVertexNormals()
  october.computeBoundingSphere()
  mesh.material.addEventListener('dispose',()=>{(mesh.geometry===october?previous:october).dispose()})
  return date=>{mesh.geometry=date==='e2'?october:previous}
}
