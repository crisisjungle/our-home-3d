import * as T from 'three'
import {shared} from './light.js'

// A millimetre-scale wire soon projects to less than one sample. Widen
// its support in camera space, then integrate only the actual wire width
// over each pixel. The far fence fades instead of resolving into dots.
const vertex=`
  attribute vec4 span;
  attribute vec3 tint;
  uniform float screenHeight;
  varying vec3 p,N,wireColor;
  varying vec2 edge;
  void main(){
    p=position;
    wireColor=tint;
    vec4 eye=modelViewMatrix*vec4(position,1.);
    vec3 t=mat3(modelViewMatrix)*span.xyz;
    vec2 dir=t.xy*(-eye.z)+eye.xy*t.z;
    vec2 side=vec2(-dir.y,dir.x)/max(.000001,length(dir));
    float pixel=2.*max(.01,-eye.z)/(screenHeight*projectionMatrix[1][1]);
    edge=vec2(span.w+sign(span.w)*pixel,abs(span.w));
    eye.xy+=edge.x*side;
    N=normalize(cameraPosition-p+vec3(.0,.001,.0));
    gl_Position=projectionMatrix*eye;
  }
`
const fragment=shared+`
  varying vec3 wireColor;
  varying vec2 edge;
  void main(){
    float d=edge.x,r=edge.y;
    float aa=max(.00001,.92*length(vec2(dFdx(d),dFdy(d))));
    float cover=smoothstep(-aa,aa,d+r)-smoothstep(-aa,aa,d-r);
    cover*=smoothstep(.015,.052,r/aa);
    if(cover<.003)discard;
    vec3 ray=p-cameraPosition;
    vec3 col=surface(wireColor,normalize(N+vec3(0.,.39,0.)),.71);
    gl_FragColor=vec4(air(col,normalize(ray),length(ray)),cover);
    #include <colorspace_fragment>
  }
`

export function wireSpans(scene,uniforms,name){
  const points=[],tint=[],spans=[],indices=[]
  const color=new T.Color()
  function add(a,b,r,tone,sag=0){
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2],count=sag?4:1
    color.setHex(tone)
    for(let i=0;i<=count;i++){
      const u=i/count,k=points.length/3
      for(const width of [-r,r]){
        points.push(a[0]+dx*u,a[1]+dy*u-4*sag*u*(1-u),a[2]+dz*u)
        spans.push(dx,dy-4*sag*(1-2*u),dz,width)
        tint.push(color.r,color.g,color.b)
      }
      if(i)indices.push(k-2,k-1,k,k,k-1,k+1)
    }
  }
  function finish(){
    if(!indices.length)return
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
    geo.setAttribute('span',new T.Float32BufferAttribute(spans,4))
    geo.setAttribute('tint',new T.Float32BufferAttribute(tint,3))
    geo.setIndex(indices)
    const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment,
      side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true})
    const mesh=new T.Mesh(geo,material)
    mesh.name=name
    scene.add(mesh)
    return mesh
  }
  return {add,finish}
}
