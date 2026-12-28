import * as T from 'three'
import {random} from '../../web/outside-art.js'
import {lighting,seaLevel} from '../../web/skylands/rock-surface.js'
import {channel,spillways} from '../../web/skylands/rock-mesas.js'
import {g} from './skids.js'
import {mirror} from './mirror.js'

const lip=spillways[0]
export const fallTime=Math.sqrt(2*(lip.y-seaLevel+4)/g)
const travel=(49+.29*lip.w)/fallTime
const waterVertex=`
uniform float seconds;
uniform sampler2D grain;
varying vec3 p;
varying vec3 flow;
float noise(vec2 q){return textureLod(grain,q/256.,0.).r;}
void main(){
 float u=position.x;
 float age=position.y;
 float layer=position.z;
 float speed=${travel};
 float seed=u+layer*23.1;
 float f=age/${fallTime};
 float launch=seconds-age;
 float fine=noise(vec2(seed*1.3,-launch*4.));
 float n=noise(vec2(seed*.34,-launch*2.8));
 float sheet=noise(vec2(seed*.117,-launch*.67));
 float h=(.51*n+.29*sheet+.2*fine-.5);
 if(age<0.){
   p=vec3(uv.x,201.945+.27*h,uv.y);
   p.y+=.11*sin(u*.77-launch*4.)+.057*sin(u*2.7-launch*7.8);
   p.y+=.12*smoothstep(-1.8,.0,age)*sheet;
 }else{
   float v=speed*(1.+.039*sin(seed*.42)+.045*cos(seed*.24)+.058*(sheet-.5)+layer*.071);
   p=vec3(122.+u,201.945,498.);
   p.y+=.27*h+.11*sin(u*.77-launch*4.)+.057*sin(u*2.7-launch*7.8)+.12*sheet;
   p.y-=4.905*age*age;
   p.x+=f*f*(.25*u-5.5)+age*(.39*sin(seed*.23)+.48*(sheet-.5));
   p.z-=v*age;
   p.z-=h*(.3+.11*age)*smoothstep(.0,.28,age);
   p.z+=2.68*f*f*sin(launch*1.23+seed*.037);
   p.y-=layer*.29*smoothstep(.0,.45,age);
 }
 flow=position;
 gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`

const waterFragment=lighting+`
varying vec3 p;
varying vec3 flow;
uniform sampler2D mirror;
uniform mat4 mirrorVP;
uniform float reflection;
void main(){
 float u=flow.x;
 float age=flow.y;
 float layer=flow.z;
 float launch=seconds-age;
 float f=max(0.,age/${fallTime});
 float lip=smoothstep(-1.6,.04,age);
 float spill=smoothstep(-.26,1.52,age);
 float seed=u+layer*23.1;
 float channel=noise(vec2(seed*.137,launch*.73));
 float current=cloud(vec2(seed*.319+.39*channel,-launch*2.4));
 float rib=noise(vec2(seed*2.83+.47*current,-launch*3.1));
 float fine=noise(vec2(seed*4.61+.41*rib,launch*13.14));
 float froth=cloud(vec2(seed*1.40+current,launch*14.34));
 float rough=cloud(vec2(seed*4.09,launch*50.16));
 float edge=smoothstep(31.,51.,abs(u)+4.5*(channel-.5));
 float streak=cloud(vec2(seed*.75+channel*.82,launch*.95));
 vec3 v=normalize(cameraPosition-p);
 vec3 n=normalize(cross(dFdx(p),dFdy(p)));
 // Break up the long crests as they enter the rapids. Noise coordinates
 // travel with the water, continuously from the river through the fall.
 vec2 patchUV=vec2(seed,launch*${travel});
 vec2 crosswind=vec2(cloud(patchUV*vec2(.88,1.72)+current),
                     cloud(patchUV*vec2(1.67,3.73)+froth))-.5;
 n=normalize(n+vec3(crosswind.x,.0,crosswind.y)*(.56-.34*spill));
 vec3 L=normalize(sunDir);
 float dotV=max(.0,dot(n,v));
 float l=max(0.,dot(L,n));
 float forward=pow(max(.0,dot(reflect(-v,n),L)),67.);
 float shine=pow(1.-dotV,3.);
 float eddy=cloud(patchUV*vec2(.34,.21)+.8*crosswind+vec2(.12*seconds,0.));
 float foam=clamp(.29*edge+.16*lip+.23*spill+.58*channel+.58*current+.36*rib+.42*froth+.25*fine+.3*rough+.73*eddy-1.41,0.,1.);
 vec3 deep=mix(vec3(.012,.199,.262),vec3(.031,.498,.563),.62*channel+.38*current);
 vec3 water=mix(deep,vec3(.485,.842,1.12),shine*.74+.13*lip);
 water*=.69+.2*l+.23*current;
 if(age<0.&&reflection>0.){
   vec4 m=mirrorVP*vec4(p+vec3(crosswind.x,.0,crosswind.y)*3.6,1.);
   vec2 uv=m.xy/m.w*.5+.5;
   float fade=1.-smoothstep(.424,.499,max(abs(uv.x-.5),abs(uv.y-.5)));
   vec4 reflected=textureLod(mirror,uv,1.1+1.34*rough);
   // The RGBA target is premultiplied. Keep the blue-green subsurface
   // light, especially in the more vertical view after crossing the lip.
   float spec=reflection*fade*(.22+.51*shine)*smoothstep(.05,1.24,-age);
   water=water*(1.-spec*reflected.a)+spec*reflected.rgb;
 }
 vec3 white=mix(vec3(.177,.484,.675),vec3(1.07,1.26,1.44),.23*channel+.34*rough+.34*l+.36*froth);
 vec3 col=mix(water,white,smoothstep(.09,.85,foam));
 col+=vec3(1.83,1.61,1.24)*forward*(.37+.68*rough);
 col*=1.-.236*pow(max(0.,sin(71.*launch+current*9.)),5.)*smoothstep(.58,1.,froth);
 col*=.37+.58*craftShadow(p);
 float below=max(0.,craft.y-p.y);
 col*=1.-.57*exp(-dot(p.xz-craft.xz,p.xz-craft.xz)/51.-below*.067);
 // The canopy and the floor cast distinct shadows onto the river.
 vec3 center=craft+vec3(0.,51.6,0.)-p;
 float gap=dot(center,L);
 vec3 radial=center-gap*L;
 float radius=25.35+1.4*eddy;
 float penumbra=1.8+.055*max(.0,gap);
 float canopy=1.-smoothstep(radius-penumbra,radius+penumbra,length(radial));
 col*=1.-.29*canopy*smoothstep(0.,15.,gap)*exp(-.0045*max(0.,gap));
 float alpha=1.;
 if(age>0.){
    alpha=clamp((1.-.69*f-.41*edge+.7*(current-.45)+.85*(streak-.47)+.39*(fine-.46)),.044,1.);
    alpha=mix(1.,alpha,smoothstep(.11,1.6,age));
    alpha*=1.-smoothstep(.89,1.,f);
    alpha*=1.-smoothstep(45.,51.45,abs(u)+2.68*(.5-streak))*smoothstep(.12,1.,age);
 }
 if(layer>.5){
    alpha*=smoothstep(.023,.61,age)*(.085+.41*foam)*smoothstep(.08,.8,streak);
    col=mix(col,vec3(.81,1.04,1.18),.26);
 }
 gl_FragColor=vec4(veil(col,p),alpha);
}`

// Encode time since departure from the lip as the longitudinal mesh
// coordinate. Negative values follow the actual winding upstream channel.
function cascade(group,uniforms){
 const positions=[],uv=[],idx=[]
 function curtain(N,M,start,end,k){
   const from=positions.length/3
   for(let j=0;j<=M;j++){
     const age=start+(end-start)*j/M
     const z=lip.z-age*travel
     const [x,w]=channel(lip,z)
     for(let i=0;i<=N;i++){
       const s=i/N*2-1
       positions.push(s*lip.w*.515,age,k)
       uv.push(x+s*w*(1.+.28*Math.min(1,9*(z-lip.z)/lip.l)),z)
       if(i===N||j===M)continue
       const a=from+i+j*(N+1),b=a+N+1
       idx.push(a,a+1,b,b,b+1,a+1)
     }
   }
 }
 curtain(310,488,-lip.l/travel,0,0)
 const riverEnd=idx.length
 for(let i=0;i<=2;i++)curtain(i?230:376,i?204:384,0,fallTime,i)
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(idx)
 const mat=new T.ShaderMaterial({uniforms,transparent:true,side:T.DoubleSide,depthWrite:true,vertexShader:waterVertex,fragmentShader:waterFragment})
 mat.forceSinglePass=true
 const veil=mat.clone()
 veil.uniforms=uniforms
 veil.depthWrite=false
 veil.forceSinglePass=true
 geo.addGroup(0,riverEnd,0)
 geo.addGroup(riverEnd,idx.length-riverEnd,1)
 const mesh=new T.Mesh(geo,[mat,veil])
 mesh.renderOrder=2;mesh.name='悬瀑 · 连续水脊';mesh.frustumCulled=false;group.add(mesh)
}
function torrents(group,uniforms){
 const seed=random(271502),xyz=[],a=[]
 function add(x,y,z,r,life,v,w){
   xyz.push(x,y,z);a.push(r,life,v,w)
 }
 // Mist at the foot, ballistic sheets along the curtain, and fine spray
 // kicked out of the roll at the top have different lifetimes and drags.
 for(let i=0;i<86500;i++)add((seed()-.5)*103,0,seed(),.024+.21*seed()**2,fallTime,seed(),seed())
 for(let i=0;i<43700;i++)add((seed()-.5)*99,1,seed(),.006+.056*seed()**2,1.4+1.04*seed(),seed(),seed())
 for(let i=0;i<15600;i++)add((seed()-.5)*99,2,seed(),.01+.046*seed()**2,2.9+seed(),seed(),seed())
 for(let i=0;i<3500;i++)add((seed()-.5)*125,3,seed(),.31+2.17*seed(),3.6+2.08*seed(),seed(),seed())
 for(let i=0;i<12300;i++)add((seed()-.5)*93,4,seed(),.004+.021*seed()**4,1.9+1.21*seed(),seed(),seed())
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
 geo.setAttribute('detail',new T.Float32BufferAttribute(a,4))
 const mat=new T.ShaderMaterial({uniforms,transparent:true,depthWrite:false,vertexShader:`
   uniform float seconds,screenHeight;
   uniform vec3 craft;
   attribute vec4 detail;
   varying vec3 params;
   void main(){
     float pct=fract(position.z+seconds/detail.y);
     float t=detail.y*pct;
     float x=position.x,v=detail.z,w=detail.w;
     float radius=detail.x;
     vec3 p=vec3(122.+x,202.,498.);
     float softness=0.;
     if(position.y<.5){
        p.x+=pct*pct*(x*.24-5.5)+t*(v-.5)*2.03;
        p.y+=t*(w-.58)*3.-4.905*t*t;
        p.z-=t*${travel}*(.96+v*.51+.105*cos(.31*x));
     }else if(position.y<2.5){
        float mist=step(1.5,position.y);
        radius*=1.-.45*mist;
        float drag=mix(.37+1.37*w,1.45+v,mist);
        float tau=(1.-exp(-drag*t))/drag;
        p.y+=tau*(1.24+v*v*7.14+mist*19.)-9.81*(t-tau)/drag;
        p.x+=tau*sin(907.*w)*4.-mist*2.*t;
        p.z-=tau*(5.+w*11.)+mist*t*6.8;
        vec3 d=p-craft;
        // Deflect windblown spray around the rising transom.
        vec3 delta=d-vec3(0.,clamp(d.y,0.,5.),0.);
        float distanceToHull=length(delta);
        p+=normalize(delta+.001)*max(0.,6.3-distanceToHull)*.93;
        p.y+=mist*sin(3.9*w+2.1*t);
        if(mist>.5) {
          // Very small drops carried up in the shear layer, then settling
          // out across the path. Keep them distinct in the slowed orbit.
          p.y+=t*(5.9+v*3.1);
          p.x+=t*(v-.33)*5.;
        }
     }else if(position.y<3.5){
        p=vec3(122.+x,-245.,422.+(v-.5)*40.);
        p.y+=t*(15.+8.6*w)-3.45*t*t;
        p.x+=t*(v-.53)*12.;
        p.z-=t*(3.52+6.*w);
        softness=1.;
     }else{
        // Return flow above the rim. Fine spray starts out over the cliff,
        // then turns upriver as air drag dominates the initial velocity.
        float k=.47+.017/radius;
        float tau=(1.-exp(-k*t))/k;
        float eddy=cos(.38*x+1.74*(seconds-t));
        vec3 air=vec3(-3.4+3.2*eddy,8.1+2.7*w-9.81/k,3.8+7.7*v);
        vec3 jet=vec3(4.2*sin(276.*v),6.6+7.4*v+2.1*eddy,-3.6-4.*w);
        p+=jet*tau+air*(t-tau);
        vec3 d=p-craft;
        vec3 gap=d-vec3(0.,clamp(d.y,0.,7.9),0.);
        p+=normalize(gap+.0001)*max(0.,6.95-length(gap));
        softness=-1.;
     }
     vec4 mv=modelViewMatrix*vec4(p,1.);
     gl_Position=projectionMatrix*mv;
     float size=radius*screenHeight*projectionMatrix[1][1]/max(.42,-mv.z);
     float alpha=smoothstep(.0,.065,pct)*(1.-smoothstep(.66,1.,pct))*smoothstep(.5,3.8,-mv.z);
     if(position.y>.5&&position.y<2.5){
        float birth=seconds-t;
        float burst=.5+.27*sin(x*.714+2.91*birth)+.23*sin(x*.19-4.07*birth);
        alpha*=.37+.73*burst;
     }
     gl_PointSize=clamp(size,1.36,165.);
     if(softness<0.)alpha*=smoothstep(202.09,203.5,p.y)*(.18+.67*v);
     params=vec3(alpha*min(1.,size*.54),w+.14*sin(v*145.+t*3.),softness);
   }`,fragmentShader:`
    varying vec3 params;
    void main(){
       vec2 u=gl_PointCoord*2.-1.;
       float d=length(u);
       float a=(1.-smoothstep(.68,1.,d))*(.59+.41*smoothstep(.4,.85,d));
       if(a<.005)discard;
       float glint=smoothstep(.829,1.03,params.y);
       vec3 water=vec3(.27,.597,.76)+vec3(2.82,2.26,1.78)*glint+vec3(.53,.49,.37)*u.y+vec3(2.1,1.82,1.3)*(1.-smoothstep(.03,.48,length(u+vec2(.19,.33))));
       float plume=1.-smoothstep(0.,1.,d);
       float fog=max(.0,params.z);
       if(params.z<0.)water+=vec3(1.74,1.36,.91)*smoothstep(.57,.91,d)*max(.0,dot(u,vec2(-.7,.7)));
       gl_FragColor=vec4(mix(water,vec3(1.2,1.43,1.52),fog),params.x*mix(a*(.56+.27*glint),plume*plume*.41,fog));
    }`})
 const obj=new T.Points(geo,mat)
 obj.frustumCulled=false;obj.renderOrder=4;group.add(obj)
}
function prism(group,uniforms){
 // The observer sees the primary order near 42 degrees from the antisolar
 // direction. The emitting water is a curtain in world space, behind the
 // ship; the bow itself follows the eye and cannot stick to a cliff face.
 const sheet=new T.PlaneGeometry(1580,814)
 const geo=new T.Mesh(sheet,new T.ShaderMaterial({
   uniforms,side:T.DoubleSide,transparent:true,depthWrite:false,
   vertexShader:`varying vec3 p;
   void main(){p=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`,
   fragmentShader:`
    uniform vec3 sunDir;
    uniform float rainbow;
    varying vec3 p;
    vec3 rainbowAt(float hue){
       vec3 tint=exp(-pow(abs(vec3(.761,.509,.243)-hue)*vec3(5.1,6.1,5.3),vec3(2.)));
       return tint+vec3(.29,.0,.44)*exp(-52.*pow(abs(hue-.087),2.));
    }
    void main(){
       vec3 dir=normalize(p-cameraPosition);
       float angle=degrees(acos(clamp(dot(dir,-sunDir),-1.,1.)));
       float d=length((p-vec3(94.,-14.,401.))/vec3(297.,264.,142.));
       float strength=rainbow*smoothstep(-191.,-62.,p.x)*exp(-.75*d*d)*smoothstep(5.,75.,p.z-cameraPosition.z);
       float u=(angle-38.73)/4.64;
       float arc=exp(-3.44*pow(abs(u-.5),2.));
       float inner=exp(-.08*abs(angle-39.));
       vec3 color=rainbowAt(clamp(u,0.,1.))+.125;
       float f=.297*arc+.031*inner;
       gl_FragColor=vec4(color,f*strength);
    }`
 }))
 geo.material.forceSinglePass=true;geo.position.set(86,3,389)
 geo.renderOrder=7;geo.frustumCulled=false;group.add(geo)
}
export function cataract(land,group,env,{w,h}){
 const falls=land.getObjectByName('四道飞瀑')
 // Preserve the other three channels, the collision grid and impact pools.
 const {flowData,position}=falls.geometry.attributes
 let count=0
 while(count<position.count){
   if(count>0&&flowData.getZ(count)<0&&position.getX(count)<-300)break
   count++
 }
 const idx=falls.geometry.index.array
 const start=idx.findIndex(i=>i>=count)
 if(start<=0||start%3)throw Error('Check order of spillway geometry')
 falls.geometry.setDrawRange(start,idx.length-start)
 land.getObjectByName('虹桥').visible=false
 const reflected=mirror(w,h,lip.y,.46)
 const u={...falls.material.uniforms,...reflected.uniforms,rainbow:{value:0},screenHeight:{value:h},reflection:{value:0}}
 cascade(land.getObjectByName('风铃峡谷'),u)
 torrents(group,u);prism(group,u)
 return {update(r,cam,s,draw){
   u.rainbow.value=s.bow||0
   const dy=env.craft.y-lip.y
   u.reflection.value=T.MathUtils.smoothstep(dy,0,2)*(1-T.MathUtils.smoothstep(dy,37,61))
   if(u.reflection.value>0)reflected.capture(r,cam,draw)
 }}
}
