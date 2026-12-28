// The church shares the street scene so the visitor can cross the threshold
// without switching maps. Roof shadows from the sun should not suppress the
// diffuse fill from the ten high windows behind the side arches.
import * as T from 'three'
import stone from './sanctuary.webp'
import {spacing,back} from './fittings.js'
import {churchFrame} from './raffaele.js'
export async function hallLight(night){
  const texture=await new T.TextureLoader().loadAsync(stone)
  texture.colorSpace=T.SRGBColorSpace
  texture.anisotropy=4
  const m=new T.MeshBasicMaterial({vertexColors:true,map:texture,side:T.DoubleSide})
  m.name='圣拉斐尔 · 侧窗日光与祭台烛光'
  m.onBeforeCompile=s=>{
    s.uniforms.uDusk=night
    const f=churchFrame({frame(a,b){return {a,b}}})
    const a=new T.Vector2(...f.a),dir=new T.Vector2(...f.b).sub(a).normalize()
    s.uniforms.oHall={value:a};s.uniforms.uHall={value:dir}
    s.vertexShader='attribute float surface; varying vec3 vToEye; varying vec4 vHall; uniform vec2 oHall,uHall;\n'+s.vertexShader.replace(
      '#include <begin_vertex>',`#include <begin_vertex>
      vec2 offsetXZ=position.xz-oHall;
      vec3 ray=normalize(cameraPosition-(modelMatrix*vec4(position,1.)).xyz);
      vToEye=vec3(dot(ray.xz,uHall),ray.y,dot(ray.xz,vec2(uHall.y,-uHall.x)));
      vHall=vec4(dot(offsetXZ,uHall),position.y-.438,dot(offsetXZ,vec2(uHall.y,-uHall.x)),surface);`)
    s.fragmentShader='varying vec3 vToEye; varying vec4 vHall; uniform float uDusk;\n'+s.fragmentShader
      .replace('#include <map_fragment>','')
      .replace('#include <color_fragment>',`#include <color_fragment>
      vec3 P=vHall.xyz;
      float k=floor(vHall.w+.5);
      vec3 N=normalize(cross(dFdx(P),dFdy(P)));
      float x=abs(P.x),h=P.y,d=P.z;
      float nearWindow=cos((d-3.9225)*1.746785);
      float clerestory=exp(-.126*pow(abs(h-8.9),2.));
      float nave=1.-smoothstep(3.,4.3,x);
      float choir=smoothstep(18.48,22.,d);
      float sideLamp=exp(-.45*abs(d-11.1))*smoothstep(3.2,5.81,x);
      float alt=exp(-.285*length(vec2(d-23.,x*.81)));
      float cand=alt+.56*sideLamp;
      float entry=exp(-.39*max(0.,d))*exp(-.16*x*x);
      // The unflashed view I2 shows a bright spring under the high
      // windows, with much less light in the side aisles and apse.
      // Model the adjacent two half-bays as diffuse sources. The left
      // and right contributions fade independently around the piers.
      float row=mod(d-2.124,3.597)-1.7985;
      float open=smoothstep(.08,2.174,d)*(1.-smoothstep(18.37,21.11,d));
      float crown=smoothstep(5.725,9.327,h);
      float reveal=(1.-smoothstep(.107,.94,abs(x-3.46)))*smoothstep(4.6,6.715,h);
      float direct=0.;
      for(int i=-1;i<=1;i+=2){
        vec3 v=vec3(float(i)*3.28-P.x,9.06-h,-row);
        float d2=dot(v,v);
        float lobe=max(0.,dot(N,normalize(v)));
        direct+=(.317+.849*lobe)/(1.+.206*d2);
      }
      float high=clerestory*(.667+.123*nearWindow);
      float bounce=(.056+.077*nave+.075*smoothstep(.318,5.4,h));
      float skylight=(direct+high*.692)*open*(.341+.659*nave);
      vec3 day=vec3(1.145,.787,.456)*bounce+vec3(1.339,.946,.566)*skylight;
      day+=vec3(.423,.271,.151)*crown*nave*(1.-.758*choir);
      day+=vec3(.287,.306,.371)*entry;
      day*=1.-.172*choir-.289*reveal;
      vec3 eastDay=vec3(.311,.248,.188)*exp(-.109*abs(d-23.8)-.256*abs(h-2.12));
      day+=eastDay*(.776+.224*abs(N.z))*(1.-smoothstep(3.21,4.291,x));
      day+=vec3(.247,.19,.129)*sideLamp;
      vec3 lamps=vec3(.123,.089,.046)+vec3(.583,.421,.276)*cand;
      lamps+=vec3(.183,.127,.083)*(1.-nave)*(.76+.35*nearWindow);
      vec3 ill=mix(day+lamps*.153,lamps*.846+vec3(.027,.035,.074)*nave,uDusk);
      float shape=.762+.238*dot(N,normalize(vec3(.249,.937,-.572)));
      shape*=1.-.424*exp(-1.307*abs(h-7.015))*(1.-nave);
      shape*=1.-.315*exp(-1.772*abs(d-26.64))*(1.-crown);
      shape*=.693+.307*smoothstep(.005,1.36,h+.13);
      shape*=.778+.222*smoothstep(.06,.44,abs(x-3.462)+.082);
      vec3 base=diffuseColor.rgb;
      if(k==19.||k==21.||k==23.||k==24.)base*=texture2D(map,vMapUv).rgb;
      if(k==19.)shape=mix(shape,1.,.62);
      if(k==21.)shape=1.;
      if(k==21.&&h>.363&&h<4.29&&abs(x-3.462)<.29){
        base*=vec3(1.42,1.55,1.78);
      }
      if(h<.09){
        float dist=abs(mod(d-${back}+${spacing/2},${spacing})-${spacing/2});
        float benches=(1.-smoothstep(.055,.423,dist))*smoothstep(.35,.68,x)*(1.-smoothstep(2.79,3.17,x));
        benches*=smoothstep(3.8,4.36,d)*(1.-smoothstep(16.29,16.99,d));
        shape*=1.-.513*benches;
      }
      if(k==0.||k==6.){
        float f=abs(sin(dot(P,vec3(226.,409.,157.))))-.5;
        base*=1.+.047*f*(1.-smoothstep(.007,.034,length(fwidth(P))));
      }
      if(k==24.){
        shape=1.39+.52*pow(abs(N.z),4.);
        ill+=vec3(.31,.34,.38);
      }
      if(k==23.)shape*=.847;
      if(h<1.03&&d>3.96&&d<17.02&&x>.563&&x<2.882){
        // Polished upper rails catch the strip of daylight, but the
        // oak panels below them lie in shadow from the following row.
        float ledge=smoothstep(.815,.923,h)*(.14+.86*abs(N.y));
        ill*=mix(vec3(.551,.494,.451),vec3(1.667,1.821,1.641),ledge);
        float timber=dot(base,vec3(.279,.56,.161));
        base=mix(base,timber*vec3(1.434,.926,.606),.349);
        base*=vec3(.882,1.076,1.173);
      }
      if(k==19.&&h>5.75&&d>20.16)shape*=.683;
      diffuseColor.rgb=base*ill*shape;
      // Polished stone, timber rests and pipe metal pick up the high
      // lights as the viewer moves, even in free walk.
      if(k==21.||k==24.||k==23.||k==0.){
        vec3 r=reflect(-normalize(vToEye),N);
        float dz=mod(d-2.124,3.597)-1.7985;
        vec3 l=normalize(vec3(-sign(P.x)*2.64-P.x,9.-h,-dz));
        vec3 m=normalize(vec3(2.32-P.x,7.8-h,20.44-d));
        float shine=pow(max(dot(l,r),0.),32.)*.068+pow(max(dot(m,r),0.),22.)*.024;
        diffuseColor.rgb+=shine*mix(vec3(.96,.984,1.),vec3(.46,.226,.083),uDusk)*
          (k==21.?1.:k==24.?1.128:k==23.?.69:.237);
      }
      if(k==20.)diffuseColor.rgb=base*mix(vec3(2.76,2.91,3.27),vec3(.102,.123,.236),uDusk);
      if(k==22.)diffuseColor.rgb=base*(2.91+1.47*uDusk);
      `)
  }
  m.customProgramCacheKey=()=>'san-raffaele-day-2'
  return m
}
