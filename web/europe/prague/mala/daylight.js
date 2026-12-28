// Diffuse sky visibility in the arcades. StationGeometry is also used
// offline by scripts/europe/prague/mala_light.cjs. If one material is
// changed, leave its original colour intact until the next bake.
import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {fingerprint} from '../../milan/fingerprint.js'
import light from './sky.bin'

export function arcadeLight(group){
  const raw=unzlibSync(light)
  const count=new DataView(raw.buffer,raw.byteOffset).getUint32(0,true)
  const {keys,n,m,x,z,step,total}=JSON.parse(new TextDecoder().decode(raw.subarray(4,4+count)))
  const values=raw.subarray(4+count)
  if(values.length!==total+n*m)throw Error('Corrupt Malá Strana daylight')
  const md=new Map(keys.map(([name,...q])=>[name,q]))
  const missing=[]
  const lit=new Set(['streetDial','honey','ember','glassMilk'])
  const shadowed=new Set(['palaceDoor','westParts','vel','tomas','schnell','beseda','flavin','smir','glass','opal'])
  for(const mesh of group.children){
    const g=mesh.geometry,id=md.get(mesh.name),key=mesh.name.split(' · ').pop()
    if(!id||fingerprint(g)!==id[0]||g.attributes.position.count!==id[2]){
      missing.push(key);continue
    }
    if(lit.has(key))continue
    const p=g.attributes.position.array,c=g.attributes.color.array
    // Existing rectified panels retain shadow in the emulsion. Bare
    // lime plaster needs most of the geometric occlusion contribution.
    const weight=key==='vault'?.89:shadowed.has(key)?.31:key==='stern'?.386:.576
    for(let j=0;j<id[2];j++){
      const access=values[id[1]+j]/255
      const below=1-T.MathUtils.smoothstep(p[3*j+1],13.5,18.)
      const ratio=1-weight*(1-Math.pow(access,.912))*(.548+.452*below)
      c[j*3]*=ratio;c[j*3+1]*=ratio;c[j*3+2]*=ratio
    }
  }
  group.userData.daylight={matched:group.children.length-missing.length,missing,total}
  // The fine field stays on the original terrain, even across faces
  // which received a different surface course after the city survey.
  const map=new T.DataTexture(values.slice(total),n,m,T.RedFormat)
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=true
  map.needsUpdate=true
  return {light:{value:map},frame:{value:new T.Vector4(x,z,n*step,m*step)}}
}
