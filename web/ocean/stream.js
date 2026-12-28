import * as T from 'three'
import {seeded} from './chart.js'
import {radialPass} from '../airship/rush.js'

const {smoothstep,clamp}=T.MathUtils
const {sin,cos,max,min,exp}=Math

// The filament is a string of vortices shed from each fin, expressed
// relative to the swimmer. Preserve the *history* of the bend, even when
// a fast depth transfer compresses hundreds of metres into a second.
const knots=48,lifetime=1.03
function filaments(){
  const geometry=new T.BufferGeometry(),attributes=[],indices=[]
  const cords=new T.BufferAttribute(new Float32Array(knots*12),3).setUsage(T.DynamicDrawUsage)
  for(let s=0;s<2;s++)for(let i=0;i<knots;i++){
    const q=s*knots*2+i*2,u=i/(knots-1)
    attributes.push(-1,u,1,u)
    if(i)indices.push(q-2,q-1,q,q-1,q+1,q)
  }
  geometry.setIndex(indices)
  geometry.setAttribute('uv',new T.Float32BufferAttribute(attributes,2))
  geometry.setAttribute('position',cords)
  const amount={value:0},clock={value:0},air={value:0}
  const material=new T.ShaderMaterial({
    uniforms:{amount,clock,air},transparent:true,depthWrite:false,side:T.DoubleSide,
    forceSinglePass:true,blending:T.AdditiveBlending,
    vertexShader:`
      varying vec2 cell;
      void main(){cell=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      varying vec2 cell;
      uniform float amount,clock,air;
      void main(){
        float t=cell.y;
        float phase=19.*t-clock*3.;
        float x=cell.x+.12*t*sin(1.39*phase);
        float glow=exp(-x*x*5.);
        float trace=1.-smoothstep(0.,.14+.5*fwidth(x),abs(x));
        float curl=exp(-21.*abs(x-.28-.14*sin(phase)))+exp(-26.*abs(x+.29+.16*cos(phase*.74)));
        float a=pow(max(0.,1.-t),1.57)*smoothstep(0.,.048,t);
        gl_FragColor=vec4(mix(vec3(.11,.68,.95),vec3(.86,.975,1.),max(trace,air)),amount*a*(.38*glow+.51*trace+.29*curl));
      }`
  })
  const mesh=new T.Mesh(geometry,material)
  mesh.frustumCulled=false;mesh.name='舷侧尾涡';mesh.renderOrder=8
  return {mesh,cords,amount,clock,air}
}

function spray(){
  const n=330,random=seeded(34678)
  const g=new T.BufferGeometry(),p=[],uv=[]
  for(let i=0;i<n;i++){
    p.push(0,0,0)
    uv.push(random(),random(),random(),random())
  }
  const pos=new T.Float32BufferAttribute(p,3).setUsage(T.DynamicDrawUsage)
  const data=new T.Float32BufferAttribute(uv,4)
  g.setAttribute('seed',data)
  g.setAttribute('position',pos)
  const u={amount:{value:0},elapsed:{value:0},radius:{value:1}}
  const material=new T.ShaderMaterial({
    uniforms:u,transparent:true,depthWrite:false,blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec4 seed;
      uniform float amount,elapsed,radius;
      varying float light;
      void main(){
        float k=fract(seed.x+elapsed*(.74+.18*seed.z));
        vec4 p=modelViewMatrix*vec4(position,1.);
        float z=max(.001,-p.z);
        float size=radius*(3.7+17.*pow(seed.w,4.))/z;
        gl_PointSize=clamp(size,.7,17.);
        light=amount*(.26+.68*seed.y)*pow(1.-k,1.34)*smoothstep(0.,.08,k)*smoothstep(.09,.35,z/radius);
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying float light;
      void main(){
        vec2 p=gl_PointCoord-.5;
        float k=length(p);
        float rim=1.-smoothstep(.015,.117,abs(k-.368));
        float sparkle=1.-smoothstep(.012,.149,length(p+vec2(.137,.294)));
        gl_FragColor=vec4(.714,.94,1.,light*(rim*.79+sparkle+.19*(1.-smoothstep(.1,.46,k))));
      }`
  })
  const mesh=new T.Points(g,material)
  mesh.renderOrder=9;mesh.frustumCulled=false;mesh.name='推进器微泡'
  return {mesh,u,pos,data}
}

// Long, sparse streaks at the periphery. View-space velocity is important
// here: a vertical dive must not feel like an ordinary forward swim.
function slip(){
  const random=seeded(1499),g=new T.InstancedBufferGeometry(),seeds=[]
  g.instanceCount=210
  for(let i=0;i<g.instanceCount;i++)seeds.push(random(),random(),random(),random())
  g.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seeds),4))
  g.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,-1,1,0,1,1,0],3))
  g.setIndex([0,1,2,1,3,2])
  const u={amount:{value:0},flow:{value:new T.Vector3()},travel:{value:new T.Vector3()}}
  const material=new T.ShaderMaterial({
    uniforms:u,side:T.DoubleSide,forceSinglePass:true,transparent:true,depthWrite:false,
    blending:T.AdditiveBlending,
    vertexShader:`
      attribute vec4 seed;
      varying vec2 band;
      varying float brightness;
      uniform float amount;
      uniform vec3 flow,travel;
      void main(){
        vec3 d=mod(seed.xyz*16.-travel+8.,16.)-8.;
        float w=position.y;
        float size=(.21+.99*seed.w)*amount;
        vec4 p=viewMatrix*vec4(d+cameraPosition-flow*size*w,1.);
        vec3 vel=mat3(viewMatrix)*flow;
        vec2 dir=vel.xy*p.z-vel.z*p.xy;
        p.xy+=normalize(vec2(dir.y,-dir.x)+.0001)*position.x*(.0007+.0015*seed.w)*max(1.,-p.z);
        float r=length(d);
        band=position.xy;
        brightness=(1.-smoothstep(4.6,7.7,r))*amount*(.087+.41*seed.w)*smoothstep(.38,1.3,-p.z);
        brightness*=smoothstep(.24,.86,length(p.xy)/max(.01,-p.z));
        gl_Position=projectionMatrix*p;
      }`,
    fragmentShader:`
      varying vec2 band;
      varying float brightness;
      void main(){
        gl_FragColor=vec4(.63,.89,1.,brightness*(1.-abs(band.x))*(1.-band.y));
      }`
  })
  const mesh=new T.Mesh(g,material)
  mesh.frustumCulled=false;mesh.renderOrder=9;mesh.name='掠过的细流'
  return {mesh,u}
}

export function undercurrent(scene,pilot,avatar,reduce){
  const tails=filaments(),foam=spray(),lane=slip()
  const root=new T.Group()
  root.add(tails.mesh,foam.mesh,lane.mesh)
  root.name='速度与水流'
  scene.add(root)
  const v=new T.Vector3(),side=new T.Vector3(),normal=new T.Vector3(),fromEye=new T.Vector3()
  const drift=new T.Vector3(),flow=new T.Vector3(),heading=new T.Vector3()
  const tangent=new T.Vector3(),lastNormal=new T.Vector3(),tmp=new T.Vector3()
  const path=Array.from({length:knots*2},()=>new T.Vector3())
  const info={cockpit:false,mask:.17,velocity:flow,motion:{rush:0,cloud:0,time:0}}
  let age=0,prev=-1,amount=0,lens,fresh=true
  function update(dt,camera,chase,hide,cloud=0){
    const p=pilot.position,{size,speed}=avatar.form,sub=!avatar.index
    const rate=pilot.speed/speed
    if(avatar.form.id==='whale'&&camera.position.y>-.16)hide=true
    const wet=1-smoothstep(p.y,.05,.5)
    const air=sub?smoothstep(p.y,.64,3.08):0
    const wind=smoothstep(pilot.speed,5,41)*(.74+.24*cloud)
    const desired=hide?0:wet*(.24*smoothstep(rate,.05,1)+.76*pilot.boost)*(1-.53*(pilot.passing||0))+air*wind
    if(prev!==avatar.index||hide){prev=avatar.index;amount=age=0;fresh=true}
    amount+=(desired-amount)*(1-exp(-dt*7.9))
    const a=reduce?0:amount
    root.visible=a>.003
    info.motion.rush=clamp((a-.21)*.74,0,.62)
    info.motion.cloud=cloud
    info.mask=chase?.172:.085
    if(!root.visible){age=0;fresh=true;return}
    age+=dt
    info.motion.time=age
    v.copy(pilot.velocity).normalize()
    if(age===dt)flow.copy(v)
    else if(v.lengthSq())flow.lerp(v,1-exp(-10*dt)).normalize()
    lane.mesh.visible=info.motion.rush>.008
    lane.u.amount.value=info.motion.rush*1.33
    lane.u.flow.value.copy(flow)
    lane.u.travel.value.addScaledVector(flow,dt*(6.8+11*a))
    tails.mesh.visible=chase
    foam.mesh.visible=chase&&camera.position.y<.04
    tails.air.value=air
    tails.mesh.renderOrder=air?14:8
    lane.mesh.renderOrder=air?14:9
    if(!chase){fresh=true;return}
    tails.amount.value=a*(sub?1:.68)
    tails.clock.value=age
    foam.u.amount.value=a*(sub?1:.47)
    foam.u.elapsed.value=age;foam.u.radius.value=size
    foam.mesh.position.copy(p);tails.mesh.position.copy(p)
    heading.set(0,0,-1).applyQuaternion(avatar.root.quaternion)
    // A directed jet starts aft even when the pilot is looking across a
    // cliff. The surrounding streaks still follow actual travel direction.
    const aft=.22+.53*smoothstep(rate,5,14)+.44*smoothstep(-flow.dot(heading),.06,.76)
    drift.copy(flow).lerp(heading,min(.84,aft)).normalize().multiplyScalar(-dt*min(pilot.speed,size*5.6))
    const step=dt*(knots-1)/lifetime
    fromEye.subVectors(camera.position,p)
    for(let j=0;j<2;j++){
      const off=j*knots
      if(air>.1)side.set(j?.29:-.29,.17,.54).applyQuaternion(avatar.root.quaternion)
      else avatar.trailingEdge(j,side)
      // Advect a fixed-duration history, including fractional samples.
      // Each knot stays the same age at 20, 60 or 120 frames per second.
      for(let i=knots-1;i>=0;i--){
        const f=i/(knots-1),q=path[off+i]
        if(fresh||!i)q.copy(side)
        else if(dt){
          const lo=Math.floor(i-step),k=min(1,i/step)
          if(lo<0)tmp.lerpVectors(side,path[off],k)
          else tmp.lerpVectors(path[off+lo],path[off+lo+1],i-step-lo)
          q.copy(tmp).addScaledVector(drift,k)
          q.y+=k*dt*size*(.05+.123*f)
        }
      }
      for(let i=0;i<knots;i++){
        const f=i/(knots-1),q=path[off+i]
        tangent.subVectors(path[off+min(i+1,knots-1)],path[off+max(0,i-1)])
        if(tangent.lengthSq()<1e-12)tangent.copy(heading).negate()
        normal.subVectors(fromEye,q).cross(tangent).normalize()
        if(i&&normal.dot(lastNormal)<0)normal.negate()
        lastNormal.copy(normal)
        normal.multiplyScalar(size*(.028+.119*f))
        v2.copy(q).addScaledVector(normal,sin(age*6.3-f*12+j)*f*.89)
        tails.cords.setXYZ((off+i)*2,v2.x-normal.x,v2.y-normal.y,v2.z-normal.z)
        tails.cords.setXYZ((off+i)*2+1,v2.x+normal.x,v2.y+normal.y,v2.z+normal.z)
      }
    }
    fresh=false
    if(!foam.mesh.visible){tails.cords.needsUpdate=true;return}
    for(let i=0;i<foam.data.count;i++){
      const k=foam.data.getX(i)+age*(.74+.18*foam.data.getZ(i))
      const u=k-Math.floor(k),off=knots*(i%2)
      const t=u*(knots-1),ix=Math.floor(t),p=path[off+ix]
      const r=(.017+.18*u)*foam.data.getY(i)*size,theta=age*2.71+foam.data.getZ(i)*6.283
      v2.copy(p).lerp(path[off+ix+1],t-ix)
      foam.pos.setXYZ(i,v2.x+r*cos(theta),v2.y+r*sin(theta)+u*u*.46*size,v2.z+r*cos(theta*.7))
    }
    tails.cords.needsUpdate=foam.pos.needsUpdate=true
  }
  const v2=new T.Vector3()
  function finish(renderer,camera){
    if(info.motion.rush<.046)return
    if(!lens)lens=radialPass()
    lens.draw(renderer,camera,info)
  }
  return {update,finish,root}
}

