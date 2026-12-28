import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import carvings from './figures.bin'

// Ten separate closed volumes traced from ground and upper-gallery
// silhouettes. The reverse is estimated. All are static in world space.
export function figures(group,material){
  const bytes=unzlibSync(carvings)
  const [nv,ni]=new Uint32Array(bytes.buffer,bytes.byteOffset,2)
  if(bytes.byteLength!==8+nv*10+ni*2||ni%3||nv>=65536)throw Error('Invalid Kinský Palace sculpture data')
  const data=new Int16Array(bytes.buffer,bytes.byteOffset+8,nv*5)
  const indices=new Uint16Array(bytes.buffer,bytes.byteOffset+8+nv*10,ni)
  const xyz=new Float32Array(nv*3),uv=new Float32Array(nv*2),shade=new Float32Array(nv*3)
  for(let i=0;i<nv;i++){
    xyz[3*i]=720+data[5*i]*.001
    xyz[3*i+1]=24+data[5*i+1]*.001
    xyz[3*i+2]=-160+data[5*i+2]*.001
    uv[2*i]=data[5*i+3]/30000
    uv[2*i+1]=1-data[5*i+4]/30000
    shade[3*i]=1.03
    shade[3*i+2]=.072
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(xyz,3))
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  geometry.setAttribute('color',new T.BufferAttribute(shade,3))
  geometry.setIndex(new T.BufferAttribute(indices,1))
  geometry.computeVertexNormals()
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Kinský · four standing figures, four seated figures and two finials'
  group.add(mesh)
}
