// The two gate aprons interrupt the mosaic. Keep the original grade:
// every output triangle is clipped from the terrain used by the walker.
import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import photograph from './valdstejn.webp'
import paving from './valdstejn.bin'
import survey from '../../../scripts/europe/prague/valdstejn.json'

export function stripAt(x,z){
  if(x< -269||x> -226||z< -522||z> -484)return 0
  for(const [j,{border}] of survey.zones.entries()){
    let inside=false
    for(let i=0,k=border.length-1;i<border.length;k=i++){
      const [a,b]=border[i],[c,d]=border[k]
      if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside
    }
    if(inside)return j+1
  }
  return 0
}

export async function valdstejn(parent,night){
  const map=await new T.TextureLoader().loadAsync(photograph)
  map.flipY=false
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=12
  const raw=unzlibSync(paving)
  if(!raw.length||raw.length%60)throw Error('Incomplete Valdštejnská surface')
  const data=new T.InterleavedBuffer(new Float32Array(raw.buffer,raw.byteOffset,raw.length/4),5)
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
  geometry.setAttribute('uv',new T.InterleavedBufferAttribute(data,2,3))
  geometry.computeVertexNormals()
  const material=new T.MeshLambertMaterial({map,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetUnits:-5,polygonOffsetFactor:-.38})
  material.onBeforeCompile=shader=>{
    shader.uniforms.gardenNight=night
    shader.fragmentShader='uniform float gardenNight;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`
        vec2 qStone=vMapUv,centre=vec2(1.5,1.25),extent=vec2(3.,2.);
        vec2 dx=dFdx(qStone)/extent,dy=dFdy(qStone)/extent;
        // Keep the photographic footprint intact beside the geotag.
        // Continue only the central repeat along the remaining blocks.
        vec2 repeated=.5-abs(1.-2.*fract(.5*qStone+.25));
        vec3 tile=textureGrad(map,(repeated+centre)/extent,dx,dy).rgb;
        vec3 centreStones=textureGrad(map,(qStone+centre)/extent,dx,dy).rgb;
        vec2 border=1.-smoothstep(vec2(1.21,.80),vec2(1.485,.985),abs(qStone+vec2(0.,.25)));
        diffuseColor.rgb*=mix(tile,centreStones,border.x*border.y);
      `)
      .replace('#include <opaque_fragment>',`
        vec3 pavingDay=.68*outgoingLight+.238*diffuseColor.rgb;
        vec3 pavingNight=.16*outgoingLight+diffuseColor.rgb*vec3(.188,.172,.19);
        outgoingLight=mix(pavingDay,pavingNight,gardenNight);
        #include <opaque_fragment>
      `)
  }
  const mesh=new T.Mesh(geometry,material)
  mesh.name='Valdštejnská · zahradní brány'
  mesh.receiveShadow=true
  parent.add(mesh)
}
