import {Vector3} from 'three'
import clouds from './skylight.json' with {type:'json'}

export const cloudShadow=`
uniform float harvest,july,spring;
const float clearAzimuth=${clouds.shift.toFixed(6)};
// Project both the viewing ray and the light ray to a common moving
// plane above the local flight ceiling. Account for the virtual camera
// reflected underneath the bay without reflecting the clouds twice.
vec3 cloudRay(vec3 eye,vec3 dir){
  const float ceiling=2410.;
  // At the start the sun lights the lower meadows while the cap is
  // shaded. Bounded travel avoids stretching a cloud arbitrarily far
  // around the horizon if the family leaves this window open all day.
  vec2 wind=vec2(-192.,-1200.)+vec2(-1120.*sin(seconds*.0032),419.*sin(seconds*.00283));
  vec2 hit=dir.xz*(ceiling-eye.y)+(eye.xz+wind)*dir.y;
  return normalize(vec3(hit.x,ceiling*dir.y,hit.y));
}
// Thin, high summer cloud. The visible sky and airship use the same drift.
vec3 julyRay(vec3 eye,vec3 dir){
  float y=max(.0,dir.y);
  vec2 wind=vec2(621.*sin(.0029*seconds),421.*sin(.0031*seconds));
  vec2 hit=dir.xz*(3520.-eye.y)+(eye.xz+wind)*y;
  return normalize(vec3(hit.x,4143.*y,hit.y));
}
const float julyAzimuth=.901;
vec2 julyWind(){
  return vec2(.945*sin(.00326*seconds),.38*sin(.00313*seconds));
}
float julyRow(vec2 q){
  float pair=floor(.5*q.y);
  float row=floor(.25*pair)+252.*step(8.,pair);
  vec2 uv=vec2(q.x+64.*mod(pair,4.),row);
  vec2 grid=texture2D(grain,(uv+.5)/256.).ba;
  return mix(grid.x,grid.y,mod(q.y,2.));
}
float julyShadow(vec3 point){
  vec2 x=.001*(point.xz-point.y*vec2(3.063,.447))+julyWind();
  vec2 q=clamp((x+vec2(8.4,7.83))*vec2(64.,32.)/11.52-.5,vec2(0.),vec2(63.,31.));
  float row=floor(q.y);
  float cover=mix(julyRow(vec2(q.x,row)),julyRow(vec2(q.x,min(31.,row+1.))),fract(q.y));
  // Diffuse skylight fills the open bay. Steep uplands further inland
  // lose more of that fill than the shore at the same sun visibility.
  float inland=smoothstep(.0,1.135,-x.y);
  return 1.-(.065+.572*inland)*cover;
}
// Project the sun ray to a drifting layer of broken stratus above the
// mountains. A 300–700 m wide penumbra crosses the terrain, grass, falling
// water and farm buildings continuously, even during a camera transition.
float sunlight(vec3 point){
  vec2 x=point.xz-sunDir.xz*point.y*1.14+seconds*vec2(-1.35,.68);
  vec2 uv=mat2(.77,-.63,.63,.77)*x*vec2(.0026,.00125)+vec2(46.03,29.25);
  float cloud=.61*noise(uv)+.25*noise(uv*2.28)+.14*noise(uv*4.93);
  float light=.078+.922*smoothstep(.36,.616,cloud);
  if(harvest>.001){
    vec3 ray=cloudRay(point,sunDir);
    vec2 coord=vec2(atan(ray.x,ray.z)*.159154943+clearAzimuth,
                    clamp(asin(clamp(ray.y,.0,1.))*.63661977,.007,.993));
    float shade=texture2D(grain,coord).g*2.;
    light=mix(light,.97-.68*smoothstep(.116,.919,shade),harvest);
  }
  if(july>.001){
    vec3 ray=julyRay(point,sunDir);
    vec2 coord=vec2(atan(ray.x,ray.z)*.159154943+julyAzimuth,asin(ray.y)*.63661977);
    float shade=texture2D(grain,coord).g*2.;
    light=mix(light,julyShadow(point)*(1.-.142*smoothstep(.33,.96,shade)),july);
  }
  return light;
}
vec3 incidentLight(vec3 p,float sky,float direct){
  vec3 irradiance=(vec3(.302,.363,.486)*(.82+.18*sky)+vec3(1.39,1.311,1.14)*direct*sky)*lightMix.x
      +(vec3(.178,.15,.211)+vec3(1.54,.69,.307)*direct)*lightMix.y
      +(vec3(.055,.103,.119)+vec3(.179,.133,.081)*direct)*lightMix.z;
  irradiance+=harvest*(vec3(.084,.092,.087)+vec3(.373,.27,.132)*direct*sky);
  if(july>.001){
    vec3 clear=vec3(.32,.399,.563)+vec3(2.36,2.21,2.08)*direct*sky;
    irradiance=mix(irradiance,clear,july);
  }
  if(spring>.001){
    vec3 diffuse=vec3(.908,.907,.903)*(.88+.12*sky)+vec3(.44,.385,.312)*direct;
    irradiance=mix(irradiance,diffuse,spring);
  }
  if(autumn<=0.)return irradiance;
  // The sun is occluded at the foot of the peninsula in the oblique
  // drone views. A thin warm band is still visible across the inlet.
  float horizon=smoothstep(2300.,5100.,length(p.xz));
  float farHill=horizon*smoothstep(42.,226.,p.y);
  vec3 last=vec3(.203,.152,.163)*(.91+.16*sky)
      +vec3(1.47,.64,.256)*direct*(.03+.118*sky+.81*horizon);
  float edgeLight=exp(-pow(abs((p.y-283.)/129.),2.))*farHill;
  last+=vec3(.455,.14,.054)*farHill*sky*(.32+.85*direct);
  last+=vec3(1.62,.441,.08)*edgeLight*(.093+.88*sky)*(.29+.71*direct);
  last+=vec3(.038,.032,.042)*smoothstep(198.,382.,p.y);
  last*=.67+.33*smoothstep(302.,663.,length(p.xz));
  return mix(irradiance,last,autumn);
}
`

// The rig rotates about its local origin. Sample the cloud deck in the
// terrain's north-facing frame, but shade its surfaces with the local sun.
export function craftWeather(){
  return {autumn:{value:0},harvest:{value:0},july:{value:0},spring:{value:0},overIceland:{value:false},grain:{value:null},seconds:{value:0},
    sunDir:{value:new Vector3()},craft:{value:new Vector3()}}
}
export function bindWeather(light,sky){
  light.overIceland.value=!!sky
  light.grain.value=sky?.grain.value??null
  light.autumn.value=sky?.autumn?.value??0
  light.harvest.value=sky?.harvest?.value??0
  light.july.value=sky?.july?.value??0
  light.spring.value=sky?.spring?.value??0
  if(!sky)return
  light.seconds.value=sky.seconds.value
  light.sunDir.value.copy(sky.sunDir.value)
  light.craft.value.copy(sky.craft.value)
}
export const skyRadiance=`
  uniform bool overIceland;
  uniform vec3 sunDir,craft;
  uniform sampler2D grain;
  uniform float seconds,autumn;
  float noise(vec2 q){return texture2D(grain,q/256.).r;}
  ${cloudShadow}
`
