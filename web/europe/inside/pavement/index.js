import * as T from 'three'
import atlas from './medallions.webp'
import layout from './layout.json'
import edge from './vescovi.webp'
import strip from './vescovi.json'

// Each rectangle is a chart of the marble plane, independent of the
// viewer. Homogeneous UVs concentrate samples on the closest tesserae.
// Gradients come from XZ, outside the branches, for anisotropic filtering
// even as the viewer passes a chart boundary at grazing incidence.
const number=x=>x.toFixed(11)
const chart=({uv,rect},name,size)=>{
  const m=uv[0].flatMap((_,i)=>uv.map(row=>number(row[i]))).join(',')
  return `
    if(patchInlay( ${name}, vec2(${size.map(number).join(',')}),
                    mat3(${m}), vec4(${rect.map(number).join(',')}),
                    pos, dx, dy, sampleStone )) return sampleStone;`
}
const charts=layout.bays.map(b=>chart(b,'medallions',layout.size)).join('')
const sampling=full=>`
${full?'uniform sampler2D medallions;':''}
uniform sampler2D vescovi;

bool patchInlay(sampler2D sheet, vec2 size, mat3 chart, vec4 rect, vec3 pos, vec3 dx, vec3 dy, out vec4 stone) {
  vec3 t=chart*pos;
  if(t.z<=.0 || any(lessThan(t.xy,vec2(0.))) || any(greaterThan(t.xy,t.zz))) return false;
  vec2 uv=t.xy/t.z;
  vec3 gx=chart*dx, gy=chart*dy;
  vec2 ax=(gx.xy-gx.z*uv)*rect.zw/t.z;
  vec2 ay=(gy.xy-gy.z*uv)*rect.zw/t.z;
  vec2 coord=(rect.xy+rect.zw*uv)/size;
  vec2 scale=vec2(.77,-.77)/size;
  stone=textureGrad(sheet,vec2(coord.x,1.-coord.y),ax*scale,ay*scale);
  // Atlas has a sixteen-texel bleed. Discard distant mips whose footprints
  // could cross into an adjacent strip. Never fade across a floor joint.
  vec2 edge=min(uv,1.-uv)*rect.zw;
  vec2 span=max(abs(ax),abs(ay));
  vec2 gate=smoothstep(vec2(0.),max(vec2(4.),2.*span),edge);
  stone.a=max(0.,(255.*stone.a-1.)/254.)*gate.x*gate.y;
  return true;
}

vec4 inlaidStone(vec2 floorXZ) {
  vec3 pos=vec3(floorXZ,1.);
  vec3 dx=dFdx(pos), dy=dFdy(pos);
  vec4 sampleStone;
  ${full?charts:''}
  if(floorXZ.y>27.74 && abs(floorXZ.x-25.6)<1.58) {
    ${chart(strip,'vescovi',strip.size)}
  }
  return vec4(0.);
}
`

// The two coplanar batches meet on the same joint. A single small local
// map spans that seam. Keep the five existing atlas entries unmodified.
export async function installPavement(floor,runner){
  const loader=new T.TextureLoader()
  const [map,rim]=await Promise.all([atlas,edge].map(src=>loader.loadAsync(src)))
  for(const sheet of [map,rim]){
    sheet.colorSpace=T.SRGBColorSpace
    sheet.anisotropy=12
  }
  bind(floor,rim,map)
  bind(runner,rim)
  floor.addEventListener('dispose',()=>{map.dispose();rim.dispose()})
}

function bind(material,rim,map){
  const previous=material.onBeforeCompile
  const key=material.customProgramCacheKey()
  material.customProgramCacheKey=()=>key+'-pavement'
  material.onBeforeCompile=function(program,...args){
    previous.call(this,program,...args)
    if(map)program.uniforms.medallions={value:map}
    program.uniforms.vescovi={value:rim}
    // Preserve the existing diffuse response, meridian beam and reflected
    // light. The original repeating bump must not show through fresh stone.
    program.fragmentShader=sampling(map)+program.fragmentShader
      .replace('#include <map_fragment>',`
        vec4 realStone=inlaidStone(church.xz);
        vec4 existingStone=texture2D(map,vMapUv);
        vec3 stoneRGB=mix(existingStone.rgb,realStone.rgb,realStone.a);
        ${map?`
        // The side altars are lit from above. Calibrate the local diffuse
        // exposure against their pale tesserae, independently of the map
        // boundary, without dimming the light reflected from the vault.
        vec2 arcimboldi=abs(church.xz-vec2(25.728,-25.265));
        vec2 visconti=abs(church.xz-vec2(15.9079565,27.3633079));
        float north=(1.-smoothstep(1.47,3.94,arcimboldi.x))*(1.-smoothstep(2.,4.,arcimboldi.y));
        float south=(1.-smoothstep(1.35,3.9,visconti.x))*(1.-smoothstep(1.15,4.2,visconti.y));
        vec2 agata=abs(church.xz-vec2(54.4334,23.3979));
        float altar=(1.-smoothstep(2.05,3.95,agata.x))*(1.-smoothstep(.91,3.23,agata.y));
        vec2 carlo=abs(church.xz-vec2(54.476,-25.148));
        float grille=(1.-smoothstep(2.32,3.41,carlo.x))*(1.-smoothstep(.82,1.94,carlo.y));
        vec3 stoneExposure=vec3(1.-.765*north-.60*south-.89*grille)-vec3(.63,.66,.71)*altar;
        `:'vec3 stoneExposure=vec3(1.);'}
        diffuseColor*=vec4(stoneRGB*stoneExposure,existingStone.a);
      `)
      .replace('#include <normal_fragment_maps>',
        T.ShaderChunk.normal_fragment_maps.replace('dHdxy_fwd()',
          'mix(dHdxy_fwd(),bumpScale*vec2(dFdx(stoneRGB.r),dFdy(stoneRGB.r)),realStone.a)'))
  }
  material.needsUpdate=true
}
