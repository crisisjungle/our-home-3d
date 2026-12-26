import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export const p=(x,y,z)=>new T.Vector3(x,z,-y);
export const Y=new T.Vector3(0,1,0);
export async function readHome(scene){
 const node=document.getElementById('model'),raw=atob(node.textContent.trim());node.remove();
 const bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 const buf=await new Response(new Blob([bytes]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
 const gltf=await new GLTFLoader().parseAsync(buf,'');
 const objects=[],mats=new Set(),rayTargets=[];
 for(const mesh of [...gltf.scene.children]){
   const o=new T.Group(),d=mesh.userData
   o.position.copy(mesh.position);mesh.position.set(0,0,0);o.userData=d;o.name=d.label
   o.add(mesh);scene.add(o);objects[d.id]=o;
   o.initial=o.position.clone();o.original=o.quaternion.clone()
   mesh.traverse(m=>{
      if(!m.isMesh)return
      m.owner=o;mats.add(m.material)
      m.castShadow=!['outside','ceiling','wall','floor','decor'].includes(d.role)&&!m.material.transparent
      m.receiveShadow=d.role!=='outside'
      if(!['outside','decor'].includes(d.role))rayTargets.push(m)
   })
   if(o.name==='双门冰箱')mesh.traverse(m=>{
      if(m.material?.name!=='glass')return
      m.material=m.material.clone()
      Object.assign(m.material,{opacity:.48,transparent:true,roughness:.33,depthWrite:false,forceSinglePass:true})
   })
   if(/玻璃水杯|透明水杯/.test(o.name))mesh.traverse(m=>{
      if(m.material?.name!=='glass')return
      m.material=m.material.clone()
      Object.assign(m.material,{opacity:.33,roughness:.16,transparent:true,depthWrite:false,forceSinglePass:true})
   })
   o.extent=new T.Box3().setFromObject(o).getSize(new T.Vector3())
 }
 for(const m of mats){
   const style=m.name
   if(style==='glass'){m.depthWrite=false;m.opacity=.118;m.forceSinglePass=true}
   if(style==='metal'||style==='mirror'){m.metalness=style==='mirror'?.34:.49;m.roughness=.32}
   if(style==='city'){
     m.emissive.setRGB(.43,.55,.64)
     m.onBeforeCompile=shader=>{
       shader.vertexShader='varying vec3 facade;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n facade=(modelMatrix*vec4(position,1.)).xyz;')
       shader.fragmentShader='varying vec3 facade;\n'+shader.fragmentShader.replace('#include <emissivemap_fragment>',`
       #include <emissivemap_fragment>
       if(emissive.b<.08){
         vec2 q=vec2(facade.x+facade.z,facade.y+.537)/vec2(1.05,1.18);
         vec2 pane=abs(fract(q)-.5);
         float lit=fract(sin(dot(floor(q),vec2(5.689,2.257)))*1243.01);
         if(pane.x<.142&&pane.y<.173&&lit>.79)
            totalEmissiveRadiance=vec3(.52,.412,.271)*lit;
       }`)
     }
   }
   if(style==='screen')m.emissive.setRGB(.01,.015,.027)
   if(style==='wood'||style==='fabric'||style==='tile'){
     m.customProgramCacheKey=()=>style
     m.onBeforeCompile=shader=>{
       shader.vertexShader='varying vec3 vP;\n'+shader.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vP=position;')
       shader.fragmentShader='varying vec3 vP;\n'+noise+'\n'+shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n'+grain[style]);
     }
   }
 }
 return {objects,rayTargets}
}
const noise=`float hashP(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float nw(vec2 a){vec2 i=floor(a);vec2 f=fract(a);f=f*f*(3.-2.*f);return mix(mix(hashP(i),hashP(i+vec2(1,0)),f.x),mix(hashP(i+vec2(0,1)),hashP(i+1.),f.x),f.y);}`
const grain={
 wood:`vec2 wp=vec2(vP.x+.18*vP.y,vP.z+vP.y);
 wp.x+=.018*nw(wp*vec2(5.,2.))+.003*sin(wp.y*7.);
 float b=.58*nw(wp*vec2(48.,2.))+.32*nw(wp*vec2(156.,5.))+.10*nw(wp*vec2(500.,30.));
 diffuseColor.rgb*=.779+.345*b;`,
 fabric:`diffuseColor.rgb*=.92+.128*hashP(floor((vP.xz+vP.yy*.74)*485.));`,
 tile:`diffuseColor.rgb*=.935+.082*nw((vP.xy+vP.zy*.6)*5.);`
}
export function studio(canvas){
 const scene=new T.Scene();scene.background=new T.Color(0xc5ddec)
 const camera=new T.PerspectiveCamera(68,1,.022,90);camera.rotation.order='YXZ'
 const renderer=new T.WebGLRenderer({canvas,alpha:false,powerPreference:'high-performance',antialias:true})
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true
 const hemi=new T.HemisphereLight(0xfff9ef,0xf2d4c0,1.72);scene.add(hemi)
 const key=new T.DirectionalLight(0xfff5e1,1.79)
 key.position.copy(p(5.52,-2.79,11));key.target.position.copy(p(2.76,.4,0));scene.add(key,key.target)
 key.castShadow=true;key.shadow.mapSize.set(2048,2048)
 Object.assign(key.shadow.camera,{left:-5.7,right:5.7,bottom:-7,top:7,near:2,far:24})
 key.shadow.normalBias=.012;key.shadow.bias=-.00034;key.shadow.radius=3.4
 const fills=[[5.54,1.91,1.96,4.5,0xd6edff],[3.76,-4.79,1.83,4.2,0xf4fcff]]
 const lights=fills.map(([x,y,z,i,c])=>{let l=new T.PointLight(c,i,4.7,1.65);l.position.copy(p(x,y,z));scene.add(l);return l})
 // Depth-aware local contact shading, evaluated on the current frame including moved props.
 const rt=new T.WebGLRenderTarget(1,1,{depthBuffer:true,depthTexture:new T.DepthTexture(1,1),type:T.HalfFloatType})
 const fs=new T.Scene(),fc=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const shade=new T.ShaderMaterial({
 uniforms:{tex:{value:rt.texture},dep:{value:rt.depthTexture},ip:{value:camera.projectionMatrixInverse},sz:{value:new T.Vector2()}},
 vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`uniform sampler2D tex,dep;uniform mat4 ip;uniform vec2 sz;varying vec2 u;
 vec3 pos(vec2 a){vec4 v=ip*vec4(a*2.-1.,texture2D(dep,a).r*2.-1.,1.);return v.xyz/v.w;}
 void main(){
 vec3 c=texture2D(tex,u).rgb;
 vec3 P=pos(u);
 vec3 n=normalize(cross(dFdx(P),dFdy(P)));
 if(P.z> -10.){
 float oc=0.,span=clamp(.103*sz.y/-P.z,4.,96.);
 float a=6.283*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
 vec2 dir=vec2(cos(a),sin(a));
 for(int j=0;j<16;j++){
    float rad=1.45+span*(float(j)+.5)/16.;
    vec3 v=pos(u+dir*rad/sz)-P;
    float len=max(.00001,length(v));
    oc+=max(0.,dot(n,v)/len-.085-.0015/len)*smoothstep(0.,.008,len)*(1.-smoothstep(.015,.42,len));
    dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
 }
 c*=max(.32,1.-oc*.148);
 }
 c*=1.035;
 c=c/(.975+.176*c);
 c=min(c,vec3(.746))+.254*(1.-exp(-max(c-.746,0.)/.254));
 c*=1.01-.152*dot(u-.5,u-.5);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`
 })
 fs.add(new T.Mesh(new T.PlaneGeometry(2,2),shade))
 function size(){
   let w=innerWidth,h=innerHeight
   const dpr=Math.min(devicePixelRatio,1.5,Math.sqrt(2650000/(w*h)))
   camera.aspect=w/h;camera.fov=w<h?78:67;camera.updateProjectionMatrix()
   renderer.setPixelRatio(dpr);renderer.setSize(w,h,false)
   rt.setSize(Math.floor(w*dpr),Math.floor(h*dpr));shade.uniforms.sz.value.set(rt.width,rt.height)
 }
 size();addEventListener('resize',size)
 let twilight
 const city=new Set()
 let full=!!renderer.extensions.has('EXT_color_buffer_float')
 return {camera,renderer,scene,
 setLight(fraction,night=false){
   if(twilight!==night){
     twilight=night
     scene.background.set(night?0x14243e:0xc5ddec)
     if(!city.size)scene.traverse(m=>{if(m.material?.name==='city')city.add(m.material)})
     for(const m of city){
       m.color.setScalar(night?.062:1)
       if(night)m.emissive.setRGB(.009,.017,.041)
       else m.emissive.setRGB(.43,.55,.64)
     }
     key.color.set(night?0xb4ceff:0xfff5e1)
   }
   hemi.intensity=night?.05+.67*fraction:.22+1.22*fraction
   key.intensity=night?.074:.27+1.15*fraction
   lights.forEach((light,i)=>{light.intensity=fills[i][3]*(night?.036:.23+.77*fraction)})
 },
 shadow(){renderer.shadowMap.needsUpdate=true},
 draw(){if(full){renderer.setRenderTarget(rt);renderer.render(scene,camera);renderer.setRenderTarget(null);renderer.render(fs,fc)}else renderer.render(scene,camera)},
 quality(){full=!full;return full}}
}
