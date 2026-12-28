import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import data from './attics.bin'

// Add the fitted details before the visibility and ray indices are built,
// so the original-city switch and collision test use the same ownership.
export function relief({features}){
  const raw=unzlibSync(data),view=new DataView(raw.buffer,raw.byteOffset)
  const n=view.getUint32(0,true),count=view.getUint32(4,true)
  if(features.length!==view.getUint32(8,true))throw Error('布拉格测绘底图已变更，请重算屋面细部')
  const d=new Int16Array(raw.buffer,raw.byteOffset+12,n*5)
  const position=new Float32Array(n*3),uv=new Uint16Array(n*2)
  for(let axis=0;axis<5;axis++){
    let value=0
    for(let i=0;i<n;i++){
      value=((value+d[axis*n+i])<<16)>>16
      if(axis<3)position[3*i+axis]=value/(axis===1?100:25)
      else uv[2*i+axis-3]=value
    }
  }
  const at=12+10*n
  const owners=new Uint16Array(raw.buffer,raw.byteOffset+at,count/3).slice()
  const indices=new Uint32Array(count)
  for(let i=0,value=0;i<count;i++){
    value+=view.getInt32(at+owners.byteLength+4*i,true)
    indices[i]=value
  }
  const geometry=new T.BufferGeometry()
  geometry.userData.attachment=true
  geometry.setAttribute('position',new T.BufferAttribute(position,3))
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2,true))
  geometry.setIndex(new T.BufferAttribute(indices,1))
  return {geometry,indices,position,owners}
}
