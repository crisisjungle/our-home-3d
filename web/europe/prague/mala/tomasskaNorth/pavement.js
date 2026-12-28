import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import paving from './paving.bin'

// Retire just the 22 pale triangles clipped in pavement.py. The last
// triangle on the hotel side straddles the divide and is kept intact.
export function cutTomasskaPale(p,indices){
  const keep=[]
  for(let j=0;j<indices.length;j+=3){
    let replace=true
    for(let k=0;k<3;k++){
      const n=indices[j+k]*3
      replace&&=p[n]>-477&&p[n]<-470&&p[n+2]<-247.815
    }
    if(!replace)keep.push(indices[j],indices[j+1],indices[j+2])
  }
  if(indices.length-keep.length!==66)throw Error('Check northern pavement seam')
  return new Uint16Array(keep)
}

export function walk(b){
  const data=unzlibSync(paving)
  const p=new Float32Array(data.buffer,data.byteOffset,data.byteLength/4)
  const n=new Uint32Array(data.buffer,data.byteOffset,data.byteLength/4)
  let i=0
  for(const key of ['tCobbles','tKerb']){
    const count=n[i++]
    for(let j=0;j<count;j++){
      const points=[],uv=[]
      for(let k=0;k<3;k++){
        points.push(Array.from(p.subarray(i,i+3)))
        uv.push(Array.from(p.subarray(i+3,i+5)))
        i+=5
      }
      b.face(key,...points,null,key==='tCobbles'?.742:.792,uv)
    }
  }
  if(i!==n.length)throw Error('Incomplete Tomášská paving mesh')
}
