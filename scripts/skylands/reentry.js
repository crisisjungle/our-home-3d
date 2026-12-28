import * as T from 'three'
import {returnToSea} from './skids.js'

// Small returning drops change the slope seen by the mirror. An additive
// field stores the sum of the gradients (in metres/metre), not a colour
// decal. Snap its moving origin to a texel so an old ring cannot swim.
export function reentry(positions,velocities,params,t,craft){
 const hits=[]
 for(let i=0;i<params.length/4;i++){
   const stamp=params[i*4],r=params[i*4+1],k=params[i*4+2]
   if(r<.018||r>.06||i%4!==0)continue
   const event=returnToSea(...positions.slice(i*3,i*3+3),...velocities.slice(i*3,i*3+3),stamp,k)
   if(!event||event[3]<.54)continue
   event[3]=Math.min(1.2,event[3]*r*r*242)
   hits.push(...event)
 }
 const texels=32,span=40
 const rt=new T.WebGLRenderTarget(span*texels,span*texels,{type:T.HalfFloatType,depthBuffer:false})
 const center={value:new T.Vector2()}
 const scene=new T.Scene(),eye=new T.Camera()
 const geo=new T.InstancedBufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
 geo.setIndex([0,1,2,2,3,0])
 geo.setAttribute('impact',new T.InstancedBufferAttribute(new Float32Array(hits),4))
 geo.instanceCount=hits.length/4
 const material=new T.ShaderMaterial({
   uniforms:{center,t},depthWrite:false,depthTest:false,transparent:true,
   blending:T.CustomBlending,blendEquation:T.AddEquation,blendSrc:T.OneFactor,blendDst:T.OneFactor,
   vertexShader:`
     uniform float t;
     uniform vec2 center;
     attribute vec4 impact;
     varying vec2 delta;
     varying vec2 wave;
     void main(){
       float age=t-impact.z;
       if(age<0.||age>.94){
         gl_Position=vec4(3.,3.,3.,1.);
         return;
       }
       delta=position.xy*(.42+.31*age);
       wave=vec2(age,impact.w);
       gl_Position=vec4((impact.xy-center+delta)*${2/span},0.,1.);
     }`,
   fragmentShader:`
     varying vec2 delta;
     varying vec2 wave;
     void main(){
       float r=length(delta),age=wave.x;
       float fall=exp(-3.85*age)*smoothstep(0.,.042,age)*(1.-smoothstep(.72,.94,age));
       // Dispersive train behind the first crest, g / (2 omega) group velocity.
       float d=r-.307*age;
       float slope=.21*fall*wave.y*exp(-42.*d*d)*sin(26.*r-15.97*age);
       gl_FragColor=vec4(slope*delta/max(r,.014),0.,0.);
     }`
 })
 const patch=new T.Mesh(geo,material)
 patch.frustumCulled=false;scene.add(patch)
 return {
   uniforms:{rain:{value:rt.texture},pool:center,period:{value:span}},
   update(renderer){
     center.value.set(0,Math.round((craft.z-9)*texels)/texels)
     renderer.setRenderTarget(rt)
     renderer.clear()
     if(t.value>-.25&&t.value<8.5)renderer.render(scene,eye)
   }
 }
}
