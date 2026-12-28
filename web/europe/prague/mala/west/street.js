import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import surface from './street.bin'

// The narrow road reaches the same surveyed edge as Letenská. Re-use
// those materials to keep the checker mosaic and road courses in phase.
export function westStreet(group){
  const raw=unzlibSync(surface)
  const data=new Float32Array(raw.buffer,raw.byteOffset,raw.length/4)
  const counts=new Uint32Array(raw.buffer,raw.byteOffset,raw.length/4)
  let n=0
  for(const key of ['lane','checker','kerb','kerbFace','paint']){
    const count=counts[n++]
    if(n+count*5>data.length)throw Error('West street count')
    if(!count)continue
    const pos=new Float32Array(count*3),uv=new Float32Array(count*2)
    for(let i=0;i<count;i++,n+=5){
      pos.set(data.subarray(n,n+3),i*3)
      uv.set(data.subarray(n+3,n+5),i*2)
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.BufferAttribute(pos,3))
    geo.setAttribute('uv',new T.BufferAttribute(uv,2))
    geo.computeVertexNormals()
    const name=key==='paint'?'pale':key
    const source=group.getObjectByName('Malá Strana · '+name)
    const mesh=new T.Mesh(geo,source.material)
    mesh.name='Malá Strana · west · '+key
    mesh.receiveShadow=true
    group.add(mesh)
  }
  if(n!==data.length)throw Error('West street length')
}
