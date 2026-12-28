import * as T from 'three'
import {gunzipSync} from 'three/addons/libs/fflate.module.js'
import mask from './materials.gz'

// Referenced to the south-west doors and the same projected plans as
// domes/streets.py. Separate paving fields prevent speculative joint lines
// from being mistaken for a centimetre-resolution orthophotograph.
export function pavers(materials,levels){
  const map=new T.DataTexture(gunzipSync(mask),2880,2176,T.RGBAFormat)
  map.minFilter=T.LinearMipmapLinearFilter
  map.magFilter=T.LinearFilter
  map.generateMipmaps=true;map.anisotropy=4
  map.needsUpdate=true
  const [fl,forum,navona]=levels.slice(1,4)
  const vec=xy=>'vec2('+xy.slice(0,2).map(x=>x.toFixed(3)).join(',')+')'
  return function add(shader,key){
    const florence=key==='pietra'
    shader.uniforms.surfaces={value:map}
    shader.uniforms.alternate={value:materials[florence?'rome':'pietra'].map}
    shader.fragmentShader='uniform sampler2D surfaces,alternate;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      vec2 zone;
      vec2 road;
      float diagonal=0.;
      bool inNavona=court.x<${forum[0].toFixed(3)};
      ${florence?`
        zone=vec2(8.)+6.*(court-${vec(fl)});
        road=court-vec2(412.,-500.);
      `:`
        if(inNavona){
          zone=vec2(1984.,8.)+6.*(court-${vec(navona)});
          road=court-vec2(667.,201.);
          vec2 center=vec2(-29.18,clamp(road.y,-86.08,119.06));
          diagonal=1.-step(13.196,length(road-center));
        }else{
          zone=vec2(8.,1088.)+6.*(court-${vec(forum)});
          road=court-vec2(847.,195.);
        }
      `}
      vec4 mixMask=texture2D(surfaces,zone/vec2(2880.,2176.));
      vec2 paved=mix(road,vec2(road.x+road.y,road.y-road.x)*.70710678,diagonal);
      float carriage=0.;
      ${florence?'':`
      if(!inNavona){
        // Piazza Venezia: radial joint lines along the two curves.
        // Rotate to the old straight road beyond the northern crossing.
        vec2 hub=road+vec2(62.333,62.815);
        vec2 turn=vec2(atan(hub.x,hub.y)*47.2,length(hub));
        vec2 straight=mat2(.904,.427,-.427,.904)*road;
        float sb=1.-smoothstep(-9.,.2,road.y);
        if(road.x< -21.){
          carriage=sb;
          if(road.y< -8.){
            vec2 alignment=road.x< -98.3?straight:turn;
            paved=mat2(.7071,.7071,-.7071,.7071)*alignment;
          }
        }
      }`}
      // 16 square blocks across the sample. The minification filter loses
      // individual joints in the distance as the real filming lens does.
      vec2 blockUV=paved/1.934;
      vec2 qs=vec2(road.x+road.y*.025,road.y-road.x*.025);
      ${florence?'if(road.x>-.4&&road.y>23.7)qs=vec2(qs.x+qs.y,qs.y-qs.x)*.707107;':''}
      vec2 slabUV=qs/5.86;
      vec3 san=texture2D(${florence?'alternate':'map'},blockUV).rgb;
      vec3 slab=texture2D(${florence?'map':'alternate'},slabUV).rgb;
      vec3 grains=texture2D(${florence?'alternate':'map'},road*.043).rgb;
      float worn=clamp(.86+grains.g*1.17,.84,1.13);
      vec3 sand=vec3(.416,.357,.287)*(.782+1.47*san.g);
      vec3 paving=slab*vec3(.974,1.016,1.092);
      paving=mix(paving,san*(.912+.19*diagonal)*mix(vec3(1.),vec3(.653,.708,.767),carriage),mixMask.r);
      paving=mix(paving,sand,mixMask.g);
      paving=mix(paving,vec3(.081,.081,.088)*(.745+slab.g*.76),mixMask.b);
      float paint=clamp((mixMask.a-.505)*2.04,0.,1.);
      paving=mix(paving,vec3(.685,.666,.573),paint);
      diffuseColor.rgb*=paving*worn*min(1.,mixMask.a*2.);
    `)
  }
}

// Take a screen-space gradient of the *filtered* stone luminance. This
// shades recessed joints only at walking height and avoids an artificial
// repeating specular grid in the aerial shots.
export function stoneEdges(shader){
  shader.fragmentShader=shader.fragmentShader.replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    vec2 dx=dFdx(court),dz=dFdy(court);
    float det=dx.x*dz.y-dx.y*dz.x;
    float groundSignal=dot(diffuseColor.rgb,vec3(.22,.59,.19));
    float h=.0055*smoothstep(.039,.243,groundSignal)+.0017*groundSignal;
    vec2 s=vec2(dFdx(h),dFdy(h));
    vec2 grad=vec2(dot(s,vec2(dz.y,-dx.y)),dot(s,vec2(-dz.x,dx.x)));
    grad*=sign(det)/max(1.e-7,abs(det));
    grad=clamp(grad,vec2(-.34),vec2(.34))*(1.-smoothstep(.02,.094,max(length(dx),length(dz))));
    normal=normalize(normal-mat3(viewMatrix)*vec3(grad.x,0.,grad.y));
  `)
}
