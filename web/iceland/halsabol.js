import * as T from 'three'
import {inflateMap} from './decode.js'
import packet from './halsabol.json' with {type:'json'}

// The Hálsaból parent tile is entirely north of the waterfall survey
// and the estuary. Reuse its slot without changing the common material,
// the footpath insert, the turf banks or the raised cottage aprons.
export function halsabolMaterial(land){
  if(!land?.isShaderMaterial||!land.uniforms?.bankPhoto)return land
  const samples=inflateMap(packet.bytes)
  if(samples.length!==640*640)throw Error('Invalid Hálsaból survey')
  const bytes=new Uint8Array(samples.length*2)
  for(let i=0;i<samples.length;i++){
    bytes[2*i]=8*(samples[i]&31)
    bytes[2*i+1]=36*(samples[i]>>5)
  }
  const turf=new T.DataTexture(bytes,640,640,T.RGFormat)
  turf.minFilter=T.LinearMipmapLinearFilter
  turf.magFilter=T.LinearFilter
  turf.generateMipmaps=true
  turf.anisotropy=6
  turf.needsUpdate=true
  // Settlement attaches the lamp and yard controls after ground.build.
  const uniforms=Object.create(land.uniforms)
  uniforms.bankPhoto={value:turf}
  const material=new T.ShaderMaterial({
    defines:{...land.defines,HALSABOL_SURVEY:1},uniforms,
    vertexShader:land.vertexShader,fragmentShader:land.fragmentShader
  })
  material.addEventListener('dispose',()=>turf.dispose())
  return material
}

export const halsabolLight=`
  #ifdef HALSABOL_SURVEY
  if(en.x> -150.&&en.x<96.&&en.y>500.&&en.y<740.&&pos.y<90.&&autumn>.0){
    vec2 uv=vec2(en.x+156.,748.-en.y)/256.;
    vec2 survey=texture2D(bankPhoto,uv,-.772).rg;
    // R is local log contrast around 128, premultiplied by confidence G.
    float variation=(survey.r*255.-128.)/448.;
    float weight=survey.g*(255./252.);
    float grazing=dot(norm,normalize(cameraPosition-pos));
    float tip=1.-smoothstep(.115,.261,grazing);
    float oblique=1.-smoothstep(.282,.698,grazing);
    float range=smoothstep(47.,241.,dist);

    float grey=dot(albedo,vec3(.34,.59,.07));
    // Back off the procedural grass where measured detail resolves.
    // The near field keeps its existing surface grain and dynamic light.
    float tone=clamp(.43/max(grey,.172)-1.,-.263,.37);
    albedo*=1.+autumn*weight*(.051+(.257+.584*oblique)*range)*tone;
    float scarp=smoothstep(22.,61.,pos.y);
    float light=weight*(.085+(.202*tip+.01)*range-.107*scarp);
    float textureGain=mix(.682,1.169,range);
    float fibre=.43*grain+.117*grit+.105*jointDetail;
    float rough=(.126+.047*range)*fibre*weight;
    albedo*=exp(autumn*(variation*textureGain+light+rough));
    albedo*=1.+autumn*weight*vec3(-.008,.0,.111);
  }
  #endif
`
