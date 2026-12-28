import * as T from 'three'
import {vertex} from '../../web/skylands/sky-shaders.js'
import {flowShader} from '../../web/skylands/cloud-wake.js'
import {state} from './route.js'

// March from the entrance to the exit of the local fog bank, terminating
// each ray at actual opaque depth. This keeps moving air on the correct
// side of roof rails, sail blades, balloons and rock shelves.
const volume=flowShader+`
precision highp sampler3D;
uniform sampler3D grain;
uniform sampler2D picture,zbuffer;
uniform vec3 sunDir,craft,joint;
uniform float seconds,phase,subframe;
uniform int setup;
uniform mat4 unproject;
uniform mat4 cameraMatrix;
float noise3(vec3 p){return texture(grain,p).r;}
float turbulence(vec3 p){
 return .5*noise3(.012*p)+.279*noise3(.0271*p.yzx)+.147*noise3(.064*p.zxy)+.074*noise3(.143*p);
}
float blob(vec3 p,vec3 c,vec3 axes){return 1.-length((p-c)/axes);}
float field(vec3 p){
 if(setup==1){
    float a=blob(p,vec3(65.,63.,179.),vec3(33.,14.,32.));
    float b=blob(p,vec3(40.,75.,198.),vec3(26.,15.,23.));
    float c=blob(p,vec3(82.,61.,217.),vec3(22.,12.,33.));
    float d=blob(p,vec3(48.,96.,205.),vec3(22.,12.,20.));
    return max(max(a,b),max(c,d));
 }
 if(setup==2){
    // Near cloud at the match cut. The eye crosses a single crest,
    // handing its local field to the descending camera on the far side.
    float a=blob(p,vec3(.0,4.,1.),vec3(13.,17.,15.));
    float b=blob(p,vec3(-7.,-9.,8.),vec3(12.,12.,16.));
    float c=blob(p,vec3(16.,17.,6.),vec3(12.,16.,15.));
    return max(a,max(b,c));
 }
 // Plume and drifting ribbons of atomised water ahead of the falls.
 float h=clamp((202.-p.y)/447.,0.,1.);
 float plane=498.-76.*sqrt(h);
 float m=length(vec2((p.x-122.)/74.,(p.z-plane+9.)/(11.+25.*h)));
 float a=(1.-m)*(1.-smoothstep(199.,214.,p.y))-.045*max(p.y-204.,0.);
 float b=blob(p,vec3(142.,207.,481.),vec3(35.,10.,26.));
 float c=blob(p,vec3(85.,172.,453.),vec3(44.,23.,21.));
 return max(min(a,(217.-p.y)*.077),max(b,c));
}
vec3 through(vec3 behind,vec3 origin,vec3 v,float limit){
 float start=.36;
 float jitter=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837)))+subframe);
 float sun=max(dot(v,sunDir),0.);
 float forward=pow(sun,7.);
 vec3 wind=setup==3?vec3(-3.5,2.5,-2.6):vec3(2.1,.35,.61);
 vec3 bias=wind*phase;
 vec3 sum=vec3(0.);
 float transmission=1.;
 for(int i=0;i<132;i++){
   if(start>=limit||transmission<.015)break;
   float stepSize=min(1.29+.008*start,limit-start);
   vec3 p=origin+v*(start+stepSize*jitter);
   float test=field(p-bias-joint);
   if(test<-.87){start+=max(1.3,(-test-.76)*8.5);continue;}
   vec4 wake=wakeAt(p);
   vec3 q=p-bias-joint-wake.xyz*1.32;
   float base=field(q);
   if(base>-.59){
     vec3 advect=q+vec3(.16,-.43,.57)*phase;
     float n=turbulence(advect);
     float density=smoothstep(-.244,.492,base+(n-.49)*1.95);
     if(density>.001){
       float grad=base-field(q+sunDir*6.)+1.12*(n-turbulence(advect+sunDir*4.));
       float lit=clamp(.46+grad,0.,1.);
       float edge=1.-smoothstep(.0,.56,base);
       float passage=1.-smoothstep(.47,1.03,abs(phase));
       float opacity=1.-exp(-(setup==3?.0055:setup==1?.046:.296*passage)*density*stepSize*max(.04,1.+wake.w));
       vec3 ambient=mix(vec3(.44,.264,.501),vec3(.81,.49,.52),lit);
       vec3 radiance=ambient+vec3(1.39,.742,.34)*(.52*lit*lit+.44*edge+.44*forward);
       if(setup==2){
         vec3 daylight=mix(vec3(.723,.876,1.35),vec3(1.48,.783,.64),smoothstep(-.63,.72,phase));
         float view=smoothstep(.0,.41,abs(phase));
         float diffuse=.62*lit+.25*edge+.35*turbulence(q*.51);
         float flicker=turbulence(q*2.34-vec3(.53,0.,.63)*phase);
         radiance=daylight*(.75+.51*flicker+.83*view*(diffuse-.74));
         radiance+=vec3(.061,.073,.09)*lit;
       }
       if(setup==3)radiance=vec3(.483,.774,1.05)+vec3(.731,.529,.37)*(.69*lit+.3*edge);
       vec3 shadow=craft+vec3(0.,4.,0.)-p;
       float along=dot(shadow,sunDir);
       float shade=exp(-dot(shadow-along*sunDir,shadow-along*sunDir)/44.)*smoothstep(1.,12.,along);
       sum+=transmission*opacity*radiance*(1.-.39*shade);
       transmission*=1.-opacity;
     }
   }
   start+=stepSize;
 }
 return sum+transmission*behind;
}`
const scatter=volume+`
varying vec2 coord;
varying vec3 ray;
void main(){
 vec3 behind=texture(picture,coord).rgb;
 vec4 d=unproject*vec4(2.*coord-1.,2.*texture(zbuffer,coord).r-1.,1.);
 gl_FragColor=vec4(through(behind,cameraPosition,normalize(ray),min(length(d.xyz)/d.w,204.)),1.);
}`
export function localMist(w,h,u,wake){
 const rt=new T.WebGLRenderTarget(w,h,{depthTexture:new T.DepthTexture(w,h),type:T.HalfFloatType})
 const joint={value:new T.Vector3()}
 const scene=new T.Scene(),stage={value:0},phase={value:0},subframe={value:0}
 const mesh=new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({
   uniforms:{...u,joint,setup:stage,phase,subframe,zbuffer:{value:rt.depthTexture},picture:{value:rt.texture}},
   vertexShader:vertex,fragmentShader:scatter,depthTest:false,depthWrite:false
 }))
 mesh.frustumCulled=false;scene.add(mesh)
 // Subpixel cords don't own opaque depth. If they are alpha-blended
 // before a dense cloud they inherit the sky's optical depth, even when
 // the cloud lies behind them. Trace each cord only to its actual depth
 // and blend it over the resolved background. Keep the roof occlusion.
 function tethers(ship){
   const lines=ship.group.getObjectByName('从烟囱直达绳结的承力索')
   if(!lines?.isLineSegments)throw Error('Suspension lines unavailable')
   const m=lines.material
   m.uniforms={...m.uniforms,...mesh.material.uniforms}
   m.fragmentShader=volume+m.fragmentShader.replace('void main()', 'vec4 filament()').replace('gl_FragColor=', 'return ')+`
     void main(){
       ivec2 pix=ivec2(gl_FragCoord.xy);
       if(gl_FragCoord.z>texelFetch(zbuffer,pix,0).r+.0000001)discard;
       vec2 ndc=2.*gl_FragCoord.xy/vec2(textureSize(zbuffer,0))-1.;
       vec4 p=unproject*vec4(ndc,gl_FragCoord.z*2.-1.,1.);
       vec3 ray=normalize(mat3(cameraMatrix)*p.xyz);
       vec4 c=filament();
       gl_FragColor=vec4(through(c.rgb,cameraMatrix[3].xyz,ray,length(p.xyz)/p.w),c.a);
     }`
   m.depthTest=false
   lines.layers.set(7)
   return (renderer,scene,eye)=>{
     const mask=eye.layers.mask
     eye.layers.set(7)
     renderer.render(scene,eye)
     eye.layers.mask=mask
   }
 }
 let last,step=0
 function begin(r,camera,s){
   stage.value=s.cloud||0
   if(!stage.value)return
   phase.value=s.time-(stage.value===3?68.7:s.clock+s.duration*.5)
   joint.value.set(0,0,0)
   if(stage.value===2){
     phase.value=s.t-(s.high?s.duration:0)
     if(Math.abs(phase.value)>=1.03)return
     joint.value.set(...(s.high?[133,506,44]:[-74,-344,-189]))
   }
   subframe.value=(++step*.618034)%1
   if(last===undefined||s.u<last)last=Math.max(-.02,s.u-2.6/s.duration)
   let previous=state(s,last)
   const count=Math.max(1,Math.ceil((s.time-previous.time)/.089))
   for(let i=1;i<=count;i++){
     const frame=state(s,last+(s.u-last)*i/count)
     wake.tick(frame.time-previous.time,frame.f,()=>{})
     previous=frame
   }
   last=s.u
   const target=r.getRenderTarget()
   r.setRenderTarget(rt)
   return ()=>{
     r.setRenderTarget(target)
     r.render(scene,camera)
   }
 }
 return {begin,tethers,reset(){last=undefined;step=0;wake.tick(0,{active:false})}}
}
