import * as T from 'three'
import {random} from '../outside-art.js'

// The flight boundary is at 2.2 km. The outer chains stay beyond it, with
// room for the orbiting camera. Both the shore and shallow-water colour come
// from this height grid, so they stay together at oblique flight angles.
const sea=-405,size=640,step=15
export function archipelago(){
  const ground=new Float32Array(size*size).fill(-48)
  const index=new Int32Array(size*size).fill(-1)
  const rand=random(6692)
  const {min,max,hypot,sin,cos,PI}=Math
  function peak(x,z,rx,rz,top,angle){
    const c=cos(angle),s=sin(angle),r=max(rx,rz)*1.4
    const x0=max(0,Math.floor((x-r)/step+size/2)),x1=min(size-1,Math.ceil((x+r)/step+size/2))
    const z0=max(0,Math.floor((z-r)/step+size/2)),z1=min(size-1,Math.ceil((z+r)/step+size/2))
    for(let j=z0;j<=z1;j++)for(let i=x0;i<=x1;i++){
      const xx=(i-size/2)*step,zz=(j-size/2)*step
      if(xx*xx+zz*zz<2600*2600)continue
      const a=(xx-x)*c-(zz-z)*s,b=(xx-x)*s+(zz-z)*c
      const u=(a+21*sin(b*.027))/rx,v=(b+23*sin(a*.019))/rz
      const d=hypot(u,v)
      const h=(top+15)*(1.-d)-12
      const k=j*size+i
      ground[k]=max(ground[k],h)
    }
  }
  for(let i=0;i<11;i++){
    const angle=i*PI*2/11+rand()*.16
    const c=cos(angle),s=sin(angle),dist=3060+rand()*990
    const width=159+rand()*199,height=112+rand()*89
    for(let j=0;j<7;j++){
      const offset=(j-3)*width*.63,depth=dist+(rand()-.5)*width*.93
      const f=.35+rand()*.91
      peak(depth*s+offset*c,depth*c-offset*s,width*f,width*f*.81,height*f*(1.-Math.abs(j-4)*.2),angle+rand()*.7)
    }
  }
  const points=[],indices=[]
  const shelf=new Uint8Array(size*size)
  for(let k=0;k<ground.length;k++){
    const i=k%size,j=Math.floor(k/size)
    const h=ground[k]+6*sin(i*.28+j*.72)+3.5*cos(i*1.6-j*.6)+(rand()-.5)*6
    shelf[k]=Math.min(255,Math.max(0,Math.round((h+36)*3.4)))
    ground[k]=h
  }
  function vertex(k){
    if(index[k]<0){
      index[k]=points.length/3
      points.push((k%size-size/2)*step,sea+ground[k],(Math.floor(k/size)-size/2)*step)
    }
    return index[k]
  }
  for(let j=1;j<size;j++)for(let i=1,k=j*size+1;i<size;i++,k++){
    if(max(ground[k],ground[k-1],ground[k-size],ground[k-size-1])<=0)continue
    const a=vertex(k),b=vertex(k-1),c=vertex(k-size),d=vertex(k-size-1)
    indices.push(a,c,b,b,c,d)
  }
  const terrain=new T.BufferGeometry()
  terrain.setAttribute('position',new T.Float32BufferAttribute(points,3))
  terrain.setIndex(indices)
  terrain.computeVertexNormals()
  function table(bytes,n){
    const t=new T.DataTexture(bytes,n,n,T.RedFormat)
    t.magFilter=T.LinearFilter
    t.minFilter=T.LinearMipMapLinearFilter
    t.generateMipmaps=true
    t.needsUpdate=true
    return t
  }
  const water=table(Uint8Array.from({length:65536},()=>rand()*256),256)
  water.wrapS=water.wrapT=T.RepeatWrapping
  return {terrain,water,shelf:table(shelf,size)}
}

export const islandsVertex=`
varying vec4 projected;
varying vec3 world,normalAt;
void main(){
  world=position;
  normalAt=normal;
  projected=projectionMatrix*modelViewMatrix*vec4(position,1.);
  gl_Position=projected;
}`

export const islands=`
varying vec3 world,normalAt;
varying vec4 projected;
void main(){
  float h=world.y+${(-sea).toFixed(1)};
  if(h<0.)discard;
  vec3 delta=world-cameraPosition;
  float dist=length(delta);
  vec3 v=delta/dist;
  vec3 n=normalize(normalAt);
  float light=max(0.,dot(sunDir,n));
  vec3 stone=vec3(.103,.132,.187);
  float brush=puff(world*.004);
  float moss=smoothstep(.36,.99,n.y+.28*brush);
  vec3 c=mix(stone,vec3(.075,.269,.113),moss)*(.71+.62*brush);
  c=mix(vec3(.84,.71,.414),c,smoothstep(0.,7.,h));
  c*=mix(vec3(.43,.62,.89)+vec3(1.,.98,.69)*light,
         vec3(.49,.28,.44)+vec3(1.35,.59,.33)*light,lightMix.y);
  vec3 air=mix(vec3(.142,.496,.788),vec3(.875,.33,.255),lightMix.y);
  c=mix(c,air,1.-exp(-dist*.00019));
  c=mix(c,mist(v),smoothstep(2100.,6100.,dist));
  vec2 uv=.5+.5*projected.xy/projected.w;
  gl_FragColor=vec4(behindBanks(uv,c),1.);
  #include <colorspace_fragment>
}`

export const water=`
uniform sampler2D shelf,water;
float swell(vec2 u){return texture2D(water,u/256.).r;}
vec3 ocean(vec3 v,vec3 horizon){
  float dist=max(.1,cameraPosition.y+${(-sea).toFixed(1)})/max(.0001,-v.y);
  if(dist>7000.)return horizon;
  vec3 p=cameraPosition+v*dist;
  vec2 u=p.xz;
  float day=1.-lightMix.y;
  float t=seconds;
  float chop=swell(u*.23+vec2(.17*t,.42*t));
  float ripple=swell(u*vec2(.56,1.41)+vec2(chop,.51*t));
  float wave=swell(u*vec2(.078,.16)+vec2(chop,.16*t));
  float breeze=swell(u*.006+vec2(.01*t,.013*t));
  float nearSea=1.-smoothstep(180.,890.,dist);
  float sunlit=litWater(p);
  vec2 uv=vec2(.5+.5/${size.toFixed(1)})+u/${(size*step).toFixed(1)};
  float beach=texture2D(shelf,uv).r;
  float bright=texture2D(shelf,uv+v.xz*.024+vec2(.0,(ripple-.5)*.006)).r;
  vec3 sea=mix(vec3(.105,.068,.20),vec3(.009,.138,.252),day);
  sea+=day*vec3(.006,.091,.096)*smoothstep(.24,.77,breeze+.43*(wave-.55));
  sea+=day*vec3(.009,.061,.04)*nearSea*smoothstep(.23,.72,wave);
  sea+=vec3(.045,.34,.26)*smoothstep(.03,.47,beach);
  sea*=1.-.63*bright;
  sea*=.61+.56*sunlit;
  float fresnel=pow(1.-max(.0,-v.y),4.);
  float shiver=.45*chop+.55*ripple;
  float sun=dot(normalize(sunDir.xz),normalize(v.xz+vec2(.00003)));
  vec3 tint=mix(vec3(1.31,.495,.176),vec3(.35,.62,.91),day);
  sea=mix(sea,tint,(.51+.73*(shiver-.47))*fresnel);
  float glitter=(shiver-.55)*1.42+.65*wave;
  float shine=pow(max(.0,sun),47.)*mix(.42,1.,fresnel);
  sea+=mix(vec3(1.5,.61,.24),vec3(1.,.90,.65),day)*shine*
    (.09+.96*smoothstep(.31,.68,glitter))*(.29+sunlit);
  sea+=vec3(.75,.91,1.05)*smoothstep(.76,.97,glitter)*(.17+.45*sunlit);
  sea+=vec3(.6,.84,.86)*smoothstep(.19,.382,beach)*(.5+wave);
  float air=1.-exp(-dist*.00028);
  return mix(sea,horizon,max(air,smoothstep(3000.,7000.,dist)));
}`
