// A little apron of washed beach stones beside the climb. Shape and
// density are based on the two sign close-ups, not surveyed per stone.
import * as T from 'three'
import {random} from '../outside-art.js'
import {shared} from './light.js'
import {notice} from './rill.js'

export function footGravel(scene,uniforms,ground){
  const [e,n,w,,,yaw]=notice,y=ground.elevation(e,n)
  const cos=Math.cos(yaw),sin=Math.sin(yaw)
  const rnd=random(34476920+417),cells=new Map()
  const origins=[],axes=[],colours=[]
  // Mixed basalt, pale flecks and warmer grit. Keep the stone colour
  // local to the bed rather than warming the whole scene.
  const palette=[0x897f78,0xaaa49c,0x8d8278,0x6e7171,0x828080,0x66615c,
    0x88857f,0x515660,0x9c9c9b,0xa09990,0x776e65,0x625d59].map(v=>new T.Color(v))
  const key=(i,j)=>i+128*j
  // Radius of an elliptical footprint along a world-space direction.
  function extent(dx,dz,r,b,angle){
    const a=dx*Math.cos(angle)-dz*Math.sin(angle)
    return r*b/Math.sqrt(r*r+(b*b-r*r)*a*a)
  }
  function place(u,v,r){
    const x=e+.21+u,z=n-.615+v,i=Math.floor(u*3),j=Math.floor(v*3)
    // Reject a stone if its largest horizontal radius touches a post.
    const across=Math.abs(cos*(x-e)+sin*(z-n))
    const forward=-sin*(x-e)+cos*(z-n)
    if(Math.hypot(across-.44*w,forward-.014)<.051+1.23*r)return
    const flat=rnd()<.4
    const width=r*(flat?.435+.23*rnd():.67+.31*rnd())
    const angle=rnd()*Math.PI
    for(let a=i-1;a<=i+1;a++)for(let b=j-1;b<=j+1;b++){
      const list=cells.get(key(a,b))
      if(list)for(const [p,q,w,depth,turn] of list){
        const dx=x-p,dz=z-q,d2=dx*dx+dz*dz
        if(d2>=(r+w)**2)continue
        if(d2<.58*(width+depth)**2)return
        const d=Math.sqrt(d2)
        const reach=extent(dx/d,dz/d,r,width,angle)+extent(dx/d,dz/d,w,depth,turn)
        if(d<.86*reach)return
      }
    }
    const k=key(i,j)
    if(!cells.has(k))cells.set(k,[])
    cells.get(k).push([x,z,r,width,angle])
    const lev=ground.elevation(x,z),h=r*(flat?.26+.21*rnd():.41+.34*rnd())
    origins.push(-x,lev+(.071+.179*rnd())*h,z,rnd())
    axes.push(r,h,width,angle)
    const col=palette[Math.floor(rnd()*palette.length)]
    colours.push(col.r,col.g,col.b)
  }
  for(let j=0;j<28600;j++){
    const a=rnd()*Math.PI*2
    const edge=.9+.085*Math.cos(5*a+.5)+.08*Math.sin(3*a)+.057*Math.cos(11*a)
    const d=Math.sqrt(rnd())*(edge+.46*(rnd()-.5)+(j>16000&&rnd()<.18?.19:0))
    const size=j<1020?.037+.044*rnd():j<6500?.018+.026*rnd():.009+.015*rnd()
    const u=d*1.47*Math.cos(a),v=d*1.91*Math.sin(a)
    place(u+.1*v+.073*Math.sin(5*v),v+.115*Math.cos(4*u),size)
  }
  const geo=new T.InstancedBufferGeometry()
  const sphere=new T.SphereGeometry(1,7,5)
  geo.setAttribute('position',sphere.attributes.position)
  geo.setIndex(sphere.index)
  geo.setAttribute('anchor',new T.InstancedBufferAttribute(new Float32Array(origins),4))
  geo.setAttribute('axis',new T.InstancedBufferAttribute(new Float32Array(axes),4))
  geo.setAttribute('tint',new T.InstancedBufferAttribute(new Float32Array(colours),3))
  geo.instanceCount=colours.length/3
  geo.boundingSphere=new T.Sphere(new T.Vector3(),3.25)
  const material=new T.ShaderMaterial({uniforms,vertexShader:`
    attribute vec4 anchor,axis;
    attribute vec3 tint;
    varying vec3 p,N,stone;
    varying float cavity;
    void main(){
      float rnd=anchor.w;
      float angle=axis.w;
      mat2 rotate=mat2(cos(angle),sin(angle),-sin(angle),cos(angle));
      vec3 d=position;
      float turn=dot(d,vec3(2.13,2.35,.87));
      d*=1.+.096*sin(rnd*23.+turn)+.068*sin(11.42*rnd+2.13*d.z+turn);
      // Truncate one tilted face. Some rounded cobbles remain intact.
      vec3 cut=normalize(vec3(.89*sin(43.*rnd),1.,.68*cos(29.*rnd)));
      float depth=max(0.,dot(d,cut)-(.54+.57*rnd));
      d-=depth*cut;
      d.y+=.35*(rnd-.5)*d.x+.18*sin(rnd*13.93)*d.z;
      d.x+=.18*d.z*(rnd-.5);
      vec3 a=axis.xyz*d;
      a.xz*=min(1.,1.19*axis.x/max(length(a.xz),.0001));
      a.xz=rotate*a.xz;
      float bury=smoothstep(18.,48.,distance(cameraPosition,anchor.xyz));
      p=anchor.xyz+a-vec3(0.,axis.y*1.71*bury,0.);
      vec3 g=normalize(mix(d,cut,smoothstep(0.,.147,depth)*.91)/axis.xyz);
      g.xz=rotate*g.xz;
      N=g;
      stone=tint;
      cavity=mix(.314,1.,smoothstep(-.19,.73,position.y));
      gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
    }
  `,fragmentShader:shared+`
    uniform sampler2D basalt;
    varying vec3 stone;
    varying float cavity;
    void main(){
      if(cameraPosition.y<0.&&p.y<0.)discard;
      vec3 ray=p-cameraPosition;
      float dist=length(ray);ray/=dist;
      vec2 uv=(p.xz+.71*p.y)*2.4;
      vec3 scan=texture2D(basalt,uv,-.51).rgb-.35;
      vec3 normal=normalize(N+.142*scan);
      // Preserve broad planar facets on a few stones near the camera.
      vec3 plane=normalize(cross(dFdx(p),dFdy(p)));
      normal=normalize(mix(normal,plane,.24*(1.-smoothstep(3.,9.,dist))));
      vec3 albedo=stone*(1.+.72*scan.g+.41*(noise(p.xz*158.)-.5));
      float ice=smoothstep(.04,.78,.2+.44*noise(uv*1.22)-.48*(p.z-417.08)+.22*(17.71-p.x));
      albedo=mix(albedo,vec3(.263,.291,.325),.47*ice*autumn);
      float sand=noise(p.xz*64.+.713*p.y);
      albedo*=vec3(1.008,1.005,1.007)*(.904+.207*sand);
      vec3 light=surface(albedo,normal,.86)*cavity;
      light+=vec3(.037,.041,.045)*pow(max(0.,dot(normal,normalize(sunDir-ray))),22.)*lightMix.x;
      gl_FragColor=vec4(air(light,ray,dist),1.);
      #include <colorspace_fragment>
    }
  `})
  const mesh=new T.Mesh(geo,material)
  mesh.name='山脚 · 圆砾'
  const lod=new T.LOD()
  lod.position.set(-e,y,n)
  lod.addLevel(mesh,0)
  lod.addLevel(new T.Group(),50)
  scene.add(lod)
  return mesh
}
