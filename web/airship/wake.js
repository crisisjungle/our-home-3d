import * as T from 'three'
import {random} from '../outside-art.js'
import {gridSize,cell,waveField} from './waves.js'

const n=gridSize,width=(n-1)*cell,Y=new T.Vector3(0,1,0)
const {sin,cos,min}=Math
const pale=`
  uniform vec3 lightMix;
  vec3 whitewater(){
    return vec3(1.02,1.26,1.34)*lightMix.x+vec3(1.19,.81,.65)*lightMix.y+vec3(.17,.43,.48)*lightMix.z;
  }`
function surface(uniforms){
  const geometry=new T.PlaneGeometry(width,width,n-1,n-1).rotateX(-Math.PI/2)
  const map=new T.BufferAttribute(new Float32Array(4*n*n),4).setUsage(T.DynamicDrawUsage)
  geometry.setAttribute('wave',map)
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
    vertexShader:`
     attribute vec4 wave;
     uniform vec2 gridCenter;
     varying vec4 ripple;
     varying vec2 xy,local;
     void main(){
       ripple=wave;
       vec3 p=position;
       // The far ocean is a separate pass. Keep the optical trough at the
       // interface, and give every positive crest its physical elevation.
       p.y=.037+max(0.,wave.x);
       local=position.xz;
       xy=local+gridCenter;
       gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
     }`,
    fragmentShader:pale+`
     uniform float elapsed,contact;
     uniform vec2 center;
     varying vec4 ripple;
     varying vec2 xy,local;
     float hash(vec2 p){
       vec3 a=fract(p.xyx*vec3(.109,.113,.093));
       a+=dot(a,a.zxy+26.7);return fract((a.x+a.y)*a.z);
     }
     float noise(vec2 p){
       vec2 i=floor(p),f=fract(p);
       f=f*f*(3.-2.*f);
       return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),
                  mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);
     }
     void main(){
       float slope=length(ripple.yz);
       float crest=max(.0,ripple.x);
       float energy=clamp(slope*2.9+abs(ripple.x)*1.32+ripple.w,0.,1.);
       vec2 delta=xy-center;
       float shadow=(1.-smoothstep(1.4,9.3,length(delta)))*contact;
       if(energy+shadow<.012)discard;
       vec2 a=xy*.84+elapsed*vec2(.21,.09);
       float swash=noise(a)+.45*noise(4.2*a-elapsed*.36)+.29*noise(11.2*a);
       float froth=clamp(.97*ripple.w+.38*slope+.15*crest,0.,1.);
       float bubbles=smoothstep(.38,1.06,froth*.91+swash-.79);
       float wash=clamp(froth*(.13+.91*bubbles)+.37*smoothstep(.17,.65,crest)*swash,0.,1.);
       float shine=smoothstep(-.26,.23,ripple.y+.51*ripple.z+.13*(swash-.69));
       vec3 col=mix(vec3(.009,.09,.144)*(.24+.76*lightMix.x),whitewater()*.39,shine);
       col=mix(col,whitewater(),wash);
       col*=1.-.72*shadow*(1.-wash);
       float alpha=clamp(.54*energy+.67*wash+.54*shadow,0.,.95);
       alpha*=1.-smoothstep(37.,51.,max(abs(local.x),abs(local.y)));
       gl_FragColor=vec4(col,alpha);
       #include <colorspace_fragment>
     }`
  })
  material.forceSinglePass=true
  const mesh=new T.Mesh(geometry,material)
  mesh.name='船波 · 推浪与回流';mesh.renderOrder=5
  return {mesh,update(field){field.output(map.array);map.needsUpdate=true}}
}

// Spray is drawn beside the hull so the far-side droplets can be occluded
// by the timber. Integrate positions in world metres, including air drag.
function jets(uniforms){
  const capacity=1320,rng=random(475719)
  const geometry=new T.InstancedBufferGeometry()
  geometry.setIndex([0,1,2,0,2,3])
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  const attr=()=>new T.InstancedBufferAttribute(new Float32Array(4*capacity),4).setUsage(T.DynamicDrawUsage)
  const drops=attr(),travel=attr()
  geometry.setAttribute('drop',drops);geometry.setAttribute('travel',travel)
  const material=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      attribute vec4 drop,travel;
      varying vec2 point;
      varying float opacity,fluff;
      void main(){
        vec4 p=modelViewMatrix*vec4(drop.xyz,1.);
        vec2 vel=(modelViewMatrix*vec4(travel.xyz,0.)).xy;
        vec2 normal=normalize(vel+vec2(.0001));
        point=position.xy;
        float r=drop.w;
        fluff=step(.155,r);
        float size=r+min(1.,r*13.)*.008*min(13.,length(vel))*(1.-fluff);
        p.xy+=normal*point.y*size+vec2(normal.y,-normal.x)*point.x*r;
        opacity=travel.w*smoothstep(.61,2.7,-p.z);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:pale+`
      varying vec2 point;
      varying float opacity,fluff;
      void main(){
        float d=dot(point,point);
        float fog=max(.0,1.-d);
        float a=mix(1.-smoothstep(.095,1.,d),fog*fog*.27,fluff);
        gl_FragColor=vec4(whitewater()*(1.08-.27*point.y),opacity*a);
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.name='入水飞沫 · 双舷浪花';mesh.renderOrder=7
  mesh.layers.set(4);mesh.frustumCulled=false
  const live=Array.from({length:capacity},()=>({}))
  let count=0,remainder=0
  function update(dt,f,field){
    const m=f.motion,c=cos(f.yaw),s=sin(f.yaw),speed=f.speed
    const surge=min(1,Math.abs(speed)/36)
    let j=0
    for(let i=0;i<count;i++){
      const a=live[i]
      a.age+=dt
      a.x+=a.vx*dt;a.z+=a.vz*dt;a.y+=a.vy*dt-4.905*dt*dt
      const drag=Math.exp(-dt*(a.r>.155?1.82:.65))
      a.vx*=drag;a.vz*=drag;a.vy-=dt*9.81
      if(a.y<0||a.age>a.life){
        if(a.r>.09&&a.r<.155&&a.y<0)field.disturb(a.x,a.z,1.05,-.025,.14)
        continue
      }
      live[i]=live[j];live[j++]=a
    }
    count=j
    remainder+=min(1,m.wet*2.4)*surge*dt*896
    const wake=Math.floor(remainder)
    remainder-=wake
    const burst=Math.round(840*m.splash)
    for(let i=0;i<wake+burst&&count<capacity;i++){
      const splash=i<burst,a=live[count++]
      const side=rng()>.5?1:-1
      const angle=rng()*Math.PI*2
      // A fraction of the breaking lip is flung *ahead* of the prow. It
      // catches the windscreen and falls away as the house overtakes it.
      const bow=rng()<(splash?.16:.23)
      const u=bow?side*(1.34+1.72*rng()):splash?sin(angle)*4.3:side*(2.52+1.41*rng())
      const dir=speed<0?-1:1
      const v=bow?dir*(5.91+.9*rng()):splash?cos(angle)*6.05:dir*(5.87-rng()*2.58)
      const strength=splash?m.splash:surge
      const lift=(splash?10.55:7.15)*((bow?.42:.22)+.63*rng())*(.49+.61*strength)
      const outward=bow?side*(3.7*rng()-.54):(splash?sin(angle):side)*(2.1+7.8*rng())*(.41+.81*strength)
      const along=bow?speed+dir*(7.7+8.8*rng()):splash?cos(angle)*(3+7*rng())+speed*.37:speed*(.12+.49*rng())
      a.age=0;a.life=bow?.43+.53*rng():.36+rng()*1.34
      a.x=f.x+c*u+s*v;a.z=f.z+c*v-s*u;a.y=.14+rng()*.39
      a.vx=c*outward+s*along;a.vz=c*along-s*outward;a.vy=lift
      a.r=bow?.009+.046*rng():rng()<.25?.26+.64*rng():.023+.095*rng()
    }
    for(let i=0;i<count;i++){
      const a=live[i],phase=a.age/a.life
      drops.setXYZW(i,a.x,a.y,a.z,a.r*(a.r>.155?.8+phase:1-.51*phase))
      travel.setXYZW(i,a.vx,a.vy,a.vz,min(1,(1-phase)*2.7))
    }
    for(const a of [drops,travel]){
      a.clearUpdateRanges();a.addUpdateRange(0,count*4);a.needsUpdate=true
    }
    geometry.instanceCount=count;mesh.visible=count>0
    mesh.rotation.y=-f.yaw
    mesh.position.set(-f.x,-m.waterGap,-f.z).applyAxisAngle(Y,-f.yaw)
  }
  return {mesh,update}
}

export function waterWake(world,rig,base,f){
  const field=waveField(f.x,f.z)
  const center=new T.Vector2(),gridCenter=new T.Vector2()
  const uniforms={elapsed:{value:0},contact:{value:0},center:{value:center},gridCenter:{value:gridCenter},
    lightMix:{value:world.lightMix||new T.Vector3(1,0,0)}}
  const water=surface(uniforms),spray=jets(uniforms)
  const space=world.scene||world.group
  space.add(water.mesh);rig.group.add(spray.mesh)
  if(!world.scene)water.mesh.layers.enable(4)
  let age=0
  function update(dt,f){
    const m=f.motion
    if(m.frozen)return
    age=m.wet>.009||m.splash?0:age+dt
    const x=world.craft?.x??f.x,z=world.craft?.z??f.z
    center.set(f.x,f.z)
    field.tick(dt,f)
    gridCenter.set(field.x,field.z)
    uniforms.elapsed.value=field.time
    uniforms.contact.value=1-T.MathUtils.smoothstep(m.waterGap,1,11)
    water.mesh.position.set(x-f.x+field.x,(world.craft?.y??base+f.alt)-m.waterGap,z-f.z+field.z)
    water.update(field)
    spray.update(dt,f,field)
  }
  function dispose(){
    for(const {mesh} of [water,spray]){
      mesh.removeFromParent();mesh.material.dispose();mesh.geometry.dispose()
    }
  }
  return {update,dispose,field,get age(){return age},get count(){return spray.mesh.geometry.instanceCount}}
}
