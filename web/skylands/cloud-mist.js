import * as T from 'three'
import {random} from '../outside-art.js'
import {sampler} from './sky-volume.js'
import {flowShader,cloudWake} from './cloud-wake.js'

const {smoothstep,lerp}=T.MathUtils

// The main cloud deck sits behind the cliffs. These sparse, lower banks
// float in the navigable gaps, in front of the cliffs and below the peaks.
// Each row holds the centre, three radii (metres) and density.
const valley=[
  [-24,9,207,90,21,33,.78],[48,17,231,49,24,32,.55],
  [-194,33,738,69,31,57,.83],[-93,-31,1057,77,27,63,.71]
]
const stratus=[
  [-28,10,173,77,25,34,.89],[27,19,191,38,22,31,.73],
  [-104,38,231,69,32,47,.67],[199,74,-311,121,54,79,.92]
]

// Integrate the real path length through a deformed ellipsoid. Rendering
// its far shell also works when the pilot looks around *inside* a cloud.
const bankVertex=`
attribute vec4 centre;
attribute vec3 radius;
varying vec3 world,axes,eye;
varying vec4 core;
#ifdef LOCAL_HAZE
varying float projectedZ;
#endif
void main(){
  // The district is translated and rotated around the house. Express the
  // camera in cloud coordinates for both the main view and reflected eyes.
  eye=-(modelViewMatrix[3].xyz*mat3(modelViewMatrix));
  core=centre;axes=radius;
  world=core.xyz+position*(axes+vec3(13.));
  #ifdef LOCAL_HAZE
  projectedZ=projectionMatrix[3].z;
  core.w*=1.-smoothstep(LOCAL_HAZE*.32,LOCAL_HAZE,distance(eye,core.xyz));
  if(core.w<.001){gl_Position=vec4(2.,2.,2.,1.);return;}
  #endif
  gl_Position=projectionMatrix*modelViewMatrix*vec4(world,1.);
}`
const bankFragment=flowShader+`
uniform highp sampler3D grain;
uniform vec3 lightMix,sunDir;
uniform float seconds;
varying vec3 world,axes,eye;
varying vec4 core;
#ifdef LOCAL_HAZE
varying float projectedZ;
#endif
float billow(vec3 p){
  return .54*texture(grain,p*.0035).r+.31*texture(grain,p.zxy*.0092).r+
    .15*texture(grain,p.yzx*.026).r;
}
void main(){
  vec3 ray=normalize(world-eye);
  vec3 margin=axes+vec3(12.);
  vec3 dir=ray/margin,o=(eye-core.xyz)/margin;
  float a=dot(dir,dir),b=dot(o,dir);
  float d=b*b-a*(dot(o,o)-1.);
  if(d<=0.)discard;
  float start=max(0.,(-b-sqrt(d))/a);
  float stride=((-b+sqrt(d))/a-start)/float(BANK_STEPS);
  float jitter=.4+.2*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))));
  float depth=start+stride*jitter;
  float dusk=lightMix.y,halo=pow(max(0.,dot(ray,sunDir)),6.);
  vec3 shadow=mix(vec3(.16,.28,.53),vec3(.23,.073,.24),dusk);
  vec3 shine=mix(vec3(1.61,1.53,1.48),vec3(2.04,.96,.47),dusk);
  shadow=mix(shadow,vec3(.005,.014,.031),lightMix.z);
  shine=mix(shine,vec3(.065,.157,.169),lightMix.z);
  float alpha=0.;
  float weightedDepth=0.;
  vec3 light=vec3(0.);
  for(int i=0;i<BANK_STEPS;i++){
    vec3 p=eye+ray*depth;
    vec4 wake=wakeAt(p);
    vec3 local=p-wake.xyz-core.xyz;
    vec3 r=local/axes;
    r.y+=.17*sin(.073*local.x+.049*local.z)-.14*cos(.062*local.z-.027*local.x);
    float q=dot(r,r);
    if(q<1.){
      vec3 domain=local+core.xyz*.24+vec3(.89,.38,-.54)*seconds;
      float n=billow(domain);
      float contour=.76-.61*q+2.01*(n-.46);
      float fog=smoothstep(.3,.79,contour)*(1.-smoothstep(.46,1.,q));
      fog*=core.w*(1.+wake.w)*smoothstep(1.,6.,depth);
      float litSide=n-texture(grain,(domain+sunDir*9.)*.0035).r;
      float sun=clamp(.34+.39*r.y+.27*dot(r,sunDir)+.8*litSide+.36*halo+.31*wake.w,0.,1.);
      float weight=(1.-alpha)*(1.-exp(-.03*fog*stride));
      light+=mix(shadow,shine,sun)*weight;
      weightedDepth+=depth*weight;
      alpha+=weight;
    }
    depth+=stride;
  }
  #ifdef LOCAL_HAZE
  // A building behind a bank can stand in front of its empty rear shell.
  // Test at the depth of the scattering air, keeping foreground roads,
  // walls and the interior opaque even when the eye is inside a cloud.
  if(alpha<.002)discard;
  float ratio=length(world-eye)*alpha/weightedDepth;
  gl_FragDepth=clamp(gl_FragCoord.z+.5*projectedZ*gl_FragCoord.w*(ratio-1.),0.,1.);
  #endif
  gl_FragColor=vec4(light/max(.001,alpha),alpha);
  #include <colorspace_fragment>
}`

function banks(scene,uniforms,list,range){
  const centre=new T.InstancedBufferAttribute(new Float32Array(list.length*4),4).setUsage(T.DynamicDrawUsage)
  const geometry=new T.InstancedBufferGeometry()
  const shell=new T.SphereGeometry(1,24,16)
  geometry.setAttribute('position',shell.attributes.position)
  geometry.setIndex(shell.index)
  shell.dispose()
  geometry.setAttribute('centre',centre)
  geometry.setAttribute('radius',new T.InstancedBufferAttribute(new Float32Array(list.flatMap(p=>p.slice(3,6))),3))
  geometry.instanceCount=list.length
  const defines={BANK_STEPS:globalThis.matchMedia?.('(pointer: coarse)').matches?12:20}
  if(range)defines.LOCAL_HAZE=range.toFixed(1)
  const material=new T.ShaderMaterial({uniforms,defines,vertexShader:bankVertex,fragmentShader:bankFragment,
    transparent:true,side:T.BackSide,depthWrite:false})
  const mesh=new T.Mesh(geometry,material)
  mesh.name='随风移动的低云';mesh.frustumCulled=false;mesh.renderOrder=7
  scene.add(mesh)
  const noise=sampler(uniforms.grain.value)
  function tick(){
    const t=uniforms.seconds.value
    for(let i=0;i<list.length;i++){
      const [x,y,z,,,,d]=list[i]
      centre.setXYZW(i,x-15*Math.sin(.103*t+i),y+2.1*Math.sin(.31*t+i),
        z-8.3*Math.sin(.117*t+i),d)
    }
    centre.needsUpdate=true
  }
  tick()
  function at(x,y,z){
    let opacity=0
    for(let i=0;i<list.length;i++){
      const dx=x-centre.getX(i),dy=y-centre.getY(i),dz=z-centre.getZ(i)
      const [,,,a,b,c,d]=list[i]
      if(Math.abs(dx)>a||Math.abs(dy)>b*1.31||Math.abs(dz)>c)continue
      const ry=dy/b+.17*Math.sin(.073*dx+.049*dz)-.14*Math.cos(.062*dz-.027*dx)
      const q=(dx/a)**2+ry**2+(dz/c)**2
      if(q>=1)continue
      const t=uniforms.seconds.value
      const u=dx+centre.getX(i)*.24+.89*t,v=dy+centre.getY(i)*.24+.38*t,w=dz+centre.getZ(i)*.24-.54*t
      const n=.54*noise(u*.0035,v*.0035,w*.0035)+.31*noise(w*.0092,u*.0092,v*.0092)+
        .15*noise(v*.026,w*.026,u*.026)
      opacity+=(1-opacity)*d*smoothstep(.76-.61*q+2.01*(n-.46),.3,.79)*(1-smoothstep(q,.46,1))
    }
    return opacity
  }
  return {at,tick,centres:centre,banks:list,dispose(){mesh.removeFromParent();geometry.dispose();material.dispose()}}
}

// Small wisps of entrained condensate remain visible after the hull pulls
// out of a bank. Emit by actual distance travelled, not by frame count.
function vortices(scene,uniforms,air){
  const max=192,rand=random(75583)
  const geometry=new T.InstancedBufferGeometry()
  const quad=new T.PlaneGeometry(2,2)
  geometry.setAttribute('position',quad.attributes.position)
  geometry.setIndex(quad.index)
  quad.dispose()
  function stream(name,width){
    const attr=new T.InstancedBufferAttribute(new Float32Array(width*max),width).setUsage(T.DynamicDrawUsage)
    geometry.setAttribute(name,attr)
    return attr
  }
  const pos=stream('centre',3),shape=stream('shape',4),flow=stream('flow',3)
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 shape;
      attribute vec3 centre,flow;
      varying vec4 wisp;
      varying vec2 uvw;
      void main(){
        vec4 mv=modelViewMatrix*vec4(centre,1.);
        uvw=position.xy;wisp=shape;
        wisp.y*=smoothstep(1.,4.+shape.x,-mv.z);
        // Near the lens a fading wisp can occupy the full viewport. Cull
        // all four vertices once its contribution is below one colour step.
        if(wisp.y<.003){gl_Position=vec4(2.,2.,2.,1.);return;}
        vec2 d=(mat3(modelViewMatrix)*flow).xy;
        // Stretch along projected flight, with no undefined orientation
        // or sudden texture flip when looking exactly along the wake.
        mv.xy+=(position.xy+1.4*d*dot(d,position.xy))*shape.x;
        gl_Position=projectionMatrix*mv;
      }`,
    fragmentShader:`
      uniform highp sampler3D grain;
      uniform vec3 lightMix;
      varying vec4 wisp;
      varying vec2 uvw;
      void main(){
        float c=cos(wisp.z),s=sin(wisp.z);
        vec2 uv=mat2(c,s,-s,c)*uvw;
        vec3 q=vec3(uv*.23,wisp.w);
        float n=.57*texture(grain,q).r+.28*texture(grain,2.6*q).r+.15*texture(grain,5.4*q).r;
        float d=dot(uv,uv);
        float alpha=(1.-smoothstep(.0,.98,d))*smoothstep(.22,.61,n-.13*d)*wisp.y;
        vec3 shade=mix(vec3(.23,.34,.54),vec3(.43,.17,.18),lightMix.y);
        vec3 tint=mix(vec3(1.51,1.59,1.72),vec3(2.12,1.13,.55),lightMix.y);
        shade=mix(shade,vec3(.009,.024,.034),lightMix.z);
        tint=mix(tint,vec3(.094,.179,.212),lightMix.z);
        float sun=clamp(.5+1.4*(n-.41)+.32*uvw.y,0.,1.);
        gl_FragColor=vec4(mix(shade,tint,sun),alpha);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name='穿云卷起的碎雾';mesh.frustumCulled=false;mesh.renderOrder=8;mesh.visible=false
  scene.add(mesh)
  const fragments=[]
  let carry=0
  function emit(start,end,v,dt){
    // At full boost the trail is much longer. Spread its samples so even
    // a continuous crossing of the main cloud deck leaves room for new
    // condensate at the bow while old fragments dissipate behind us.
    const spacing=.93+.36*smoothstep(v.speed,48,79)
    const span=v.speed*dt/spacing,len=Math.hypot(v.vx,v.vz)
    const c=len>.1?v.vz/len:1,s=len>.1?v.vx/len:0
    const nose=len>.1?12+len*.1:0
    carry+=span
    while(carry>=1){
      carry--
      if(fragments.length>=max){carry=0;break}
      const k=1-carry/span,side=rand()<.5?-1:1
      const roof=rand()<.48
      const r=side*(roof?6+rand()*2.2:1.1+rand()*3.8)
      const x=lerp(start.x,end.x,k)+r*c+nose*s,y=lerp(start.y,end.y,k)+(roof?5:-13)+rand()*7
      const z=lerp(start.z,end.z,k)-r*s+nose*c
      const density=air(x,y,z)
      if(density<.02)continue
      fragments.push({x,y,z,side,c,s,age:-dt*k,time:1.6+rand()*.98,
        size:1.19+rand()*2.42,spin:rand()*6.28,v,strength:Math.sqrt(density)*Math.min(1,v.speed/36)})
    }
  }
  function tick(dt,active){
    let n=0
    if(!active){fragments.length=0;carry=0}
    for(const a of fragments){
      a.age+=dt
      const t=a.age,k=t/a.time
      if(k>=1)continue
      const v=a.v,drag=.42*(1-Math.exp(-t*1.76))
      const turn=t*3.8+a.spin*.17+.49*Math.cos(.09*a.x+.18*a.z)
      const push=a.side*((1-Math.exp(-t*2.1))*7+Math.sin(turn)*4*smoothstep(t,0,.44))
      pos.setXYZ(n,a.x+v.wx*t+v.vx*drag+a.c*push,a.y+v.vy*drag+3*t-3.1*Math.cos(turn),
        a.z+v.wz*t+v.vz*drag-a.s*push)
      flow.setXYZ(n,v.vx/v.speed,v.vy/v.speed,v.vz/v.speed)
      const alpha=.55*a.strength*smoothstep(t,0,.12)*(1-smoothstep(k,.16,1))
      shape.setXYZW(n,a.size*(1+2.1*k),alpha,a.side*turn,a.spin+.15*t)
      fragments[n++]=a
    }
    fragments.length=n;mesh.visible=n>0
    geometry.instanceCount=n
    if(n)pos.needsUpdate=shape.needsUpdate=flow.needsUpdate=true
  }
  return {emit,tick,dispose(){mesh.removeFromParent();geometry.dispose();material.dispose()}}
}

export function cloudInteraction(scene,uniforms,cliffs,base){
  return cloudBanks(scene,uniforms,cliffs?valley:stratus,base)
}

export function cloudBanks(scene,uniforms,list,base,range){
  const layer=banks(scene,uniforms,list,range)
  function coverageAt(x,y,z){
    if(!base)return layer.at(x,y,z)
    const a=base(x,y,z)
    return a+(1-a)*layer.at(x,y,z)
  }
  const wake=cloudWake(coverageAt)
  Object.assign(uniforms,wake.uniforms)
  const wisps=vortices(scene,uniforms,coverageAt)
  function tick(dt,f){
    layer.tick()
    const continuous=wake.tick(dt,f,wisps.emit)
    wisps.tick(dt,continuous)
  }
  return {tick,coverageAt,mistAt:wake.mistAt,field:{centres:layer.centres,banks:layer.banks,uniforms},
    dispose(){wake.dispose();wisps.dispose();layer.dispose()}}
}
