import {type} from './letters.js'
import {stepWave} from './footsteps.js'

// The apartment and the landscape use very different depth ranges. Preserve
// the outer depth before clearDepth, and use the lens that drew each pixel.
export const depthGLSL=/*glsl*/`
#include <packing>
uniform sampler2D nearDepth,farDepth;
uniform vec4 range;
uniform bool layered;
float distanceZ(float d,vec2 planes){
  return planes.x/((1.-d)+d*(planes.x/planes.y));
}
float readZ(vec2 q){
  float d=textureLod(nearDepth,q,0.).r;
  if(layered && d>=1.)return distanceZ(unpackRGBAToDepth(textureLod(farDepth,q,0.)),range.zw);
  return distanceZ(d,range.xy);
}
`

export const screenVertex=/*glsl*/`
varying vec2 v;
void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}
`

export const front=/*glsl*/`
uniform vec3 centre,heading;
bool paper(vec3 p){return distance(p,vec3(3.431,1.812,4.15))<.285;}
float roomFront(vec3 p,bool lamp){
  float reach=dot(p-centre,heading);
  float start=.924-.133*clamp(reach,-.3,3.92)-.073*p.y+.025*sin(p.x*4.);
  start+=.035*sin(2.4*p.x+1.8*p.z+.96*p.y);
  if(lamp)start=.58+.354*(2.09-p.y)+.058*(p.x-3.431);
  return clamp(start,.12,.86);
}`

export const surface=/*glsl*/`
varying vec2 v;
uniform sampler2D picture,realImage;
uniform bool lit;
uniform highp mat4 nearEye,farEye,solidToRig;
uniform bool airship;
uniform vec4 pulses[8];
uniform float energy[8];
uniform vec4 lenses;
uniform vec2 px;
uniform float reveal,clock,seaY;
uniform bool flying,room,skySea,arctic;
uniform bool waveOn;
uniform vec3 waveOrigin;
uniform sampler2D waves;
${front}
${depthGLSL}
${stepWave}
${type}
float gray(vec3 c){return dot(max(vec3(0.),c),vec3(.236,.662,.102));}
float tone(vec2 q){return sqrt(min(1.1,gray(textureLod(picture,q,0.).rgb)));}

// A pressure front moves away from the contact in hull-local metres.
// Cloud rolls across several strands. A jet breaks one sharply, followed by
// a dimmer ring. The same positions also drive the detached letter spray.
vec2 response(vec3 p){
  vec2 wave=vec2(0.);
  for(int i=0;i<8;i++){
    float age=clock-pulses[i].w,force=energy[i];
    if(age>1.25||abs(force)<.01)continue;
    float d=length(p-pulses[i].xyz);
    float r=d-age*(force<0.?12.2:19.4);
    float echo=exp(-abs(r)*(force<0.?.69:1.55))+.34*exp(-abs(r+1.6)*1.7);
    float w=abs(force)*echo*(1.-smoothstep(.29,1.25,age));
    wave+=w*vec2(sin(r*1.8),1.);
  }
  return min(wave,vec2(1.));
}

// x = actual ink coverage, y = luminosity travelling along this column,
// z = fine thread, w = per-column offset of the travelling reveal.
vec4 strand(vec2 m,float height,float rate,float seed){
  vec2 grid=m*vec2(1.42,1.);
  float lane=floor(grid.x);
  vec3 variation=vec3(dice(vec2(lane,seed)),dice(vec2(lane,seed+14.7)),dice(vec2(lane,seed+41.)));
  grid.y+=31.*variation.x;
  float period=14.+floor(33.*variation.y);
  float phase=(4.+variation.x*9.)*rate*clock+variation.z*period;
  float age=mod(grid.y+phase,period);
  float after=exp(-age/(period*.21));
  float head=1.-smoothstep(.12,.99,abs(age-.95));
  float bundle=.34+.66*smoothstep(.11,.76,variation.y);
  float flow=bundle*(.04+.20*variation.z+1.18*after+1.34*head);
  grid.y+=clock*rate*(.022+.55*pow(variation.z,4.));
  vec2 index=floor(grid);
  // Update a cell as the head passes it, never re-roll an entire frame.
  float pass=floor((index.y+phase)/period);
  float mark=floor(dice(index+vec2(pass*7.,seed))*64.);
  vec2 f=fract(grid);
  float ink=letter(mark,f,log2(37./max(1.,height)));
  float thread=exp(-abs(f.x-.5)*20.)*(.34*after+.02)*bundle;
  return vec4(ink,flow,thread,variation.x);
}

void main(){
  vec3 rgb=textureLod(picture,v,0.).rgb;
  float d0=textureLod(nearDepth,v,0.).r;
  bool behind=layered && d0>=1.;
  float d=behind?unpackRGBAToDepth(textureLod(farDepth,v,0.)):d0;
  vec2 planes=behind?range.zw:range.xy;
  vec2 lens=behind?lenses.zw:lenses.xy;
  mat4 view=behind?farEye:nearEye;
  vec3 ray=mat3(view)*vec3((v*2.-1.)*lens,-1.);
  vec3 dir=normalize(ray),eye=view[3].xyz;
  float z=distanceZ(d,planes);
  bool sky=d>=1.;
  bool deep=behind||!room;
  bool ocean=false;
  if(skySea&&deep&&sky&&ray.y<-.002){
    float hit=(seaY-eye.y)/ray.y;
    if(hit>0.&&hit<19000.){z=hit;sky=false;ocean=true;}
  }
  vec3 p=eye+ray*z;
  if(airship&&!behind&&!sky&&(layered||length(p.xz-vec2(2.7,-.5))<13.)){
    p=(solidToRig*vec4(p,1.)).xyz;
    dir=mat3(solidToRig)*dir;
  }
  vec3 norm=cross(dFdx(p),dFdy(p));
  norm=norm/max(.000001,length(norm));
  vec3 axis=abs(norm);
  float height=1./px.y;
  float resolution=clamp(height/950.,.82,2.75);
  float metre=2.*z*lens.y*px.y;
  // Surface contours, silhouettes and the fine lines of the wooden lattice.
  vec2 dx=vec2(px.x*resolution,0.),dy=vec2(0.,px.y*resolution);
  float zl=readZ(v-dx),zr=readZ(v+dx),zt=readZ(v+dy),zb=readZ(v-dy);
  float bend=max(abs(zl+zr-2.*z),abs(zt+zb-2.*z))/max(.00001,metre*resolution);
  float edge=ocean?0.:smoothstep(1.5,10.,bend);
  float shade=sqrt(min(1.3,gray(rgb)));
  float value=max(abs(tone(v+dx)-tone(v-dx)),abs(tone(v+dy)-tone(v-dy)));
  float line=smoothstep(.025,.25,value);
  float facing=clamp(1.-abs(dot(norm,dir)),0.,1.);
  bool lamp=room&&!behind&&paper(p);
  bool sea=ocean||(deep&&!sky&&abs(p.y-seaY)<.15);
  vec4 wave=vec4(0.);
  if(sea&&waveOn){
    vec2 uv=(p.xz-waveOrigin.xy)*waveOrigin.z+.5;
    if(all(lessThan(abs(uv-.5),vec2(.49)))){
      wave=textureLod(waves,uv,0.);
      wave.xyz=(wave.xyz*255.-128.)/vec3(78.,126.,126.);
    }
  }
  bool floorFace=axis.y>max(axis.x,axis.z);
  vec2 coord;
  if(sky){
    // A spherical sky, with its seam behind the observer at take-off.
    coord=vec2(atan(-dir.x,dir.z),asin(clamp(dir.y,-1.,1.)));
  }else if(lamp){
    vec3 a=p-vec3(3.431,1.812,4.15);
    coord=vec2(atan(-a.x,-a.z)*.278,asin(clamp(a.y/.278,-1.,1.))*.278);
    norm=normalize(a);
    facing=1.-abs(dot(norm,dir));
  }else if(sea){
    coord=p.xz+wave.yz*2.;
    coord.y+=sin(p.x*.34+p.z*.28+clock*.82)*.18+sin(p.z*.58-clock*1.4)*.07;
  }else if(floorFace){
    coord=vec2(p.x,-p.z);
  }else coord=axis.x>axis.z?vec2(-sign(norm.x)*p.z,p.y):vec2(sign(norm.z)*p.x,p.y);

  // Power-of-two world grids crossfade only at the LOD boundaries. On a
  // wall, turning your head changes the projection, never the letter IDs.
  float wanted=metre*length(ray)*resolution*(deep?10.5:14.2);
  if(room&&!behind)wanted=mix(.032,.062,smoothstep(1.25,2.55,z*length(ray)))+max(0.,z*length(ray)-4.)*.013;
  if(sky)wanted=.0138;
  if(lamp)wanted=.03125;
  float level=log2(max(.000244,wanted))+.5;
  float unit=exp2(floor(level));
  float sub=smoothstep(.68,1.,fract(level));
  float pixels=sky?unit*height/(2.*lens.y):unit/metre;
  float rate=sky?1.16:sea?.92:lamp?.56:.71;
  float seed=sky?19.:sea?28.:floorFace?13.:26.;
  vec2 kick=vec2(0.);
  if(airship&&!behind&&!sky){
    kick=response(p);
    coord+=unit*vec2(.59*kick.x,1.28*kick.y);
  }
  vec4 s=strand(coord/unit,pixels,rate,seed);
  if(sub>0.)s=mix(s,strand(coord/(unit*2.),pixels*2.,rate,seed+0.),sub);
  float field=s.x*(.125+1.055*s.y)+s.z;
  float contour=.52*edge+.26*line;
  float ink=(.26+.75*shade+.15*facing)*field;
  if(sky){
    float cloud=smoothstep(.21,1.,shade);
    float arc=exp(-8.*abs(dir.y-.25-.105*sin(5.7*coord.x+clock*.12)-.09*sin(10.*coord.x)));
    float polar=arctic?max(0.,rgb.g-rgb.r):0.;
    ink=field*(.023+.137*cloud+2.4*polar+.15*arc)+.13*line;
    contour*=.45;
  }else if(sea){
    float undulation=sin(.48*p.x+p.z*1.4+clock*1.12)*.13+.12*sin(.52*p.z-.16*p.x-clock*.8);
    ink*=.23+.43*undulation+.14*s.y;
    float crest=min(1.,abs(wave.x)*1.7+length(wave.yz)*2.8+wave.w*.86);
    ink+=crest*(field*1.7+.22+wave.w*.21);
    contour=.23*line;
  }else if(lamp){
    float hoops=pow(.5+.5*cos(coord.y*135.),8.);
    ink=field*(1.46+facing*.62)+s.x*.26+.14*hoops;
    contour=.75*edge+.15*line;
  }else if(behind){
    ink*=.59;
    contour*=.61;
  }else if(flying){
    float fade=airship?1.:1.-.69*smoothstep(5.,270.,z);
    ink*=(airship?1.39:.92)*fade;
    contour*=(airship?1.26:.79)*fade;
  }
  // Black intervals separate the bundles. Keep the film white brightest
  // on grazes and creases, not across every flat wall.
  float glint=clamp(ink+contour*(.73+.27*s.x),0.,1.5);
  if(airship&&!behind&&!sky){
    float latex=smoothstep(8.,15.,p.y);
    glint*=.93-.23*latex;
    glint+=kick.y*(1.18*s.x+.038+.1*s.y)*mix(1.,.44,latex);
  }
  if(walking&&!behind&&!sky){
    float energy=footWave(p);
    glint+=energy*(1.41*s.x+.06+.28*s.y);
  }
  float code=.001+.009*shade+glint;
  // Distance and direction are measured at the instant you make the
  // switch. Walking through the front doesn't move it back with the eye.
  float start;
  if(sky)start=.139-.105*dir.y+.023*sin(9.*dir.x);
  else if(behind)start=.31-.13*smoothstep(0.,360.,p.y)+.026*sin(p.x*.026);
  else if(room&&!flying){
    start=roomFront(p,lamp);
  }else start=.77-.57*smoothstep(0.,1.,log2(1.+max(.01,z))/10.);
  start=clamp(start,.12,.86);
  float t=reveal-start-(s.w-.5)*.086;
  float trace=smoothstep(-.116,-.014,t)*(1.-smoothstep(.008,.092,t));
  float mixCode=smoothstep(-.052,.049,t);
  float skeleton=smoothstep(-.18,-.052,t)*(1.-smoothstep(.006,.126,t));
  float gleam=(.6*edge+.28*line)*skeleton+trace*(field*1.33+.027);
  vec3 c=rgb*1.035;
  c=c/(.975+.176*c);
  c=min(c,vec3(.746))+.254*(1.-exp(-max(c-.746,0.)/.254));
  c*=1.01-.152*dot(v-.5,v-.5);
  if(lit)c=textureLod(realImage,v,0.).rgb;
  c=sRGBTransferOETF(vec4(max(c,vec3(0.)),1.)).rgb;
  float bw=gray(c);
  c=mix(c,vec3(bw),.82*smoothstep(-.15,.03,t));
  c*=1.-.5*skeleton;
  vec3 result=mix(c,vec3(code),mixCode)+gleam;
  gl_FragColor=vec4(result,clamp((glint*mixCode+gleam)*.8,0.,1.));
}
`

// The alpha channel contains only the self-lit marks. Defocusing those
// preserves the blacks and keeps the unconverted room free of glow.
export const blur=/*glsl*/`
varying vec2 v;
uniform vec2 stepSize;
uniform sampler2D source;
void main(){
  float c=.227027*texture2D(source,v).a;
  c+=.316216*(texture2D(source,v+1.3846*stepSize).a+texture2D(source,v-1.3846*stepSize).a);
  c+=.07027*(texture2D(source,v+3.2308*stepSize).a+texture2D(source,v-3.2308*stepSize).a);
  gl_FragColor=vec4(c);
}`

export const display=/*glsl*/`
varying vec2 v;
uniform vec2 px;
uniform sampler2D lettersFrame,halo;
uniform float reveal;
void main(){
  vec4 base=texture2D(lettersFrame,v);
  float bloom=texture2D(halo,v).a;
  vec3 color=base.rgb+vec3(.67*bloom);
  float falloff=1.-.34*dot(v-.5,v-.5)*smoothstep(.04,.95,reveal);
  gl_FragColor=vec4(min(color*falloff,vec3(1.)),1.);
}`
