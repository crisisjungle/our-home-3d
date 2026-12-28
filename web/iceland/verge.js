import * as T from 'three'
import {inflateMap} from './decode.js'
import {random} from '../outside-art.js'
import {shared} from './light.js'

// Close-up summer sedges on the east bank. Each instance sits on the
// collision surface, on a 12.5 cm cover map measured from the aerial.
// Individual leaves, seed heads and buttercups are procedural details.
const stem=`
  attribute vec4 root;
  attribute vec4 tilt;
  attribute vec4 form;
  uniform float seconds;
  varying vec3 p,N;
  varying vec4 leaf;
  void main(){
    float a=tilt.z+form.x;
    vec2 side=vec2(cos(a),sin(a));
    vec2 forward=vec2(-side.y,side.x);
    float scale=1.-smoothstep(14.,43.,distance(cameraPosition,root.xyz));
    float h=position.y;
    vec2 base=forward*form.y;
    float tip=h*h;
    float air=sin(.813*root.x-.97*root.z+1.93*seconds)+.31*sin(2.48*root.z+2.9*seconds);
    vec2 sway=vec2(.16+.068*air,.385+.142*air+.102*sin(.78*root.x+.66*root.z));
    vec2 spread=(sway+forward*form.z)*root.w*tip;
    vec2 offset=side*position.x+forward*position.z;
    float height=root.w*h*scale+dot(base,tilt.xy)-.017;
    p=root.xyz+vec3(base.x,height,base.y);
    p.xz+=scale*(spread+offset);
    N=normalize(vec3(-tilt.x+forward.x*.48,1.,-tilt.y+forward.y*.48));
    leaf=vec4(h,tilt.w,form.w,scale);
    gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
  }`
const colour=shared+`
  varying vec4 leaf;
  uniform sampler2D bankPhoto;
  uniform vec3 craft;
  uniform float flying;
  void main(){
    vec3 ray=p-cameraPosition;
    float d=length(ray);ray/=d;
    vec3 src=texture2D(bankPhoto,bankUV(vec2(-p.x,p.z))).rgb;
    float t=clamp(leaf.x,0.,1.);
    float dry=smoothstep(.204,.65,leaf.z+.25*(1.-leaf.y));
    vec3 grass=mix(vec3(.293,.374,.106),vec3(.514,.431,.202),dry);
    grass=mix(grass,src,.36);
    grass+=vec3(.114,.123,.097)*t;
    grass*=.89+.23*leaf.y+.19*(leaf.z-.5);
    float shade=.674+.326*t;
    vec3 n=normalize(N);
    if(leaf.z>1.1){
      n=normalize(vec3(.235,.92,.066));
      grass=mix(vec3(.864,.544,.054),vec3(.988,.822,.061),step(1.8,leaf.z));
      shade=1.12;
    }
    vec3 col=pastureTint(pow(clamp(grass,vec3(.01),vec3(1.)),vec3(2.17)));
    vec3 lit=surface(col,n,.93)*shade*shipShadow(p,craft,flying);
    gl_FragColor=vec4(air(lit,ray,d),1.);
    #include <colorspace_fragment>
  }`

export function eastBank(scene,uniforms,terrain,patch){
  if(!patch)return ()=>{}
  const data=inflateMap(patch.cover)
  const {nx,ny,pitch,west,north}=patch
  const rnd=random(7189),plots=[[],[]],basis=[[],[]],geometries=[]
  const h=terrain.elevation
  for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
    const veg=data[j*nx+i]/31
    if(!veg)continue
    for(let k=0;k<2;k++){
      if(rnd()>Math.min(1,veg*1.22))continue
      const x=-west-(i+.086+.83*rnd())*pitch,z=north-(j+.08+.84*rnd())*pitch
      let y=h(-x,z)
      const dx=(h(-x-.056,z)-h(-x+.056,z))/.112
      const dz=(h(-x,z+.056)-h(-x,z-.056))/.112
      // Bury even the outside stem when a tuft straddles a change of
      // slope between two of the actual collision triangles.
      for(let a=-.066;a<.07;a+=.132)for(let b=-.066;b<.07;b+=.132){
        y=Math.min(y,h(-x-a,z+b)-a*dx-b*dz)
      }
      const windrow=.55+.23*Math.cos(.78*x+z*3.1)+.22*Math.sin(2.28*x-.84*z)
      const height=(.071+.121*rnd()+.091*windrow)*(.262+.738*veg)
      const seed=2*Math.PI*rnd()
      plots[0].push(x,y,z,height)
      basis[0].push(dx,dz,seed,veg)
      if(veg>.36&&rnd()<.024*Math.max(0,Math.sin(x*1.71+z*2.37)+.23)){
        plots[1].push(x,y,z,Math.min(.305,height*1.3+.022))
        basis[1].push(dx,dz,seed,veg)
      }
    }
  }
  const material=new T.ShaderMaterial({uniforms,vertexShader:stem,fragmentShader:colour,side:T.DoubleSide})
  for(let k=0;k<2;k++){
    const position=[],form=[],index=[]
    function vertex(x,y,z,angle,offset,bow,style){
      position.push(x,y,z);form.push(angle,offset,bow,style)
      return position.length/3-1
    }
    for(let i=0;i<(k?2:11);i++){
      const angle=2.4*i,offset=.061*Math.sqrt(rnd())
      const reach=k?.86+.21*rnd():.49+.57*rnd()
      const width=k?.0017:.00223+.00238*rnd()
      const bow=k?.205:.037+.957*rnd()
      const style=k?.21:.56*rnd()
      const v=(x,y,z=0,tint=style)=>vertex(x,y,z,angle,offset,bow,tint)
      const a=v(-width,0)
      v(width,0)
      v(-width*.61,reach*.56)
      v(width*.61,reach*.56)
      const tip=v(0,reach)
      index.push(a,a+1,a+2,a+1,a+3,a+2,a+2,a+3,a+4)
      if(k){
        for(let t=0;t<5;t++){
          const point=q=>v(.011*Math.cos(q),reach+.032,.011*Math.sin(q),2)
          const q=t*1.25664
          const centre=v(0,reach,.0002,1.65)
          index.push(centre,point(q),point(q+.97))
        }
      }
    }
    const geo=new T.InstancedBufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(position,3))
    geo.setAttribute('form',new T.Float32BufferAttribute(form,4))
    geo.setAttribute('root',new T.InstancedBufferAttribute(new Float32Array(plots[k]),4))
    geo.setAttribute('tilt',new T.InstancedBufferAttribute(new Float32Array(basis[k]),4))
    geo.setIndex(index)
    geo.instanceCount=plots[k].length/4
    geo.boundingSphere=new T.Sphere(new T.Vector3(-82,4,2.5),20.5)
    const m=new T.Mesh(geo,material)
    m.name=k?'东岸 · 野花':'东岸 · 草坡'
    scene.add(m);geometries.push(m)
  }
  return eye=>{
    for(const m of geometries)m.visible=m.geometry.boundingSphere.distanceToPoint(eye.position)<43
  }
}

