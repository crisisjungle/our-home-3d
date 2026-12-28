import * as T from 'three'
import {inflateMap} from './decode.js'
import {random} from '../outside-art.js'
import {shared} from './light.js'
import survey from './scarp.json'

const {flight,atlas,banks,scree}=survey
const unpack=s=>inflateMap(s)
const tops=new Uint16Array(unpack(flight.tops).buffer)
if(tops.length!==flight.nx*flight.ny)throw Error('Invalid scarp clearance')
export function scarpHeight(e,n){
  const i=Math.floor((e-flight.e)/flight.pitch),j=Math.floor((n-flight.n)/flight.pitch)
  return i>=0&&j>=0&&i<flight.nx&&j<flight.ny?tops[j*flight.nx+i]*.01:0
}

const vertexShader=`
varying vec3 bed;
#ifdef SCREE
attribute float moss;
#endif
varying vec3 p,N;
void main(){
  p=position;N=normal;
  #ifdef SCREE
  bed=vec3(uv,moss);
  #else
  bed=vec3(uv,0.);
  #endif
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const fragmentShader=shared+`
uniform sampler2D scarpPhoto,basalt,turf,joints,lichen;
uniform vec3 craft;
uniform float flying;
varying vec3 bed;
void main(){
  vec3 ray=p-cameraPosition;
  float dist=length(ray);ray/=dist;
  float near=1.-smoothstep(4.,25.,dist);
  vec3 base=texture2D(scarpPhoto,bed.xy,-.43).rgb;
  vec3 face=normalize(cross(dFdx(p),dFdy(p)));
  vec3 n=normalize(mix(normalize(N),face,.12+.13*near));
  #ifdef SCREE
  n=normalize(mix(n,face,.48));
  #endif
  vec2 wall=vec2(-p.x,.7*p.z+.65*p.y);
  vec3 plant=texture2D(turf,wall*.339,-.41).rgb-.5;
  vec3 crack=texture2D(joints,.373*wall+plant.rg*.019,-.38).rgb-.5;
  vec3 flakes=texture2D(lichen,.76*wall+.161*p.xz,-.46).rgb-vec3(.381,.314,.151);
  vec3 w=n*n;w*=w;w/=dot(w,vec3(1.));
  vec3 chips=w.z*texture2D(basalt,p.xy*.526,-.39).rgb+
    w.x*texture2D(basalt,p.zy*.641,-.39).rgb+
    w.y*texture2D(basalt,p.xz*.446,-.39).rgb;
  float green=smoothstep(-.058,.03,base.g-base.r)*smoothstep(.014,.128,base.g-base.b);
  float lichenDots=smoothstep(.21,.35,flakes.r+.72*crack.b);
  float basaltTone=(chips.r-.318)*1.74+.65*crack.g+1.02*flakes.g+.37*lichenDots;
  float blade=1.47*plant.g+.63*flakes.g+.14*crack.r;
  float grain=clamp(.982+mix(basaltTone,blade,green)*(.16+.72*near),.39,1.54);
  #ifdef SCREE
  float cover=bed.z*smoothstep(.04,.82,n.y+.69*flakes.g+.18);
  base=mix(base,vec3(.461,.489,.242)+flakes*.68,.61*cover);
  grain=clamp(.973+(.42+.33*near)*basaltTone,.42,1.54);
  #endif
  vec3 grit=texture2D(basalt,wall*2.86,-.49).rgb-vec3(.31,.28,.23);
  vec3 down=texture2D(turf,wall*1.46+plant.rg*.107,-.42).rgb-.5;
  float fine=mix(grit.r*2.67+.86*crack.b,down.g*1.67+.76*grit.b,green);
  // Keep rough chips legible across the face and the steep reverse bank.
  float pebble=texture2D(joints,wall*.119+crack.gb*.017,-.47).r;
  float crust=texture2D(basalt,wall*1.06+plant.rg*.033,-.47).g;
  float flake=smoothstep(.64,.83,pebble)*smoothstep(.27,.47,crust);
  fine+=.56*(pebble-.5)+.96*(crust-.29)+.73*flake;
  grain*=clamp(1.+near*.76*fine,.53,1.53);
  // The undercut is visible even in shade. Let the exposed earth
  // receive a little reflected sky, without bringing back baked sun.
  float lip=smoothstep(15.12,16.46,-p.x)*(1.-smoothstep(26.,28.,-p.x));
  lip*=smoothstep(11.74,12.32,p.y)*(1.-smoothstep(13.48,14.07,p.y));
  float soil=lip*(1.-green)*(1.-smoothstep(.36,.77,n.y));
  float depth=dot(base,vec3(.32,.57,.11));
  vec3 loam=base+vec3(.108,.083,.062)*(1.-smoothstep(.025,.32,depth));
  base=mix(base,loam,soil*.77);
  float gravel=smoothstep(20.,22.,-p.x)*(1.-smoothstep(12.54,13.25,p.y));
  gravel*=smoothstep(3.3,5.7,p.z)*(1.-green);
  base*=1.+.109*gravel;
  vec3 albedo=pow(base,vec3(2.18));
  vec3 seasonal=pastureTint(albedo);
  vec3 stone=albedo*vec3(.862,.81,.762);
  vec3 hay=albedo*vec3(1.063,.772,.528);
  float bladeMask=smoothstep(.01,.129,base.g-base.b)*green;
  seasonal=mix(seasonal,mix(stone,hay,bladeMask),harvest*(.79-.29*bladeMask));
  albedo=seasonal*grain;
  vec3 foot=vec3(crack.r+plant.b,flakes.b,plant.r+crack.b);
  n=normalize(n+foot*(.14+.48*near));
  vec3 lit=surface(albedo,n,.92)*shipShadow(p,craft,flying);
  gl_FragColor=vec4(air(lit,ray,dist),1.);
  #include <colorspace_fragment>
}`

// Each profile uses its own upslope coordinate, with both sides of a
// projecting rock mapped to distinct points. All seams turn into soil.
export function dryBank(scene,uniforms){
  const size=banks.reduce((n,b)=>n+b.nx*b.ny,0)
  const position=new Float32Array(size*3),uv=new Float32Array(size*2)
  const indices=new Uint32Array(6*size)
  let offset=0,end=0
  for(const {e,t,dx,dt,slope,nx,ny,unit,offset:height,profile,tile:[row,w,h]} of banks){
    const data=new Int16Array(unpack(profile).buffer)
    if(data.length!==nx*ny)throw Error('Invalid scarp profile')
    for(let j=0;j<ny;j++){
      let sum=0
      for(let i=0;i<nx;i++){
        const k=i+nx*j,a=k+offset,b=a-nx
        sum=(sum+data[k]<<16)>>16
        if(sum===-32768)continue
        const z=unit*sum
        position[3*a]=-e-i*dx
        position[3*a+1]=height+z
        position[3*a+2]=t+j*dt-slope*z
        uv[2*a]=(i+.5)*w/nx/atlas.width
        uv[2*a+1]=1.-(row+(j+.5)*h/ny)/atlas.height
        if(!i||!j||!position[3*(b-1)]||!position[3*b]||!position[3*(a-1)])continue
        indices[end++]=b-1;indices[end++]=b;indices[end++]=a-1
        indices[end++]=a;indices[end++]=a-1;indices[end++]=b
      }
    }
    offset+=nx*ny
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(position,3))
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  geometry.setIndex(new T.BufferAttribute(indices.subarray(0,end),1))
  geometry.computeVertexNormals()
  const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader})
  const cliffs=new T.Mesh(geometry,material)
  cliffs.name='北潭 · 步道岩台与干坡'
  cliffs.userData.riverCaster=true
  scene.add(cliffs)
  fragments(scene,uniforms)
  roots(scene,uniforms,position,uv)
}

// The front and the exposed returns have independent observations.
// Each ring duplicates its seam and both poles to isolate packed tiles.
function fragments(scene,uniforms){
  const {rows,sides,cols,count,points,moss,size:[w,h]}=scree
  const stride=sides+1,total=rows*stride*count
  const src=new Int16Array(unpack(points).buffer),layer=unpack(moss)
  if(src.length!==total*3||layer.length!==count)throw Error('Invalid scarp clasts')
  const position=new Float32Array(total*3),uv=new Float32Array(total*2)
  const cover=new Uint8Array(total)
  const indices=new Uint16Array(count*(rows-2)*sides*6)
  let end=0
  for(let k=0;k<count;k++)for(let j=0;j<rows;j++){
    let e=0,n=0,y=0
    for(let i=0;i<stride;i++){
      const a=(k*rows+j)*stride+i,b=a+stride
      e+=src[3*a];n+=src[3*a+1];y+=src[3*a+2]
      position[3*a]=-e*.001;position[3*a+1]=y*.001;position[3*a+2]=n*.001
      uv[2*a]=(k%cols*w+3.5+(w-7)*i/sides)/atlas.width
      uv[2*a+1]=1.-(atlas.scree+Math.floor(k/cols)*h+3.5+(h-7)*j/(rows-1))/atlas.height
      cover[a]=layer[k]
      if(i===sides||j===rows-1)continue
      if(j>0){
        indices[end++]=a;indices[end++]=b;indices[end++]=a+1
      }
      if(j<rows-2){
        indices[end++]=a+1;indices[end++]=b;indices[end++]=b+1
      }
    }
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(position,3))
  geo.setAttribute('uv',new T.BufferAttribute(uv,2))
  geo.setAttribute('moss',new T.BufferAttribute(cover,1,true))
  geo.setIndex(new T.BufferAttribute(indices,1))
  geo.computeVertexNormals()
  const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,defines:{SCREE:1}})
  const blocks=new T.Mesh(geo,material)
  blocks.name='北潭 · 坡脚崩积石'
  blocks.userData.riverCaster=true
  scene.add(blocks)
}

// Each root samples the same indexed triangle that is visible on the
// bank. The sign of the field distinguishes hanging ends from new shoots.
function roots(scene,uniforms,xyz,uv){
  const randomSeed=random(721835)
  const fields=banks.map(({clumps})=>new Int8Array(unpack(clumps).buffer))
  const count=fields.reduce((n,f)=>n+f.reduce((s,k)=>s+(k!==0),0),0)
  const total=count*20
  const pos=new Float32Array(3*total),bed=new Float32Array(2*total)
  const shade=new Float32Array(2*total),indices=new Uint32Array(count*36)
  let first=0,k=0,end=0
  function tri(a,b,c){indices[end++]=a;indices[end++]=b;indices[end++]=c}
  for(const [j,f]of fields.entries()){
    const {nx,ny}=banks[j]
    if(f.length!==nx*ny)throw Error('Invalid root field')
    for(let i=0;i<f.length;i++){
      const v=f[i]
      if(!v)continue
      const a=first+i,b=a+nx,s=randomSeed(),t=randomSeed(),front=s+t<1
      const h=front?a:b+1,l=front?1-s-t:s+t-1,u=front?s:1-t,w=front?t:1-s
      const at=(p,stride,z)=>p[stride*h+z]*l+p[stride*(a+1)+z]*u+p[stride*b+z]*w
      const x=at(xyz,3,0),y=at(xyz,3,1),z=at(xyz,3,2)
      const us=at(uv,2,0),vs=at(uv,2,1)
      const length=v*.00107,amount=Math.abs(length)
      const direction=randomSeed()*6.2832
      const hang=v<0
      for(let m=0;m<4;m++){
        const angle=direction+1.571*m+(randomSeed()-.5)
        const a=Math.sin(angle),b=Math.cos(angle),sway=amount*(.18+.32*randomSeed())
        const dx=sway*b,dn=hang?sway*(-1.14+.38*a):sway*a-.026
        const rise=length*(.53+.46*randomSeed()),width=.004+.0031*randomSeed()
        const tint=hang?-1:randomSeed()
        function point(t,f,g,side){
          pos[3*k]=x+dx*t+width*a*side
          pos[3*k+1]=y+rise*f
          pos[3*k+2]=z+dn*t-width*b*side
          bed[2*k]=us;bed[2*k+1]=vs
          shade[2*k]=g;shade[2*k+1]=tint;k++
        }
        const s=k
        point(0,0,.48,1);point(0,0,.48,-1)
        point(.43,.674,.87,.65);point(.43,.674,.87,-.65)
        point(1,1,1.27,0)
        tri(s,s+1,s+2);tri(s+2,s+1,s+3);tri(s+2,s+3,s+4)
      }
    }
    first+=f.length
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(pos,3))
  geometry.setAttribute('uv',new T.BufferAttribute(bed,2))
  geometry.setAttribute('shade',new T.BufferAttribute(shade,2))
  geometry.setIndex(new T.BufferAttribute(indices,1))
  const vertexShader=`
    varying vec3 p,N;
    attribute vec2 shade;
    varying vec4 leafInfo;
    void main(){
      p=position;
      N=vec3(.12,1.,-.19);
      leafInfo=vec4(uv,shade);
      gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
    }`
  const fragmentShader=shared+`
    uniform sampler2D scarpPhoto;
    uniform vec3 craft;
    uniform float flying;
    varying vec4 leafInfo;
    void main(){
      vec3 ray=p-cameraPosition;
      float dist=length(ray);ray/=dist;
      vec3 root=texture2D(scarpPhoto,leafInfo.xy).rgb;
      vec3 leaf=mix(vec3(.35,.405,.125),vec3(.614,.529,.319),leafInfo.w);
      if(leafInfo.w<0.)leaf=vec3(.408,.315,.183);
      vec3 albedo=pastureTint(pow(mix(root,leaf,.474),vec3(2.17)))*leafInfo.z;
      vec3 lit=surface(albedo,normalize(N),.83)*shipShadow(p,craft,flying);
      gl_FragColor=vec4(air(lit,ray,dist),1.);
      #include <colorspace_fragment>
    }`
  const fans=new T.Mesh(geometry,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,side:T.DoubleSide}))
  fans.name='北潭 · 坡根与褐草'
  scene.add(fans)
}
