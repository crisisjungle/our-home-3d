// Two independent factors. Static occlusion remains at night. Only the
// diffuse component arriving from windows fades as the sun goes down.
import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {occlusion} from '../prague/vitus/occlusion.js'
import stream from './indirect.bin'

export function illuminate(group){
  const bytes=unzlibSync(stream)
  const baked=occlusion(group,bytes)
  group.userData.indirect=baked
  let cursor=8
  const sets=[]
  for(const mesh of group.children){
    const m=mesh.material,key=m.name.split(' · ').at(-1)
    const g=mesh.geometry,c=g.attributes.color.array
    const opaque=key==='stone',glass=key==='tynGlass',bulb=key==='lamp'
    const controls=new Uint8Array(c.length/3)
    for(let i=0;i<c.length;i+=3){
      const ao=baked?bytes[cursor]/128:1
      const daylight=baked?bytes[cursor+1]/255:.16
      cursor+=2
      const x=g.attributes.position.array[i],y=g.attributes.position.array[i+1]
      const z=g.attributes.position.array[i+2]
      // Under the choir loft and in the tower chambers, very little daylight
      // reaches eye level. Preserve the contrast between the lower aisle and
      // the illuminated clerestory directly above it.
      const loft=x<9.17&&y<5.47,low=y<1.2
      const height=T.MathUtils.smoothstep(y,4,19)
      const wash=.62+.358*height+.461*daylight
      let factor=1
      if(opaque){
        // Exposed plaster and stone have very different visible grain.
        const light=c[i+1]/ao>.664&&c[i+2]/ao>.559
        const upper=light&&y>3.5
        controls[i/3]=upper?246:light?221:79
        const fill=upper?.165:.226
        const gain=upper?1.11:low?.796:.943
        factor=(fill/ao+1-fill)*gain*wash
      }else if(!glass&&!bulb){
        // The photos already contain the shading of the carvings. Their
        // panels only need the broader changes of light around the room.
        const floor=y<.023
        const hue=.41+.269*daylight
        factor=floor?(.191/ao+.809)*(.672+.72*daylight):
          (.694/ao+.306)*(.777+.297*daylight)
      }else factor=1/ao
      if(!glass&&!bulb){
        if(loft)factor*=.465
        if(Math.abs(z)>6.72)factor*=.885
      }
      c[i]*=factor*(opaque?.961:1)
      c[i+1]*=factor
      c[i+2]*=factor*(opaque?1.071:1)
    }
    if(opaque){
      g.setAttribute('lime',new T.BufferAttribute(controls,1,true))
      const inherit=m.onBeforeCompile
      m.onBeforeCompile=(shader,renderer)=>{
        inherit.call(m,shader,renderer)
        shader.vertexShader='attribute float lime; varying float vLime;\n'+shader.vertexShader
          .replace('#include <color_vertex>','#include <color_vertex>\nvLime=lime;')
        shader.fragmentShader='varying float vLime;\n'+shader.fragmentShader
          .replace('#include <map_fragment>','vec3 washColor=diffuseColor.rgb;\n#include <map_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,washColor,vLime);')
      }
      m.customProgramCacheKey=()=> 'tyn-plaster'
    }
    sets.push({m,glass,bulb,opaque})
  }
  const sky=new T.HemisphereLight(0xfffdfb,0xf3e7d7,2.3)
  const day=new T.DirectionalLight(0xfffaf2,.861)
  day.position.set(4.45,13.802,8.14)
  group.add(sky,day)
  return n=>{
    sky.intensity=2.388-1.562*n
    day.intensity=.782-.66*n
    for(const {m,glass,bulb,opaque}of sets){
      if(glass)m.color.setRGB(1-.918*n,1-.869*n,1-.716*n)
      else if(opaque)m.color.setRGB(1-.097*n,1-.276*n,1-.473*n)
      else if(!bulb)m.color.setRGB(1-.423*n,1-.582*n,1-.707*n)
    }
  }
}
