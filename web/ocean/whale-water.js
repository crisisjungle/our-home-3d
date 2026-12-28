import * as T from 'three'
import {seeded} from './chart.js'
import {finPoint,flukeRows,pectoralRows} from './pod.js'

// Distinct from the breaker at the surface. Each rivulet leaves a moving
// point on the animal and inherits that point's velocity, including roll.
// After release the drops are in world space, under gravity and air drag.
export function runoff(scene){
  const random=seeded(31781),count=1152
  const geometry=new T.InstancedBufferGeometry()
  geometry.setAttribute('position',new T.Float32BufferAttribute([-1,-1,0,1,-1,0,1,1,0,-1,1,0],3))
  geometry.setIndex([0,1,2,0,2,3])
  const field=()=>new T.InstancedBufferAttribute(new Float32Array(count*4),4).setUsage(T.DynamicDrawUsage)
  const origin=field(),speed=field(),time={value:0}
  geometry.setAttribute('origin',origin)
  geometry.setAttribute('speed',speed)
  const mesh=new T.Mesh(geometry,new T.ShaderMaterial({
    uniforms:{time},transparent:true,depthWrite:false,
    vertexShader:`
      uniform float time;
      attribute vec4 origin,speed;
      varying vec2 p;
      varying float opacity;
      void main(){
        float age=time-origin.w;
        float size=speed.w;
        float life=.37+size*.48;
        if(age>life||age<0.||cameraPosition.y<-.1){
          gl_Position=vec4(-2.,-2.,0.,1.);
          return;
        }
        float drag=1.2-.77*size;
        float travel=(1.-exp(-drag*age))/drag;
        vec3 world=origin.xyz+speed.xyz*travel;
        world.y-=4.905*age*age;
        vec3 v=speed.xyz*exp(-drag*age);
        v.y-=9.81*age;
        vec4 eye=viewMatrix*vec4(world,1.);
        vec3 vel=mat3(viewMatrix)*v;
        vec2 screen=vel.xy-vel.z*eye.xy/min(-.1,eye.z);
        vec2 axis=normalize(screen+vec2(.0001,0.));
        vec2 right=vec2(axis.y,-axis.x);
        float r=.006+.014*size;
        float tail=min(.11,length(screen)*.008);
        eye.xy+=right*position.x*r+axis*position.y*(r+tail);
        p=position.xy;
        opacity=(.54+.4*size)*(1.-smoothstep(.22,1.,age/life))
          *smoothstep(.03,.29,world.y)*smoothstep(.35,1.,-eye.z);
        gl_Position=projectionMatrix*eye;
      }
    `,
    fragmentShader:`
      varying vec2 p;
      varying float opacity;
      void main(){
        float falloff=1.-smoothstep(.04,1.,dot(p,p));
        vec3 tint=mix(vec3(.51,.77,.88),vec3(1.4,1.5,1.6),falloff);
        gl_FragColor=vec4(tint,falloff*opacity);
        #include <colorspace_fragment>
      }
    `
  }))
  mesh.name='胸鳍和尾叶沥下的水珠'
  mesh.renderOrder=11.54
  mesh.visible=mesh.frustumCulled=false
  scene.add(mesh)
  const emitters=[]
  for(const side of [-1,1]){
    for(const rows of [flukeRows,pectoralRows]){
      const tail=rows===flukeRows
      for(const [z,x,,h,y] of rows.slice(1)){
        emitters.push({x,y:tail?y:y-.63*h,z:side*z,span:tail?.83:1.18,prev:new T.Vector3()})
      }
    }
    for(const [x,z] of [[1.1,1.29],[2.7,1.32],[4.7,1.1],[6.6,.72]]){
      emitters.push({x,y:-.19,z:side*z,span:.54,prev:new T.Vector3()})
    }
  }
  let index=0
  const tip=new T.Vector3(),velocity=new T.Vector3(),p=new T.Vector3()
  function hide(){
    mesh.visible=false
  }
  function update(body,dt,clock,swim){
    if(!dt)return
    const first=!mesh.visible
    if(first)time.value=index=geometry.instanceCount=0
    mesh.visible=true
    time.value+=dt
    body.updateWorldMatrix(true,false)
    const before=index
    for(const e of emitters){
      finPoint(tip,e.x,e.y,e.z,clock,swim).applyMatrix4(body.matrixWorld)
      if(first||tip.y<.04){
        e.prev.copy(tip);e.age=0;e.amount=random()
        continue
      }
      if(e.age>=e.span)continue
      // Accumulate fractional births and interpolate between poses so
      // slow displays leave continuous trails at the ROV's sample rate.
      const wet=1-e.age/e.span
      const n=dt*97*wet
      e.amount+=n
      velocity.subVectors(tip,e.prev).multiplyScalar(1/dt).clampLength(0,20)
      while(e.amount>=1){
        e.amount--
        const f=e.amount/n
        p.copy(tip).lerp(e.prev,f)
        const share=.38+random()*.53,spread=.47+1.38*random()
        const k=index++%count
        origin.setXYZW(k,p.x,p.y,p.z,time.value-f*dt)
        speed.setXYZW(k,velocity.x*share+(random()-.5)*spread,
          velocity.y*share-.32-random()*spread,velocity.z*share+(random()-.5)*spread,
          random()*(.5+.5*wet))
      }
      e.prev.copy(tip)
      e.age+=dt
    }
    geometry.instanceCount=Math.min(count,index)
    if(index!==before)origin.needsUpdate=speed.needsUpdate=true
  }
  return {update,hide}
}
