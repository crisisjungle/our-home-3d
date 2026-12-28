import {islands,water} from './sky-ocean.js'
import {flowShader} from './cloud-wake.js'
export const vertex=`
uniform mat4 unproject;
uniform mat4 cameraMatrix;
varying vec3 ray;
varying vec2 coord;
void main(){
  coord=uv;
  ray=mat3(cameraMatrix)*(unproject * vec4(position.xy,1.,1.)).xyz;
  gl_Position=vec4(position.xy,1.,1.);
}`

const common=`
precision highp sampler3D;
uniform sampler3D grain;
uniform vec3 sunDir;
uniform vec3 lightMix;
uniform float seconds;
varying vec3 ray;
varying vec2 coord;
uniform sampler3D shape;
uniform vec3 volumeOrigin,volumeScale;
vec4 field(vec3 p){
  return texture(shape,volumeOrigin+p*volumeScale);
}
vec3 breezeOffset(){
  return vec3(42.*sin(.048*seconds),0.,25.*sin(.041*seconds));
}
float litWater(vec3 p){
  vec4 lightRay=field(p+breezeOffset()+sunDir*((-180.-p.y)/max(.12,sunDir.y)));
  return smoothstep(.08,.95,mix(lightRay.g,lightRay.b,lightMix.y));
}
float satur(float x){return clamp(x,0.,1.);}
float puff(vec3 q){return texture(grain,q).r;}
vec3 mist(vec3 v){
  float sun=max(0.,dot(v,sunDir));
  float halo=pow(sun,7.);
  return mix(vec3(.64,.83,1.04)+halo*.38,
    vec3(1.05,.52,.30)+vec3(1.,.67,.21)*halo,lightMix.y);
}
`
const fogBlend=`
uniform sampler2D banks;
vec3 behindBanks(vec2 coord,vec3 sky){
  vec2 dx=vec2(.85,0.)/vec2(textureSize(banks,0));
  vec2 dy=vec2(0.,.85)/vec2(textureSize(banks,0));
  // Radiance is square-root encoded in the 8-bit target.
  vec4 fog=texture2D(banks,coord)*.36+.16*(texture2D(banks,coord+dx)+
      texture2D(banks,coord-dx)+texture2D(banks,coord+dy)+texture2D(banks,coord-dy));
  return sky*(1.-fog.a)+fog.rgb*fog.rgb*2.56;
}
`
export const landShader=common+fogBlend+islands
export const wisps=common+fogBlend+water+`
void main(){
  vec3 v=normalize(ray);
  float h=max(0.,v.y);
  float sunset=lightMix.y;
  float sun=clamp(dot(v,sunDir),0.,1.);
  vec3 sky=mix(mist(v),mix(vec3(.015,.128,.492),vec3(.038,.032,.173),sunset),1.-exp(-7.3*h));
  sky+=mix(vec3(.0,.216,.24),vec3(.215,.074,.226),sunset)*exp(-abs(h-.31)*3.2);
  vec3 low=mix(vec3(.048,.217,.484),vec3(.24,.137,.24),sunset);
  sky=mix(sky,low,smoothstep(.01,.73,-v.y));
  sky+=mix(vec3(.68,.57,.34),vec3(1.26,.62,.21),sunset)*pow(sun,62.);
  sky+=vec3(3.8,2.97,1.81)*smoothstep(.99915,.99959,sun);
  vec2 p=v.xz/(.19+h);
  vec3 u=vec3(p*vec2(.143,.277),.12);
  u.x+=seconds*.00094;
  float warp=puff(u*.33);
  u.y+=warp*.18;
  float cirrus=.46*puff(u)+.3*puff(u*2.3)+.18*puff(u*5.7)+.06*puff(u*13.4);
  float spread=smoothstep(.545,.78,cirrus)*smoothstep(.04,.25,h);
  sky=mix(sky,mix(vec3(1.04,1.18,1.32),vec3(1.38,.65,.34),sunset),spread*.52);
  vec3 trail=vec3(p*vec2(.11,.47),.117+warp*.154);
  trail.y+=.45*trail.x+.145*warp;
  trail.x-=seconds*.0014;
  float veil=.59*puff(trail)+.29*puff(2.38*trail)+.12*puff(4.71*trail.yxz);
  sky=mix(sky,mix(vec3(.87,1.03,1.23),vec3(1.39,.75,.55),sunset),
     .119*smoothstep(.49,.77,veil)*smoothstep(.13,.73,h));
  #ifdef SEA
  if(v.y<0.)sky=ocean(v,mix(sky,mist(v),smoothstep(0.,.10,-v.y)));
  #endif
  gl_FragColor=vec4(behindBanks(coord,sky),1.);
  #include <colorspace_fragment>
}
`

export const clouds=common+flowShader+`
uniform vec3 craft;
float drift(vec3 p){
  return .54*puff(p*.00195)+.29*puff(p.zxy*.00576)+.17*puff(p.yzx*.0167);
}
void main(){
  vec3 v=normalize(ray);
  float dusk=lightMix.y;
  float sun=satur(dot(v,sunDir));
  vec3 tint=mist(v);
  vec3 glow=mix(vec3(1.69,1.16,.65),vec3(2.28,.720,.16),dusk);
  vec3 shade=mix(vec3(.047,.106,.278),vec3(.053,.032,.164),dusk);
  vec3 sky=mix(vec3(.035,.144,.302),vec3(.18,.08,.233),dusk);
  float g=pow(sun,10.);
  float ceiling=1./volumeScale.y-480.;
  float nearLayer=max(0.,cameraPosition.y-ceiling)/max(.0001,-v.y);
  float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5;
  float depth=nearLayer+24.;
  vec3 wind=breezeOffset();
  vec3 outcome=vec3(0.);
  float alpha=0.;
  for(int i=0;i<116;i++){
    if(depth>4700.||alpha>.992)break;
    float dt=clamp(.010*depth,5.5,15.);
    vec3 p=cameraPosition+v*(depth+dt*jitter);
    if((p.y>=ceiling&&v.y>=0.)||(p.y<=-440.&&v.y<=0.))break;
    vec4 wake=wakeAt(p);
    vec3 q=p+wind-wake.xyz;
    vec4 sampleAir=field(q);
    float density=sampleAir.r;
    #ifdef SEA
    density*=smoothstep(-306.,-253.,q.y);
    #endif
    float jump=max(.0,.354-density)*173.;
    if(density>.27){
      #ifdef SEA
      vec3 warp=q+wind*.9;
      float erosion=mix(.42,.095,smoothstep(180.,2600.,depth));
      #else
      vec3 warp=(q+wind*.9)*.62;
      float erosion=mix(.46,.306,smoothstep(180.,2600.,depth));
      #endif
      float cloud=density+erosion*(drift(warp)-.47);
      float fog=smoothstep(.421,.602,cloud)*(1.+wake.w);
      if(fog>.004){
        float fade=(1.-smoothstep(3750.,4670.,depth))*(1.-smoothstep(103.,116.,float(i)));
        float a=1.-exp(-.056*dt*fog*fade*smoothstep(15.,62.,depth));
        vec3 offset=sunDir*21.;
        float close=field(q+offset).r;
        float nearby=mix(.64,.33,smoothstep(190.,1050.,depth));
        float micro=nearby*(cloud-density-erosion*(drift(warp+offset)-.47));
        float face=satur(.274+(density-close+micro)*5.25);
        float beam=mix(sampleAir.g,sampleAir.b,dusk);
        float ambient=sampleAir.a;
        vec3 scattering=shade*(.61+.35*ambient)+sky*(.16+.84*ambient*ambient);
        float irradiance=(.123+.996*face*face+.86*g)*(.065+.94*beam);
        float wrap=max(0.,1.-fog)*(.28+.72*face)*beam*beam;
        // Inside a bank the direct beam fades out. Light scattered back
        // from nearby droplets keeps the moving veils readable in the fog.
        float closeFog=smoothstep(.37,.687,density)*(1.-beam)*(1.-smoothstep(55.,182.,depth));
        float bounce=max(0.,.154+.16*g+.78*(cloud-density));
        scattering+=closeFog*bounce*mix(vec3(.82,1.,1.19),vec3(1.,.48,.35),dusk);
        vec3 rel=craft-p;
        float dist=dot(rel,sunDir);
        vec3 behind=rel-dist*sunDir;
        float shadeCast=exp(-dot(behind,behind)/(48.+.43*max(0.,dist)))*smoothstep(9.,20.,dist)*(1.-smoothstep(115.,251.,dist));
        scattering+=glow*(irradiance+(.34+.62*dusk)*wrap)*(1.-.78*shadeCast);
        #ifdef SEA
        scattering=mix(scattering,tint,1.-exp(-depth*.00029));
        #else
        scattering=mix(scattering,tint,1.-exp(-depth*.000182));
        #endif
        float amount=(1.-alpha)*a;
        outcome+=scattering*amount;
        alpha+=amount;
      }
    }
    #ifdef SEA
    // Narrow shafts of sunlight between the banks under the cloud deck.
    if(p.y< -154. && p.y> -405. && depth<1600.){
      float beam=mix(sampleAir.g,sampleAir.b,dusk);
      float lit=smoothstep(.48,1.,beam)*smoothstep(154.,300.,-p.y);
      float shaft=lit*.000827*(dt+jump)*(1.-alpha)*smoothstep(-405.,-320.,p.y);
      outcome+=glow*shaft*(.47+g);
    }
    #endif
    depth+=dt+jump;
  }
  gl_FragColor=vec4(sqrt(outcome)*.625,alpha);
}`
