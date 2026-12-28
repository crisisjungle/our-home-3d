import * as T from 'three'
import {random} from '../outside-art.js'

// One draw, narrow strips in local metres. The paths bow around the hull
// and fan out in turns. Their phase integrates actual airspeed.
export function slipstream(){
  const rng=random(884516),count=152,steps=15
  const geometry=new T.InstancedBufferGeometry(),seed=[],p=[],indices=[]
  for(let i=0;i<count;i++)seed.push(rng(),rng(),rng(),rng())
  for(let j=0;j<=steps;j++){
    p.push(-1,j/steps,0,1,j/steps,0)
    const i=j*2
    if(j)indices.push(i-2,i-1,i,i,i-1,i+1)
  }
  geometry.setAttribute('seed',new T.InstancedBufferAttribute(new Float32Array(seed),4))
  geometry.setAttribute('position',new T.Float32BufferAttribute(p,3))
  geometry.setIndex(indices);geometry.instanceCount=count
  const motion=new T.Vector4(),flow=new T.Vector2(),tone=new T.Vector3(),water={value:500},push={value:0}
  const air=new T.Matrix3(),side=new T.Vector3(),up=new T.Vector3(),along=new T.Vector3()
  const material=new T.ShaderMaterial({
    transparent:true,depthWrite:false,side:T.DoubleSide,
    uniforms:{motion:{value:motion},flow:{value:flow},air:{value:air},tone:{value:tone},water,push},
    vertexShader:`
      attribute vec4 seed;
      uniform vec4 motion;
      uniform vec2 flow;
      uniform mat3 air;
      uniform float water,push;
      varying float fade,across;
      void main(){
        float u=position.y;
        float r=5.4+19.*seed.x;
        float a=seed.y*6.283185;
        vec2 dir=vec2(cos(a),sin(a));
        float z=51.-99.*fract(seed.z+motion.x*(.86+.22*seed.w)/99.)-u*(2.7+15.*seed.w*motion.y);
        float tail=max(0.,-z);
        float deflect=exp(-.0055*z*z)*(2.1+1.6*seed.w);
        vec2 offset=dir*(r+deflect);
        offset.x+=.0037*flow.x*tail*tail;
        offset+=dir*(.29+.41*flow.y)*sin(.29*z+motion.z*2.+a);
        offset+=vec2(-dir.y,dir.x)*sin(.18*z+a+motion.z*2.4)*min(1.,tail*.07)*(.78+1.2*flow.y);
        vec3 point=air*vec3(offset,z)+vec3(0.,3.+11.*seed.w,0.);
        across=position.x;
        vec4 p=modelViewMatrix*vec4(point,1.);
        vec3 tangent=(modelViewMatrix*vec4(air*vec3(.0074*flow.x*tail,0.,-1.),0.)).xyz;
        vec2 v=tangent.xy*p.z-tangent.z*p.xy;
        vec2 acrossView=normalize(vec2(v.y,-v.x)+vec2(.0001));
        p.xy+=acrossView*across*(.016+.028*seed.z+.023*flow.y+.00063*abs(p.z));
        fade=sin(3.14159*u)*smoothstep(0.,19.,49.-abs(z))*(.047+.22*seed.w)*motion.w;
        fade*=smoothstep(.18,4.2,point.y+water);
        gl_Position=projectionMatrix*p;
        float offAxis=abs(gl_Position.x/gl_Position.w)*projectionMatrix[1][1]/projectionMatrix[0][0];
        fade*=mix(1.,smoothstep(.19,.66,offAxis),push);
      }`,
    fragmentShader:`
      varying float fade,across;
      uniform vec3 tone;
      void main(){
        vec3 col=vec3(1.3,1.58,1.82)*tone.x+vec3(1.59,1.08,.79)*tone.y+vec3(.33,.65,.79)*tone.z;
        gl_FragColor=vec4(col,fade*(1.-smoothstep(.05,1.,abs(across))));
        #include <colorspace_fragment>
      }`
  })
  material.forceSinglePass=true
  const mesh=new T.Mesh(geometry,material)
  mesh.name='舷侧气流';mesh.frustumCulled=false;mesh.layers.set(4)
  const reduced=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)')
  function update(dt,f,light){
    const m=f.motion
    mesh.visible=!!(m&&f.external&&!m.frozen&&!m.sightseeing&&m.airSpeed>13)
    if(!mesh.visible)return
    // Align the ribbons with the full relative velocity. A rapid descent
    // blows them up past the windows even with the throttle at zero.
    along.set(-m.windX,m.vertical,f.speed-m.windZ)
    if(along.lengthSq()<.001)along.set(0,0,1)
    along.normalize()
    if(Math.abs(along.x)<.99)side.set(1,0,0)
    else side.set(0,0,1)
    side.addScaledVector(along,-side.dot(along)).normalize()
    up.crossVectors(along,side)
    air.set(side.x,up.x,along.x,side.y,up.y,along.y,side.z,up.z,along.z)
    motion.x+=dt*m.airSpeed
    motion.y=m.surge+.44*(m.rush||0);motion.z=m.time
    motion.w=(m.surge+.78*(m.rush||0))*(reduced?.matches?.22:1)*(f.cockpit?1.15:1.27)
    push.value=f.cockpit?0:m.rush||0
    water.value=Math.min(500,m.waterGap)
    flow.set(f.turn,m.cloud)
    tone.copy(light)
  }
  return {mesh,update,dispose(){geometry.dispose();material.dispose()}}
}
