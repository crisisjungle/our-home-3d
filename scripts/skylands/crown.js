// Film rig in metres. Fill a broad tapered volume, then relax contacts in
// ellipsoid space. There is no grid of front-facing rings or stacked rows.
import * as T from 'three'
import {random} from '../../web/outside-art.js'
import {anchor} from '../../web/airship/cottage.js'
import {envelope} from '../../web/airship/envelope.js'

const palette=[0xff293a,0xe31c4b,0xff575e,0xec3c19,0xff731e,0xffab13,0xffcf1d,0xffdb3a,
  0xbadf20,0x6fda2b,0x1cc576,0x14cbb8,0x42dbf9,0x06afea,0x2580fc,0x3161d8,
  0x514dd3,0x8845cd,0xbe35ba,0xf32680,0xfe72af,0xff6984]
const {PI,sin,cos,sqrt,hypot,max,min}=Math
export const count=5680
const base=6.5,height=72.4,radius=25.8
export function widthAt(t){
 return radius*(t<.603?sin(PI*.5*(max(0,t)/.603)**1.12):
   sqrt(max(0,1-((t-.603)/.397)**2)))
}
let packed
export function packing(){
 if(packed)return packed
 const next=random(511832),points=[]
 while(points.length<count){
    const t=next(),w=widthAt(t)
    if(next()*radius*radius>w*w)continue
    const a=next()*PI*2,r=w*sqrt(next())
    const bulge=1+.017*cos(a*5+10*t)+.022*sin(a*3-6*t)+.016*cos(a*9+t*7)
    const x=r*cos(a)*bulge,z=r*sin(a)*bulge
    const size=.938+.425*next()**.93
    const dye=new T.Color(palette[Math.floor(next()*palette.length)])
    dye.multiplyScalar(.83+.28*next())
    points.push({x,y:(base+height*t)/1.083,z,size,dye,s:next(),shell:0,nx:0,ny:0,nz:0,ao:0})
 }
 const grid=new Map(),key=(i,j,k)=>i+j*128+k*16384
 const dirs=[]
 for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)dirs.push(key(i,j,k))
 function sweep(pass){
   grid.clear()
   const occlude=pass===32,cell=occlude?4.46:3.2
   for(const a of points){
     const id=key(Math.floor(a.x/cell),Math.floor(a.y/cell),Math.floor(a.z/cell))
     for(const step of dirs){
       const list=grid.get(id+step)
       if(!list)continue
       for(const b of list){
         const x=a.x-b.x,y=a.y-b.y,z=a.z-b.z
         const d2=x*x+y*y+z*z
         const target=(a.size+b.size)*(occlude?1.57:.982)
         if(d2>=target*target)continue
         const d=sqrt(d2)||.001
         if(occlude){
           const w=1-d/target,l=w/d
           a.nx+=l*x;a.ny+=l*y;a.nz+=l*z;a.ao+=w
           b.nx-=l*x;b.ny-=l*y;b.nz-=l*z;b.ao+=w
         }else{
           const l=.5*(target-d)/d
           a.x+=x*l;a.y+=y*l;a.z+=z*l
           b.x-=x*l;b.y-=y*l;b.z-=z*l
         }
       }
     }
     if(!grid.has(id))grid.set(id,[])
     grid.get(id).push(a)
   }
 }
 for(let j=0;j<=32;j++)sweep(j)
 for(const a of points){
   a.y*=1.083
   const t=(a.y-base)/height
   const dr=(widthAt(t+.005)-widthAt(t-.005))/(.01*height)
   const r=hypot(a.x,a.z)
   a.outer=new T.Vector3(a.x/max(.1,r),-dr,a.z/max(.1,r)).normalize()
   const depth=(widthAt(t)-r)/hypot(1,dr)
   a.shell=1-T.MathUtils.smoothstep(depth,.4,6)
   a.access=Math.max(.12,1-.19*a.ao)
   a.lean=new T.Vector3(a.x*.011+.045*sin(a.z),1,a.z*.011+.049*cos(a.x)).normalize()
   a.string=r/(a.y-1.32*a.size)<.557&&a.y<33&&a.s<.63
 }
 return packed=points
}

const move=`
uniform float stamp,raise,release;
uniform vec3 sway;
uniform vec3 sun;
uniform float dusk;
vec3 location(vec4 q,float seed){
   float h=q.y/79.;
   vec3 p=q.xyz;
   // In the opening the unreeled bundle rises on the far side of the
   // ridge before being hauled directly over the chimney.
   float lift=smoothstep(.012,.81,raise);
   p.z+=43.*(1.-smoothstep(.348,.866,raise));
   float opening=1.-smoothstep(.37,.752,raise);
   p.y+=opening*7.6*(seed-.41);
   p.x+=opening*(1.43*sin(.34*q.y+q.z*.156)+.064*q.x);
   p.y-=(1.-lift)*(94.-5.1*sin(.163*q.x+.13*q.z)-1.2*seed);
   p.x+=.86*sin(3.14159*lift)*sin(.164*q.z);
   vec3 gust=vec3(.29*sin(.26*q.y+stamp*1.27+.13*q.z),
                  .14*sin(.18*q.x-.22*q.z+stamp*1.13),
                  .25*cos(.21*q.y-stamp*1.04+.19*q.x));
   p+=sway*h+gust*smoothstep(.0,.43,h);
   // A released bundle accelerates, billows out into open air and then
   // drifts across the sun. The lowest few bulbs linger after the rest.
   float a=max(0.,release-.18*seed);
   vec3 rise=vec3(1.44,10.2+4.1*seed,1.63)*(a-(1.-exp(-1.9*a))/1.9);
   float free=smoothstep(.0,1.32,a);
   float lag=(1.-smoothstep(.124,.269,h))*step(.28,seed);
   p+=rise*(1.-.732*lag)+free*a*vec3(1.43+.113*q.x+2.34*cos(217.*seed),
           .065*q.y+1.09*sin(913.*seed),.102*q.z+2.69*cos(147.*seed));
   return p;
}
`
const rotate=`
vec3 orient(vec3 v,vec3 up){
  vec3 k=vec3(up.z,0.,-up.x);
  return v+cross(k,v)+cross(k,cross(k,v))/(1.+up.y);
}
`

function volume(group,u,rows,segments){
 const g=new T.InstancedBufferGeometry(),model=envelope(segments)
 g.setIndex(model.index);g.setAttribute('position',model.attributes.position);g.setAttribute('normal',model.attributes.normal)
 const make=(name,stride,read)=>g.setAttribute(name,new T.InstancedBufferAttribute(Float32Array.from(rows.flatMap(read)),stride))
 make('pose',4,a=>[a.x,a.y,a.z,a.size])
 make('dye',4,a=>[a.dye.r,a.dye.g,a.dye.b,a.s])
 make('outer',4,a=>[...a.outer.toArray(),a.shell])
 make('leans',4,a=>[...a.lean.toArray(),a.access])
 make('ao',3,a=>[a.nx,a.ny,a.nz])
 g.instanceCount=rows.length
 const material=new T.ShaderMaterial({uniforms:u,vertexShader:move+rotate+`
   attribute vec4 pose,dye,outer,leans;
   attribute vec3 ao;
   varying vec3 N,V,color;
   varying vec4 light;
   varying float thick,seed;
   void main(){
      seed=dye.w;
      vec3 p=location(pose,seed);
      float free=smoothstep(0.,2.,release);
      vec3 up=normalize(mix(leans.xyz,vec3(0.,1.,0.),free));
      vec3 v=orient(normal,up);
      vec3 n=normalize(outer.xyz+.195*v+.18*ao);
      float exposure=mix(outer.w,1.,free);
      float sky=mix(clamp(leans.w+.216*dot(v,ao),.105,1.),1.,free);
      float direct=clamp(.58+.55*dot(n,sun),.06,1.);
      float contrast=.41+.59*smoothstep(-.75,.95,dot(n,sun));
      float access=(.24+.76*sky)*(.32+.68*exposure);
      light=vec4(direct,contrast,access,exposure);
      thick=1.-smoothstep(-1.21,-.83,position.y);
      vec4 eye=modelViewMatrix*vec4(p+pose.w*orient(position,up),1.);
      N=normalMatrix*v;
      V=-eye.xyz;
      color=dye.rgb;
      gl_Position=projectionMatrix*eye;
   }`,fragmentShader:`
    uniform float dusk;
    uniform vec3 sun;
    varying vec3 N,V,color;
    varying vec4 light;
    varying float thick,seed;
    void main(){
      vec3 n=normalize(N),v=normalize(V),l=mat3(viewMatrix)*sun;
      float cosine=max(0.,dot(v,n)),lam=dot(n,l);
      vec3 up=mat3(viewMatrix)*vec3(0.,1.,0.);
      float sky=.5+.5*dot(n,up);
      vec3 R=reflect(-v,n);
      float skyArc=dot(R,up);
      float shine=max(0.,dot(R,l));
      float back=smoothstep(-.47,.9,-dot(l,v));
      float rim=1.-cosine;
      vec3 daylight=mix(vec3(1.09,1.03,.97),vec3(1.39,.692,.44),dusk);
      vec3 blue=mix(vec3(.73,.89,1.19),vec3(.979,.68,.83),dusk);
      float reflection=light.z;
      float dome=light.y;
      float beam=light.x;
      float skin=light.w;
      // Shadows are shared by the whole volume. The latex transmits the
      // low sun near the shoulder without outlining every cell in white.
      float scattered=(.31+.59*sky+.21*cosine)*(.32+.68*reflection)*(.52+.48*skin);
      float warm=(.26+.92*max(0.,lam))*(.15+.85*beam)*(.25+.75*reflection);
      float through=back*skin*(.23+.54*pow(rim,1.32))*(.39+.61*reflection);
      vec3 c=color*(blue*scattered*dome+daylight*(warm+through));
      c+=sqrt(color)*vec3(.068,.062,.116)*(.38+.62*reflection)*(.55+.45*skin);
      c+=vec3(.013,.009,.03)*(.62+.38*sky);
      float pool=pow(max(.0,dome),1.75);
      c*=mix(vec3(.49,.545,.76),vec3(1.22,1.18,1.16),pool);
      c+=.055*color*(1.-skin);
      c*=1.-.37*thick;
      vec3 highlight=daylight*(pow(shine,68.+60.*seed)*(.63+.48*seed)+.121*pow(shine,10.))*beam;
      vec3 gloss=blue*(.09*smoothstep(.42,1.,skyArc)*sky+.119*pow(rim,2.2)*(.32+.68*sky));
      c+=(gloss+highlight)*reflection*(1.-thick);
      c+=vec3(.92,.79,.59)*pow(max(0.,dot(R,normalize(up-l*.27))),51.)*.102*reflection;
      gl_FragColor=vec4(c,1.);
    }`})
 const mesh=new T.Mesh(g,material)
 mesh.name='风帆 · 彩色乳胶气球';mesh.frustumCulled=false;group.add(mesh)
 return mesh
}

function lines(group,u,rows){
 const a=[],b=[],c=[]
 for(const v of rows){
   for(const f of [0,1]){
     a.push(v.x,v.y,v.z);b.push(v.s,v.size,f)
     c.push(...v.lean.toArray())
   }
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(a,3))
 g.setAttribute('props',new T.Float32BufferAttribute(b,3))
 g.setAttribute('lean',new T.Float32BufferAttribute(c,3))
 const m=new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,vertexShader:move+`
   uniform float density;
   attribute vec3 props,lean;
   varying float alpha,tone;
   void main(){
     vec3 end=location(vec4(position,props.y),props.x)-lean*props.y*1.32;
     vec3 foot=vec3(position.x*.012,.0,position.z*.012);
     foot.y+=smoothstep(.0,1.35,release)*max(0.,end.y-4.);
     vec3 p=mix(foot,end,props.z);
     tone=props.x;
     alpha=density*smoothstep(.54,.72,raise)*(.047+.071*props.x)*
       (1.-smoothstep(.0,.56,release));
     gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
   }`,fragmentShader:`
   varying float alpha,tone;
   void main(){gl_FragColor=vec4(mix(vec3(.151,.212,.325),vec3(.673,.747,.895),smoothstep(.42,.91,tone)),alpha);}
   `})
 const obj=new T.LineSegments(g,m)
 obj.name='从烟囱直达绳结的承力索';obj.frustumCulled=false;group.add(obj)
 return obj
}

export function bouquet(light){
 const group=new T.Group()
 group.position.set(...anchor)
 const u={sun:{value:light.sun.value},stamp:{value:0},raise:{value:1},release:{value:0},
         sway:{value:new T.Vector3()},dusk:{value:0},density:{value:1}}
 const points=packing()
 const surface=points.filter(v=>v.shell>.067),inside=points.filter(v=>v.shell<=.067)
 const pieces=[volume(group,u,surface,20),volume(group,u,inside,10),lines(group,u,points.filter(s=>s.string))]
 const physics={total:points.length,drifting:[]}
 return {group,physics,sort(eye,height){
     // A line segment covers one device pixel. Preserve optical weight
     // as the gate changes, retaining separation near the little knots.
     u.density.value=T.MathUtils.clamp((height/720)**.72,1,2.24)
   },reset(){},dispose(){
     for(const m of pieces){m.geometry.dispose();m.material.dispose()}
   },
   tick(dt,f){
     group.quaternion.copy(group.parent.quaternion).invert()
     const m=f.motion
     for(const obj of pieces)obj.visible=m.raise>0
     u.stamp.value=m.time;u.raise.value=m.raise;u.release.value=m.release
     u.dusk.value=light.lightMix.value.y
     u.sway.value.set(.55*m.windX-.23*m.ax,0,-.081*f.speed+.22*m.windZ)
   }
 }
}
