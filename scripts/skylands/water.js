import {mirror} from './mirror.js'
import * as T from 'three'
import {waves,ride,level,cruise,shoes,waterY,entries} from './skids.js'
import {reentry} from './reentry.js'
import {random} from '../../web/outside-art.js'
import {grain} from '../../web/skylands/rock-surface.js'

const surf=`
uniform float t;
uniform vec4 waves[5];
float swell(vec2 p){
 float result=0.;
 for(int j=0;j<5;j++)result+=waves[j].z*sin(dot(p,waves[j].xy)-waves[j].w*t);
 return result;
}
`

// Stored in world coordinates at emission. The two pairs of pressure
// curves are also the sources for the displaced mesh and breaking foam.
function history(){
 const a=new Uint8Array(4*2048)
 for(let n=0;n<2048;n++){
   const p=ride(8*(n+.5)/2048-1)
   for(let i=0;i<4;i++)a[n*4+i]=Math.round(p[i+3]*255)
 }
 const tex=new T.DataTexture(a,2048,1)
 tex.magFilter=tex.minFilter=T.LinearFilter;tex.needsUpdate=true
 return tex
}
const shape=surf+`
uniform sampler2D history;
uniform vec3 craft;
uniform vec4 entries[4];
varying vec3 p;
varying vec3 crest;
vec2 front(vec2 q,float end){
  float emit=(q.y-end)/${cruise};
  float age=t-emit;
  float a=max(0.,age);
  vec4 pulse=texture(history,vec2((emit+1.)*.125,.5));
  vec2 pair=end>0.?pulse.xy:pulse.zw;
  float pressure=q.x<0.?pair.x:pair.y;
  float x=abs(q.x)-3.15;
  float offset=x-a*5.95;
  float ribbon=offset/(.51+a*.52);
  float attenuation=exp(-a*.48)*smoothstep(-.041,.091,age);
  float curl=exp(-ribbon*ribbon*.73);
  float trail=exp(-abs(ribbon+.71)*.98);
  float side=exp(-abs(x+2.1*a)*.67);
  float wave=.36*curl+.077*cos(ribbon*5.)*trail+.095*side;
  float wash=cos(4.25*x-25.2*a)*.097*exp(-.29*abs(offset))*smoothstep(0.,.41,a);
  float boil=exp(-abs(x)*.53)*smoothstep(.1,.57,a);
  return vec2(wave+wash,(curl+trail+.55*boil+.52*side)*.83)*attenuation*pressure;
}
void main(){
 vec2 p0=position.xz;
 vec2 q=p0+vec2(0.,craft.z-9.);
 vec2 wake=front(q,5.15)+front(q,-5.15);
 float ring=0.;
 for(int i=0;i<4;i++){
   float age=max(0.,t-entries[i].z);
   float r=length(q-entries[i].xy);
   float front=r-1.15*age;
   float wave=sin(1.85*r-4.26*age)+.42*sin(3.39*r-5.77*age);
   ring+=entries[i].w*smoothstep(0.,.12,age)*exp(-1.23*age-.71*abs(front))*wave;
 }
 float h=swell(q)+wake.x+.056*ring;
 p=vec3(q.x,-405.+h,q.y);
 crest=vec3(wake,h);
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const flecks=`
uniform sampler2D grain;
float noise(vec2 q){return texture(grain,q/256.).r;}
float lace(vec2 q){
 mat2 M=mat2(1.83,1.27,-1.27,1.83);
 return .52*noise(q)+.28*noise(M*q)+.14*noise(M*M*q)+.06*noise(M*M*M*q);
}
`
const surface=`
uniform sampler2D mirror;
uniform sampler2D rain;
uniform vec2 pool;
uniform float period;
uniform mat4 mirrorVP;
uniform float t;
uniform vec3 craft,sunDir;
varying vec3 p,crest;
`+flecks+`
void main(){
 vec2 q=p.xz;
 vec3 ray=p-cameraPosition;
 float dist=length(ray);
 ray/=dist;
 vec3 normal=normalize(cross(dFdx(p),dFdy(p)));
 if(normal.y<0.)normal*=-1.;
 float wide=lace(q*.41-vec2(.89,.29)*t);
 vec2 breeze=q*vec2(4.6,8.5)+wide*2.3-vec2(1.7,2.6)*t;
 float rough=lace(breeze)-.5;
 float capillary=lace(q.yx*vec2(18.7,11.6)+vec2(-5.7,2.1)*t+rough)-.5;
 vec2 ripple=vec2(rough+.68*capillary,noise(breeze.yx+.71*wide)-.5);
 float close=1.-smoothstep(20.,180.,dist);
 vec2 drop=(q-pool)/period;
 vec2 slope=texture(rain,drop+.5).xy*(1.-smoothstep(.413,.497,max(abs(drop.x),abs(drop.y))));
 normal=normalize(normal+vec3(ripple.x,0.,ripple.y)*(.077+.058*close+.25*crest.y)-vec3(slope.x,0.,slope.y));
 vec3 R=reflect(ray,normal);
 vec4 reflected=mirrorVP*vec4(p,1.);
 vec2 uv=reflected.xy/reflected.w*.5+.5;
 // Project the perturbed reflection ray in the mirror's lens, with a
 // shorter baseline for objects near the waterline.
 vec3 delta=R-vec3(ray.x,-ray.y,ray.z);
 vec3 farP=p+vec3(delta.x,-delta.y,delta.z)*min(8.,dist*.29);
 vec4 jitter=mirrorVP*vec4(farP,1.);
 vec2 bend=.5+.5*jitter.xy/jitter.w;
 vec3 sky=textureLod(mirror,clamp(bend,.002,.998),min(3.7,.5+4.*length(uv-bend))).rgb;
 float fresnel=.064+.891*pow(1.-max(0.,dot(normal,-ray)),4.);
 float sun=max(0.,dot(sunDir,R));
 float glint=pow(sun,931.)+3.2*pow(sun,4285.);
 vec3 blue=mix(vec3(.015,.109,.205),vec3(.024,.316,.342),smoothstep(.14,.92,wide));
 blue+=vec3(.05,.125,.128)*crest.y;
 vec3 color=mix(blue,sky,clamp(fresnel,.135,.93));
 color+=vec3(2.8,1.9,1.12)*(glint+.135*pow(sun,63.));
 vec2 rel=q-craft.xz;
 float keel=length(rel/vec2(5.,8.));
 float shade=exp(-keel*keel)*exp(-.12*max(0.,craft.y+405.));
 color*=1.-.66*shade;
 vec2 at=rel+sunDir.xz*(craft.y+408.)/sunDir.y;
 color*=1.-.33*exp(-dot(at,at)*.019);
 float bubbles=lace((q+wide*.57)*vec2(2.12,1.47)+vec2(.17,-.63)*t);
 float f=lace(q*13.16+vec2(3.15,-1.22)*t);
 float white=smoothstep(.50,.85,crest.y*.78+bubbles*.8+f*.44-.36+rough*.53);
 float streak=smoothstep(.01,.94,crest.y)*(.24+.57*bubbles);
 float activeFoam=clamp(white+streak+.05*smoothstep(.79,1.,wide+rough*.31),0.,1.);
 vec3 foam=vec3(.96,1.13,1.21)*(.38+.75*f+.35*crest.x)*(1.-.37*shade);
 color=mix(color,foam,activeFoam);
 color=mix(color,vec3(.96,.712,.665),1.-exp(-.00123*dist));
 gl_FragColor=vec4(color,1.);
}`

// The first water to roll off each skid remains a coherent sheet. Follow
// strips of that sheet in launch time until it perforates and falls back.
function fans(plume,uniforms){
 const p=[],idx=[],N=32,M=132
 for(let shoe=0;shoe<4;shoe++){
   for(let j=0;j<=M;j++)for(let i=0;i<=N;i++){
     const a=p.length/3,b=a+N+1
     p.push(i/N,j/M*.88,shoe)
     if(i<N&&j<M)idx.push(a,a+1,b,b,a+1,b+1)
   }
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setIndex(idx)
 const mat=new T.ShaderMaterial({
    uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,
    vertexShader:surf+`
       uniform sampler2D history,grain;
       varying vec3 point;
       varying vec4 flow;
       void main(){
         float u=position.x,age=position.y,id=position.z;
         float born=t-age;
         float wet=textureLod(history,vec2((born+1.)*.125,.5),0.)[int(id)];
         float dir=mod(id,2.)*2.-1.,front=1.-step(1.5,id);
         float striation=textureLod(grain,vec2(u*12.+id*17.,born*21.)/256.,0.).r-.5;
         float pulse=sin(19.*born+id*7.);
         float thrust=(.41+.67*wet)*(.87+.13*pulse)*(.75+.25*front);
         vec2 base=vec2(dir*(3.21+.36*u),born*${cruise}+(front*2.-1.)*5.15+.15-1.08*u);
         float height=0.;
         for(int i=0;i<5;i++)height+=waves[i].z*sin(dot(waves[i].xy,base)-waves[i].w*born);
         float k=.59,tau=(1.-exp(-k*age))/k;
         float h=(2.9+1.77*u+striation*.72)*thrust*tau-9.81*(age-tau)/k;
         point=vec3(base.x+dir*(3.62+3.82*u+.61*striation)*tau*thrust,
                    -405.+height+.04+h,base.y+(9.7-4.27*u)*tau);
         flow=vec4(u+id*3.,born,age,wet);
         gl_Position=projectionMatrix*viewMatrix*vec4(point,1.);
       }`,
    fragmentShader:flecks+`
      varying vec3 point;
      varying vec4 flow;
      uniform vec3 sunDir;
      void main(){
        vec2 seed=flow.xy;
        float u=fract(seed.x),age=flow.z;
        float alive=flow.w*smoothstep(0.,.13,age)*(1.-smoothstep(.36,.75,age));
        float strand=lace(seed*vec2(25.,47.));
        float froth=lace(seed*vec2(54.,109.)+2.13*strand);
        float density=.64*strand+.36*froth-.41*age+.19;
        float tear=smoothstep(.27,.61,density-.15*u);
        float edge=smoothstep(0.,.09,min(u,1.-u));
        vec3 V=normalize(cameraPosition-point);
        vec3 N=normalize(cross(dFdx(point),dFdy(point)));
        float fresnel=pow(1.-min(1.,abs(dot(N,V))),3.);
        float shine=pow(max(0.,dot(reflect(-V,N),sunDir)),98.);
        vec3 tint=mix(vec3(.063,.296,.42),vec3(1.36,1.49,1.52),.6*froth+.48*fresnel);
        tint+=vec3(2.7,2.1,1.42)*(shine+.76*smoothstep(.62,.82,froth));
        gl_FragColor=vec4(tint,alive*edge*tear*(.36+.38*fresnel+.16*strand));
      }`
 })
 mat.forceSinglePass=true
 const fan=new T.Mesh(geo,mat);fan.frustumCulled=false;fan.renderOrder=-1
 plume.add(fan)
}

// Exact solution for gravity and linear drag. Smaller droplets lose their
// forward velocity faster. No screen-space particles or camera-facing trails.
export function drops(group,positions,velocities,params,time,screen){
 const geo=new T.BufferGeometry()
 for(const [name,values] of [['position',positions],['speed',velocities],['data',params]])
   geo.setAttribute(name,new T.Float32BufferAttribute(values,name==='data'?4:3))
 const mat=new T.ShaderMaterial({
    uniforms:{t:time,screen},depthWrite:false,transparent:true,
    vertexShader:`
     attribute vec3 speed;
     attribute vec4 data;
     uniform float t,screen;
     varying float alpha,spark,soft;
     void main(){
       float age=t-data.x,k=data.z;
       if(age<=0.||age>2.){gl_Position=vec4(3.,3.,3.,1.);gl_PointSize=1.;return;}
       float tau=(1.-exp(-age*k))/k;
       vec3 p=position+speed*tau;
       p.y-=9.81*(age-tau)/k;
       float a=smoothstep(0.,.037,age)*(1.-smoothstep(1.26,1.93,age))*smoothstep(-405.15,-404.91,p.y);
       vec4 mv=modelViewMatrix*vec4(p,1.);
       gl_Position=projectionMatrix*mv;
       soft=step(.088,data.y);
       float size=screen*projectionMatrix[1][1]*data.y*(1.+soft*1.5*age)/max(.1,-mv.z);
       gl_PointSize=clamp(size,1.2,221.);
       alpha=a*data.w*min(1.,size)*smoothstep(.4,2.25,-mv.z);
       spark=smoothstep(.81,.998,sin(9.7*age+data.x*61.+speed.x*63.));
     }`,
    fragmentShader:`
     varying float alpha,spark,soft;
     void main(){
       vec2 u=2.*gl_PointCoord-1.;
       float r=length(u);
       if(r>1.)discard;
       float core=1.-smoothstep(.01,.98,r);
       float light=1.-smoothstep(.05,.44,length(u+vec2(.25,.32)));
       float rim=smoothstep(.58,.91,r)*.45;
       vec3 c=vec3(.25,.56,.71)+vec3(.83,.68,.42)*rim+vec3(2.1,1.73,1.45)*(spark+light);
       float a=alpha*(1.-smoothstep(.67,1.,r))*(.51+.45*rim+.22*light);
       gl_FragColor=vec4(mix(c,vec3(1.18,1.12,1.14),soft),mix(a,alpha*core*core,soft));
     }`})
 const cloud=new T.Points(geo,mat);cloud.frustumCulled=false;group.add(cloud)
 return cloud
}
function splash(scene,t,screen,craft){
 const p=[],v=[],a=[],rng=random(44174)
 for(let j=0;j<920;j++){
   const when=j/150-1
   const loads=ride(when)
   for(const [i,[x,b]] of shoes.entries()){
     const impact=loads[3+i]
     if(impact<.015)continue
     const bow=i<2,side=Math.sign(x)
     const spread=.8+.48*rng(),pulse=.78+.22*Math.sin(19*when+i*7)
     for(let k=0;k<91;k++){
       const stamp=when+rng()/150
       const froth=rng()<.13
       const xx=x+(rng()-.19)*.67*side,z=cruise*stamp+b+.34-rng()*1.52
       const radius=froth?.096+.23*rng():.003+.029*rng()**2
       const impulse=(.51+.74*impact)*(bow?1:.79)*pulse
       const rise=(1.35+5.28*rng()**1.68)*impulse
       const out=(2.+6.86*rng())*spread*(.49+.84*impact)
       p.push(xx,waterY+level(xx,z,stamp)+rng()*.093,z)
       v.push(side*out,rise,(.22+.47*rng())*cruise)
       a.push(stamp,radius,froth?2.25:.27+.014/radius,froth?.046+.088*rng():.35+.62*rng())
     }
   }
 }
 // Water drains off the transom for a moment after the last shoe exits.
 for(let j=0;j<3650;j++){
   const stamp=4.88+1.37*rng()**2,side=rng()<.5?-1:1,[h,pitch,roll]=ride(stamp)
   const x=side*(2.87+.59*rng()),z=(rng()<.5?-1:1)*(4.35+1.23*rng())
   p.push(x,waterY+h-.76+roll*x-pitch*z,stamp*cruise+z)
   v.push((rng()-.5)*1.1,(rng()-.53)*1.3,cruise*(.7+.28*rng()))
   a.push(stamp,.009+.023*rng(),.45+rng(),.77)
 }
 drops(scene,p,v,a,t,screen)
 return reentry(p,v,a,t,craft)
}
export function shore(env,{w,h}){
 const surfaceScene=new T.Scene(),plume=new T.Scene()
 const reflection=mirror(w,h,waterY,w>=1920?.68:.89)
 const t={value:0},screen={value:h}
 const rain=splash(plume,t,screen,env.craft)
 const u={history:{value:history()},craft:{value:env.craft},grain:{value:grain()},sunDir:{value:env.sunDir},
    ...reflection.uniforms,t,waves:{value:waves.flat()},entries:{value:entries.flat()},...rain.uniforms}
 fans(plume,u)
 const m=new T.ShaderMaterial({uniforms:u,side:T.DoubleSide,vertexShader:shape,fragmentShader:surface})
 const geo=new T.PlaneGeometry(2,2,454,614).rotateX(-Math.PI/2)
 const a=geo.getAttribute('position')
 const spread=(s,l)=>s*l+s**5*85+s**15*7600
 for(let i=0;i<a.count;i++)a.setXYZ(i,spread(a.getX(i),19),0,spread(a.getZ(i),35))
 const patch=new T.Mesh(geo,m);patch.frustumCulled=false;surfaceScene.add(patch)
 return {
   update(r,cam,s,draw){
     t.value=s.seaTime
     const previous=r.getRenderTarget()
     rain.update(r)
     r.setRenderTarget(previous)
     reflection.capture(r,cam,draw)
   },
   surface(r,cam){r.render(surfaceScene,cam)},
   spray(r,cam,s){if(s.seaTime>-.48&&s.seaTime<8)r.render(plume,cam)}
 }
}
