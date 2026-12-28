import * as T from 'three'
import {type} from './letters.js'
import {depthGLSL} from './surface.js'
import {random} from '../outside-art.js'
import {flowShader} from '../skylands/cloud-wake.js'
import {spillways} from '../skylands/rock-mesas.js'
import {jets,jetPath,jetDrift} from '../skylands/fall-course.js'
import {limit,contactSpray} from './contact.js'
import {gridSize,cell} from '../airship/waves.js'

// Letter sprites have 3D trajectories. The solid surfaces were rendered
// through two depth ranges, so clip each glyph against the matching range
// per fragment (particularly important at the window and in the cockpit).
const particleVertex=/*glsl*/`
uniform mat4 flightToEye,flightLens;
#ifdef THREAD
uniform float threadWeight;
#endif
uniform vec3 hull,course;
uniform float pixels,seconds,clock,reveal;
varying vec4 symbol;
void writePoint(vec3 p,float span,float gain,float id){
  vec4 view=flightToEye*vec4(p,1.);
  gl_Position=flightLens*view;
  float size=span*pixels*.5*flightLens[1][1]/max(.01,-view.z);
  float maxSize=clamp(pixels*.037,20.,95.);
  gain*=smoothstep(.5,4.8,-view.z)*(1.-smoothstep(maxSize,maxSize*2.8,size));
  // Clear a small optical path where the observer looks at the house.
  vec4 aim=flightLens*flightToEye*vec4(hull+vec3(0.,10.,0.),1.);
  float core=length((gl_Position.xy/max(.1,-view.z)-aim.xy/max(1.,aim.w))*vec2(1.74,1.));
  gain*=mix(.43,1.,smoothstep(.23,.71,core))*smoothstep(.16,.38,reveal);
  #ifdef THREAD
  gain*=threadWeight;
  #else
  if(gain<.006||size<.31){
    gl_Position=vec4(2.,2.,2.,1.);gl_PointSize=1.;return;
  }
  #endif
  gl_PointSize=clamp(size,1.,maxSize);
  symbol=vec4(-view.z,gain*min(1.,size),id,gl_PointSize);
}
`
const particleFragment=/*glsl*/`
${type}
${depthGLSL}
uniform vec2 px;
uniform bool sealed;
varying vec4 symbol;
void main(){
  vec2 uv=gl_FragCoord.xy*px;
  if(sealed&&layered&&textureLod(nearDepth,uv,0.).r<1.)discard;
  if(readZ(uv)<symbol.x-.062)discard;
  #ifdef THREAD
  float lum=symbol.y;
  #else
  vec2 f=vec2(gl_PointCoord.x,1.-gl_PointCoord.y);
  vec2 t=(f-.5)*vec2(1.38,1.)+.5;
  float mask=letter(symbol.z,t,log2(38./symbol.w));
  float core=1.-smoothstep(.05,.57,length((f-.5)*vec2(1.62,1.)));
  float lum=mix(core,mask+.055*core,smoothstep(3.,8.,symbol.w))*symbol.y;
  #endif
  gl_FragColor=vec4(lum);
}`

const cloudVertex=particleVertex+flowShader+/*glsl*/`
uniform highp sampler3D grain;
uniform vec4 bank;
uniform vec3 radii;
attribute vec3 seed;
void main(){
  float u=seed.x,phase=seed.y+.32*seconds;
  vec3 local=position*radii;
  local.y-=radii.y*(.17*sin(.073*local.x+.049*local.z)-.14*cos(.062*local.z-.027*local.x));
  local+=vec3(1.65*cos(phase+position.z),1.31*sin(phase+position.x),.93*sin(phase-position.y));
  vec3 p=bank.xyz+local;
  vec3 domain=local+bank.xyz*.24+vec3(.89,.38,-.54)*seconds;
  float n=.54*texture(grain,domain*.0035).r+.31*texture(grain,domain.zxy*.0092).r
     +.15*texture(grain,domain.yzx*.026).r;
  float r=dot(position,position);
  float density=smoothstep(.16,.71,.76-.61*r+2.01*(n-.46))*(1.-smoothstep(.64,1.,r));
  vec4 a=wakeAt(p);
  // The displaced cells are the same vortices used by the volumetric
  // scattering pass. Bend the strands around both hull and canopy.
  p+=a.xyz*1.19;
  vec3 h=p-hull;
  vec3 t=h-vec3(0.,clamp(h.y,2.,23.),0.);
  float radius=mix(6.1,11.,smoothstep(7.,20.,h.y));
  float pressure=1.-smoothstep(.36,1.27,length(t)/radius);
  p+=normalize(t+vec3(.05))*pressure*radius*.91;
  float head=fract(u*.84+seed.y*.45-clock*.31);
  float glow=.17+.64*pow(head,4.)+.83*length(a.xyz)/9.+.37*pressure;
  writePoint(p,.63+seed.z*.52,.8*glow*density*sqrt(bank.w),floor(64.*seed.z));
}
`

const cascadeVertex=particleVertex+jetDrift+/*glsl*/`
attribute vec4 curve;
attribute vec3 tumble;
void main(){
  float span=sqrt(2.*curve.x/9.81);
  float s=fract(tumble.x+seconds/span);
  #ifdef THREAD
  if(gl_VertexID%2==1)s=max(0.,s-.0064);
  #endif
  float u=curve.w;
  vec3 p=position+vec3(s*s*(curve.z+2.*cos(u*.28+s)),-s*s*curve.x,
    -(curve.y+1.6*sin(s*6.+u*.17))*s);
  p=driftJet(p,88.+u+tumble.y*17.,s,seconds);
  // Evaluate where that parcel crossed the moving roof plane. Older
  // water remembers the gap until fresh jets fill it in from above.
  float wake=0.;
  for(int i=0;i<2;i++){
    float y=i==0?5.9:26.,r=i==0?6.6:9.7;
    float age=clamp((hull.y+y-p.y)/max(7.,9.81*s*span+course.y),0.,1.2);
    vec2 delta=p.xz-(hull.xz-course.xz*age)+vec2(0.,curve.y*age/span);
    float hit=(1.-smoothstep(r*.56,r+1.4,length(delta)))*
      (1.-smoothstep(.23,1.16,age))*(1.-smoothstep(-.25*r,r,p.y-hull.y-y));
    p.xz+=hit*normalize(delta+vec2(.01))*r*1.21;
    p.y+=hit*r*.36;
    wake=max(wake,hit);
  }
  float shine=.35+.36*pow(.5+.5*sin(.6*u+7.1*s-1.2*seconds),4.)+.61*wake;
  float knots=.47+.53*pow(fract(12.*tumble.x+u*2.),3.);
  float intensity=shine*knots*tumble.y*smoothstep(0.,.09,s)*(1.-smoothstep(.86,1.,s));
  writePoint(p,.79+.71*tumble.z+.41*s,intensity,floor(64.*tumble.z));
}
`
const sprayVertex=particleVertex+/*glsl*/`
attribute vec3 info;
void main(){writePoint(position,info.x,info.y,info.z);}
`
function points(scene,u,vertexShader,attr,weight=0,index=null){
  const geometry=new T.BufferGeometry()
  for(const [name,data] of Object.entries(attr))geometry.setAttribute(name,data)
  if(index)geometry.setIndex(index)
  const material=new T.ShaderMaterial({
    uniforms:weight?{...u,threadWeight:{value:weight}}:u,defines:weight?{THREAD:1}:{},
    vertexShader,fragmentShader:particleFragment,
    transparent:true,depthTest:false,depthWrite:false,blending:T.CustomBlending,
    blendSrc:T.OneFactor,blendDst:T.OneFactor,blendEquation:T.AddEquation})
  const mesh=weight?new T.LineSegments(geometry,material):new T.Points(geometry,material)
  mesh.frustumCulled=false
  scene.add(mesh)
  return mesh
}
function cloudStrands(scene,u,field){
  const rnd=random(77193),list=[]
  const {grain,wakeFlow,wakeLive,wakeMin,wakeScale}=field.uniforms
  for(const [i,row] of field.banks.entries()){
    const pos=[],seeds=[],index=[]
    const [, , ,rx,ry,rz]=row
    const count=Math.min(1560,Math.ceil((rx+rz)*ry*.82))
    for(let j=0;j<count;j++){
      const a=6.283*rnd(),r=Math.sqrt(rnd()),z=r*Math.cos(a),x=r*Math.sin(a)
      const y=(rnd()*2-1)*Math.sqrt(1-r*r),phase=rnd()*6.283,spin=rnd()*2-1
      const n=6+Math.floor(9*rnd())
      for(let k=0;k<n;k++){
        const f=(k/n-.5)*17
        if(k&&j%3!==0)index.push(pos.length/3-1,pos.length/3)
        pos.push(x+f/rx,y+(.41*spin*f+1.3*Math.sin(x*6+f*.19))/ry,z+3.4*Math.sin(phase+f*.097)/rz)
        seeds.push(k/n,phase,rnd())
      }
    }
    const bank=new T.Vector4()
    const mesh=points(scene,{...u,grain,wakeFlow,wakeLive,wakeMin,wakeScale,bank:{value:bank},radii:{value:new T.Vector3(rx,ry,rz)}},
      cloudVertex,{position:new T.Float32BufferAttribute(pos,3),seed:new T.Float32BufferAttribute(seeds,3)})
    const thread=points(scene,mesh.material.uniforms,cloudVertex,mesh.geometry.attributes,.67,index)
    list.push(()=>{bank.fromBufferAttribute(field.centres,i);mesh.visible=thread.visible=bank.w>0})
  }
  return ()=>list.forEach(update=>update())
}

function waterStrands(scene,u){
  const rnd=random(7416),pos=[],path=[],seed=[]
  for(const o of spillways)for(const jet of jets){
    const count=Math.ceil((jet[1]-jet[0])*o.w*.82)
    for(let i=0;i<count;i++){
      const q=jetPath(o,jet,o.w*T.MathUtils.lerp(jet[0],jet[1],(i+rnd()*.48)/count))
      const n=Math.round(195+rnd()*58),offset=rnd()
      for(let k=0;k<n;k++){
        pos.push(q.x,q.y,q.z)
        path.push(q.drop,q.run,q.slide,q.u)
        seed.push(offset+(k+rnd()*.12)/n,q.volume,rnd())
      }
    }
  }
  const attr={position:new T.Float32BufferAttribute(pos,3),
    curve:new T.Float32BufferAttribute(path,4),tumble:new T.Float32BufferAttribute(seed,3)}
  points(scene,u,cascadeVertex,attr)
  // One streak for every other drop. Both endpoints use the same jet,
  // including the displaced wake. Never connect the bottom back to the lip.
  const trails={}
  for(const [name,src] of Object.entries(attr)){
    const n=src.itemSize,values=src.array.slice(0,2*n*Math.floor(src.count/2))
    for(let i=0;i<values.length;i+=2*n)values.copyWithin(i+n,i,i+n)
    trails[name]=new T.BufferAttribute(values,n)
  }
  points(scene,u,cascadeVertex,trails,.66)
}

const unit=value=>({value})
export function streams(shared){
  const scene=new T.Scene(),cam=new T.Camera()
  const u={...shared,flightToEye:unit(new T.Matrix4()),flightLens:unit(null),hull:unit(new T.Vector3()),
    course:unit(new T.Vector3()),pixels:unit(1),seconds:unit(0),sealed:unit(false)}
  const data=new Uint8Array(gridSize**2*4),samples=new Float32Array(data.length)
  const surface=new T.DataTexture(data,gridSize,gridSize)
  surface.minFilter=surface.magFilter=T.LinearFilter
  surface.needsUpdate=true
  u.waves.value=surface
  let spray=null,streak=null,drift=null,bank=null,atlasID=null,active=false,vestige=null
  let slot=0
  const source=new T.Matrix4(),reaction=contactSpray((x,y,z,power)=>{
    u.pulses.value[slot].set(x,y,z,u.clock.value)
    u.energy.value[slot]=power
    slot=(slot+1)%u.pulses.value.length
  })
  function clear(){
    for(const o of [...scene.children]){
      o.geometry.dispose();o.material.dispose();scene.remove(o)
    }
    reaction.reset()
    u.energy.value.fill(0);slot=0
    spray=streak=bank=drift=atlasID=vestige=null;active=false
    u.waveOn.value=false
  }
  function update(dt,f,atlas){
    if(!atlas||!f?.active||f.hike){
      if(active)clear()
      return
    }
    const outside=atlas.outside,clouds=outside.cloudField
    if(bank!==clouds||atlasID!==atlas.id||!active){
      clear()
      active=true;bank=clouds;atlasID=atlas.id
      const stream=()=>new T.BufferAttribute(new Float32Array(limit*3),3).setUsage(T.DynamicDrawUsage)
      spray=points(scene,u,sprayVertex,{position:stream(),info:stream()})
      const pairs=()=>new T.BufferAttribute(new Float32Array(limit*6),3).setUsage(T.DynamicDrawUsage)
      streak=points(scene,u,sprayVertex,{position:pairs(),info:pairs()},.54)
      if(bank)drift=cloudStrands(scene,u,bank)
      if(atlasID==='cliffs')waterStrands(scene,u)
    }
    const land=outside.landscape,craft=land?.craft,m=f.motion
    u.seconds.value=clouds?.uniforms.seconds.value??m.time
    u.hull.value.set(f.x,f.alt+m.heave,f.z)
    const c=Math.cos(f.yaw),s=Math.sin(f.yaw)
    u.course.value.set(s*f.speed,m.vertical,c*f.speed)
    if(craft)source.makeTranslation(craft.x-f.x,craft.y-f.alt,craft.z-f.z)
    else source.makeRotationY(-f.yaw).setPosition(2.7-c*f.x+s*f.z,-f.alt,-.5-s*f.x-c*f.z)
    u.sealed.value=!f.external||f.cockpit
    drift?.()
    reaction.update(dt,f,atlas)
    const {position,info}=spray.geometry.attributes
    const trail=streak.geometry.attributes
    const list=reaction.particles
    for(let i=0;i<list.length;i++){
      const a=list[i],age=a.age/a.life
      position.setXYZ(i,a.x,a.y,a.z)
      const opacity=(a.kind===0?.68:a.kind===2?.71:a.kind===3?1.13:.93)*(1-T.MathUtils.smoothstep(age,.33,1))
      info.setXYZ(i,a.size,opacity,a.seed)
      const t=Math.min(a.age,.08)
      trail.position.setXYZ(i*2,a.x,a.y,a.z)
      trail.position.setXYZ(i*2+1,a.x-t*a.vx,a.y-t*a.vy,a.z-t*a.vz)
      trail.info.setXYZ(i*2,a.size,opacity,a.seed)
      trail.info.setXYZ(i*2+1,a.size,0,a.seed)
    }
    spray.geometry.setDrawRange(0,list.length)
    streak.geometry.setDrawRange(0,list.length*2)
    trail.position.needsUpdate=trail.info.needsUpdate=position.needsUpdate=info.needsUpdate=true
    const field=outside.wake?.field
    u.waveOn.value=!!field
    if(field){
      u.waveOrigin.value.set(field.x+(craft?craft.x-f.x:0),field.z+(craft?craft.z-f.z:0),1/(cell*gridSize))
      if(vestige!==field.time){
        field.output(samples)
        for(let i=0;i<data.length;i+=4){
          data[i]=Math.round(128+samples[i]*78)
          data[i+1]=Math.round(128+126*T.MathUtils.clamp(samples[i+1],-1,1))
          data[i+2]=Math.round(128+126*T.MathUtils.clamp(samples[i+2],-1,1))
          data[i+3]=Math.round(samples[i+3]*255)
        }
        surface.needsUpdate=true;vestige=field.time
      }
    }
  }
  function draw(renderer,lens,marks){
    if(!active||u.reveal.value<.16)return
    u.pixels.value=marks.height
    u.flightLens.value=lens.projectionMatrix
    u.flightToEye.value.multiplyMatrices(lens.matrixWorldInverse,source)
    const auto=renderer.autoClear
    renderer.autoClear=false
    try{renderer.render(scene,cam)}finally{renderer.autoClear=auto}
  }
  return {update,draw,dispose(){clear();surface.dispose()},get state(){return reaction.state}}
}
