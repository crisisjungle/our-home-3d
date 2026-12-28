import {resolveSkyline} from './iceland/resolve.js'
import {codeWorld} from './code-world/world.js'
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export const p=(x,y,z)=>new T.Vector3(x,z,-y);
export const Y=new T.Vector3(0,1,0);
function unpackHome(){
 const node=document.getElementById('model'),raw=atob(node.textContent.trim());node.remove();
 const bytes=new Uint8Array(raw.length);
 for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);
 return new Blob([bytes])
}
export async function readHome(scene,archive=unpackHome()){
 const buf=await new Response(archive.stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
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
 return {objects,rayTargets,archive}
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
 const floatColor=renderer.extensions.has('EXT_color_buffer_float')
 const rt=new T.WebGLRenderTarget(1,1,{depthBuffer:true,depthTexture:new T.DepthTexture(1,1),type:floatColor?T.HalfFloatType:T.UnsignedByteType})
 const code=codeWorld(renderer,camera)
 const fs=new T.Scene(),fc=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const shade=new T.ShaderMaterial({
 uniforms:{smoothScenery:{value:false},tex:{value:rt.texture},dep:{value:rt.depthTexture},ip:{value:camera.projectionMatrixInverse},sz:{value:new T.Vector2()}},
 vertexShader:`varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`uniform sampler2D tex,dep;uniform mat4 ip;uniform vec2 sz;varying vec2 u;
 ${resolveSkyline}
 vec3 pos(vec2 a){vec4 v=ip*vec4(a*2.-1.,texture2D(dep,a).r*2.-1.,1.);return v.xyz/v.w;}
 void main(){
 vec3 c=texture2D(tex,u).rgb;
 vec3 P=pos(u);
 vec3 n=normalize(cross(dFdx(P),dFdy(P)));
 if(smoothScenery&&texture2D(dep,u).r>=1.)c=clearEdge(c,u);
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
 function resolution(w,h,dpr=1){
   camera.aspect=w/h;camera.fov=w<h?78:67;camera.updateProjectionMatrix()
   renderer.setPixelRatio(dpr);renderer.setSize(w,h,false)
   rt.setSize(Math.floor(w*dpr),Math.floor(h*dpr));shade.uniforms.sz.value.set(rt.width,rt.height)
 }
 function size(){
   const w=innerWidth,h=innerHeight
   resolution(w,h,Math.min(devicePixelRatio,1.5,Math.sqrt(2650000/(w*h))))
 }
 size();addEventListener('resize',size)
 let full=!!floatColor,landscape=null,fraction=1,nightMode=false
 const originalBackground=scene.background
 const warm=new T.Color(0xffaf71),cool=new T.Color(0x99e2e4)
 const fillColors=lights.map(l=>l.color.clone())
 function illuminate(){
   const night=nightMode?1:landscape?.lightMix.z||0,dusk=nightMode?0:landscape?.lightMix.y||0
   const dim=night+.5*dusk
   hemi.intensity=(.22+1.22*fraction)*(1-.77*dim)+.39*night*fraction
   hemi.color.setHex(0xfff9ef).lerp(cool,night*.91)
   key.intensity=(.27+1.15*fraction)*(1-.95*dim)
   key.color.setHex(0xfff5e1).lerp(warm,dusk).lerp(cool,night)
   lights.forEach((l,i)=>{
     const window=i<2
     l.color.copy(fillColors[i]).lerp(window?cool:warm,dim*.92)
     let intensity=fills[i][3]
     intensity*=.23+.77*fraction
     if(landscape&&window)intensity*=i===0?.31:.76
     l.intensity=intensity*(1-(window?.96:.91)*dim)
   })
 }
 // Compile and upload the first exterior view off screen during the atlas
 // transition, including objects that are invisible from inside the house.
 function prepareFlight(drawExterior){
   const previous=renderer.getRenderTarget(),dirty=renderer.shadowMap.needsUpdate
   const target=full?rt:new T.WebGLRenderTarget(16,9)
   try{
     renderer.setRenderTarget(target)
     renderer.shadowMap.needsUpdate=false
     drawExterior()
   }finally{
     renderer.setRenderTarget(previous)
     renderer.shadowMap.needsUpdate=dirty
     if(target!==rt)target.dispose()
   }
 }
 // The nearby city moves relative to the house as we travel. Preserve its
 // own world frame so a letter on a tower stays on that tower around a bend.
 const streetEye=camera.clone(false)
 function streets(district){
   const {sky,ship,pivot,frame,flightLayer}=district
   const visible=ship.visible,dirty=renderer.shadowMap.needsUpdate
   streetEye.copy(camera,false)
   streetEye.near=.23;streetEye.updateProjectionMatrix()
   streetEye.layers.set(flightLayer)
   try{
     renderer.shadowMap.needsUpdate=false
     ship.visible=false
     renderer.render(scene,streetEye)
     code.remember(rt,streetEye,frame)
     ship.visible=visible
     renderer.autoClear=false
     renderer.clearDepth()
     scene.background=null
     pivot.visible=sky.visible=false
     renderer.shadowMap.needsUpdate=dirty
     renderer.render(scene,camera)
   }finally{
     scene.background=originalBackground
     pivot.visible=sky.visible=true;ship.visible=visible
     renderer.autoClear=true
   }
 }
 let lit=null
 function draw(instruments){
   const coding=code.active
   if(full||coding)renderer.setRenderTarget(rt)
   let lens=camera
   if(landscape){
     illuminate()
     landscape.render(renderer,camera)
     if(coding&&!landscape.sharedDepth)code.remember(rt,landscape.eye)
     // Keep the window and all home props on a separate depth range. A
     // centimetre-scale near plane cannot resolve the fjord 20 km away.
     renderer.autoClear=false
     if(!landscape.sharedDepth)renderer.clearDepth()
     lens=landscape.homeCamera(camera)
   }
   shade.uniforms.ip.value=lens.projectionMatrixInverse
   if(coding&&!landscape&&code.district)streets(code.district)
   else renderer.render(scene,lens)
   renderer.autoClear=true
   const accumulated=landscape?.exposure?.(renderer,full||coding?rt:null,fc)
   if(lit&&(!coding||code.progress===1)){lit.dispose();lit=null}
   if(coding){
     const shipEye=lens
     if(landscape?.sharedDepth)lens=landscape.eye
     if(instruments)lens=instruments(rt)||lens
     if(code.progress<1&&full){
       // Use exactly the same contact shadows and colour response up to
       // the advancing front, even on the very first and last frames.
       lit??=new T.WebGLRenderTarget(1,1,{depthBuffer:false,type:rt.texture.type})
       lit.setSize(rt.width,rt.height)
       shade.uniforms.ip.value=lens.projectionMatrixInverse
       shade.uniforms.tex.value=accumulated??rt.texture
       renderer.setRenderTarget(lit);renderer.render(fs,fc)
       shade.uniforms.tex.value=rt.texture
     }
     code.finish(rt,lens,accumulated,lit?.texture,shipEye)
   }else if(full){
     shade.uniforms.tex.value=accumulated??rt.texture
     renderer.setRenderTarget(null);renderer.render(fs,fc)
     shade.uniforms.tex.value=rt.texture
   }
 }
 return {camera,renderer,scene,prepareFlight,code,resolution,
 setLight(level,night=false){
   fraction=level
   if(night!==nightMode){
     nightMode=night
     originalBackground.set(night?0x14243e:0xc5ddec)
     const city=new Set()
     scene.traverse(m=>{if(m.material?.name==='city')city.add(m.material)})
     for(const m of city){
       m.color.setScalar(night?.062:1)
       if(night)m.emissive.setRGB(.009,.017,.041)
       else m.emissive.setRGB(.43,.55,.64)
     }
   }
   illuminate()
 },
 backdrop(view){shade.uniforms.smoothScenery.value=!!view?.smoothEdges;landscape=view;scene.background=view?null:originalBackground;illuminate()},
 shadow(){renderer.shadowMap.needsUpdate=true},
 draw,
 quality(){full=!full;return full}}
}
