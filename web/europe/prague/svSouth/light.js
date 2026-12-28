import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {fingerprint} from '../../milan/fingerprint.js'
import gas from '../../lamps/gas.json'
import sky from './sky.bin'

// The city wash is attached to the survey's wall and terrain materials.
// For the replacement wall, evaluate the two emitters of each pole at
// the same MHMP locations, with the heights used in lamps/index.js.
export function emitters(walk){
 const sources=[]
 for(const [id,x,z,style,a] of gas){
   if(id<180330||id>180335||style!==3)continue
   const h=walk(x,z)+3.731+.419
   for(const arm of [-.627,.627])sources.push([x+arm*Math.cos(a),h,z+arm*Math.sin(a)])
 }
 return sources
}
export function light(x,y,z,sources){
 if(y>25)return 0
 let value=0
 for(const [u,h,d]of sources){
    const r=((x-u)**2+(y-h)**2+(z-d)**2)/(11.43**2)
    if(r<1)value+=.94*(1-r)**2/(1+8.8*r)
 }
 return Math.min(1,value)
}

export function reliefLighting(group,walk){
 const sources=emitters(walk)
 const raw=unzlibSync(sky)
 const bytes=new DataView(raw.buffer,raw.byteOffset,4).getUint32(0,true)
 const meta=JSON.parse(new TextDecoder().decode(raw.subarray(4,4+bytes)))
 const field=raw.subarray(4+bytes)
 let applied=0
 for(const {geometry:g,material}of group.children){
   const {position:p,color:c}=g.attributes
   const photo=material.name==='photo',r=meta[material.name]
   if(!r||r[0]!==fingerprint(g)||r[2]!==p.count||r[1]+r[2]>field.length){
     throw Error('Regenerate the south facade from scripts/europe/prague/svSouth/daylight.cjs')
   }
   const pool=new Float32Array(p.count)
   for(let i=0;i<p.count;i++){
     // The photographs contain their own shadows. Restrict the depth
     // correction on the relief and use full strength on the returns.
     const d=Math.min(1,Math.sqrt(field[r[1]+i]/181))
     const scale=photo?.805+.413*d:.427+.812*d
     for(let j=0;j<3;j++)c.array[3*i+j]*=scale
     pool[i]=light(p.getX(i),p.getY(i),p.getZ(i),sources)
   }
   g.setAttribute('lamplight',new T.BufferAttribute(pool,1))
   applied+=p.count
 }
 return {applied,sources:sources.length}
}
