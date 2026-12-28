import * as T from 'three'

// A feeding spiral in a plane oblique to the dive path. The axial cord,
// hanging polyps and bells share the same displacement at their attachment.
export function spiral(scene,random){
  const center=new T.Vector3(0,-110,-139),group=new T.Group()
  group.position.copy(center);scene.add(group)
  const time={value:0}
  const common=`
    uniform float time;
    varying float phase,alpha,tail;
    vec3 drift(vec3 p,float u,float v){
      phase=u;
      tail=v;
      p+=vec3(.24*sin(30.*u+time*.48),.35*cos(17.*u+time*.56),.23*sin(time*.69+24.*u));
      p+=v*vec3(.38*sin(time*.61+u*80.+v*2.),0.,.18*cos(u*24.+time));
      vec4 mv=modelViewMatrix*vec4(p,1.);
      alpha=(1.-smoothstep(12.,46.,length(mv.xyz)))*smoothstep(.1,1.,length(mv.xyz));
      return mv.xyz;
    }`
  const fragment=`
    uniform float time;
    varying float phase,alpha,tail;
    void main(){
      float pulse=pow(.5+.5*cos(time*1.64-phase*17.),10.);
      vec3 tint=mix(vec3(1.,.39,.12),vec3(1.,.91,.56),pulse);
      float light=(.52+pulse*.41)*alpha;
      #ifdef GLOW
        float r=length(gl_PointCoord-.5);
        light*=.095*pow(max(0.,1.-2.*r),2.);
      #elif defined(THREAD)
        light*=.64-.58*tail;
      #else
        light*=.55+.43*tail;
      #endif
      gl_FragColor=vec4(tint,light);
    }`
  function material(defines,vertexShader){
    return new T.ShaderMaterial({defines,uniforms:{time},transparent:true,depthWrite:false,
      blending:T.AdditiveBlending,vertexShader:common+vertexShader,fragmentShader:fragment})
  }
  const line=[],glow=[],N=720
  const buds=new T.InstancedMesh(new T.SphereGeometry(1,7,5),material({},`
    attribute float along;
    void main(){
      vec3 p=(instanceMatrix*vec4(position,1.)).xyz;
      gl_Position=projectionMatrix*vec4(drift(p,along,.5+.5*position.y),1.);
    }`),N)
  const along=[],unit=new T.Object3D()
  let last
  for(let i=0;i<N;i++){
    const u=i/(N-1),a=u*14.8,r=3.35+u*6.8+.24*Math.cos(3*a)
    const x=r*Math.cos(a),h=r*Math.sin(a)
    const point=new T.Vector3(x,h*.66+.74*Math.sin(2*a),-h*.76+.66*Math.sin(2*a))
    const s=.034+.055*random()
    unit.position.copy(point);unit.scale.set(s*.66,s*(1.2+random()),s*.73)
    unit.rotation.z=.6*Math.cos(72*u)+.52*random()
    unit.updateMatrix();buds.setMatrixAt(i,unit.matrix);along.push(u)
    if(last)line.push(...last,(i-1)/(N-1),0,...point,u,0)
    last=point
    if(i%2)continue
    glow.push(...point,u,0)
    const len=.27+1.38*random()**2,bend=random()-.5
    let anchor=point
    for(let j=1;j<=9;j++){
      const v=j/9
      const q=new T.Vector3(x+bend*v+.08*Math.sin(v*7+i)*v,point.y-len*v,point.z+.14*Math.sin(v*4+a)*v)
      line.push(...anchor,u,(j-1)/9,...q,u,v)
      anchor=q
    }
  }
  buds.geometry.setAttribute('along',new T.InstancedBufferAttribute(new Float32Array(along),1))
  group.add(buds)
  function geometry(array){
    const g=new T.BufferGeometry(),data=new T.InterleavedBuffer(new Float32Array(array),5)
    g.setAttribute('position',new T.InterleavedBufferAttribute(data,3,0))
    g.setAttribute('uv',new T.InterleavedBufferAttribute(data,2,3))
    return g
  }
  const vertex=`void main(){
    vec3 p=drift(position,uv.x,uv.y);
    gl_Position=projectionMatrix*vec4(p,1.);
    gl_PointSize=clamp(1240./max(1.,-p.z),2.,116.);
  }`
  group.add(new T.LineSegments(geometry(line),material({THREAD:1},vertex)),
    new T.Points(geometry(glow),material({GLOW:1},vertex)))
  return (t,camera)=>{
    group.visible=camera.position.distanceToSquared(center)<60*60
    group.rotation.y=.13*Math.sin(t*.27)
    time.value=t
  }
}
