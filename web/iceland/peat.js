import * as T from 'three'
import {inflateMap} from './decode.js'
import {random} from '../outside-art.js'
import {shared} from './light.js'
import peat from './peat.json'
import {dryBank,scarpHeight} from './scarp.js'

// The rolled grass edge turns under itself. The local chart runs uphill
// along n + slope * (height - offset), so the overhang has real depth.
const unpack=s=>inflateMap(s)
const {grid,flight}=peat
const sheetHeight=grid.ny*6+peat.rubble.atlas
const heights=new Int16Array(unpack(grid.heights).buffer)
const tops=new Uint16Array(unpack(flight.ceilings).buffer)
if(heights.length!==grid.nx*grid.ny||tops.length!==flight.nx*flight.ny)
  throw Error('Invalid north bank survey')

export function peatHeight(e,n){
  const i=Math.floor((e-flight.e)/flight.pitch),j=Math.floor((n-flight.n)/flight.pitch)
  const height=i>=0&&j>=0&&i<flight.nx&&j<flight.ny?tops[j*flight.nx+i]*.01:0
  return Math.max(height,scarpHeight(e,n))
}

const seasonal=`
vec3 winterGrass(vec3 base,vec2 chart){
  const float fraction=${(4*grid.ny/sheetHeight).toFixed(8)};
  float bottom=fraction+.5*(1.-chart.y);
  vec2 uv=vec2(.5*chart.x,1.-bottom);
  vec3 dry=texture2D(peatPhoto,uv,-.43).rgb;
  vec3 fall=texture2D(peatPhoto,uv+vec2(.5,0.),-.43).rgb;
  vec3 tone=mix(dry,fall,autumn);
  return mix(base,pow(tone,vec3(2.14)),min(1.,harvest+autumn));
}`
const vertexShader=`
attribute float seat;
varying vec3 p,N;
varying vec3 chart;
void main(){
  p=position;N=normal;chart=vec3(uv,seat);
  gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
}`
const fragmentShader=shared+`
uniform sampler2D peatPhoto,turf,basalt,lichen,bankPhoto,joints;
${seasonal}
uniform vec3 craft;
uniform float flying;
varying vec3 chart;
void main(){
  vec3 ray=p-cameraPosition;
  float dist=length(ray);ray/=dist;
  vec3 n=normalize(N);
  vec3 dry=texture2D(peatPhoto,chart.xy,-.39).rgb;
  #ifdef NORTH_BLOCK
  vec3 face=normalize(cross(dFdx(p),dFdy(p)));
  n=normalize(mix(n,face,.52));
  vec3 w=n*n;w*=w;w/=dot(w,vec3(1.));
  vec2 wall=vec2(dot(p.xz,vec2(.84,.546)),p.y);
  vec3 crack=texture2D(joints,wall*.43,-.45).rgb-.5;
  vec3 chips=w.z*texture2D(basalt,p.xy*.67,-.43).rgb+
    w.x*texture2D(basalt,p.zy*.56,-.43).rgb+
    w.y*texture2D(basalt,p.xz*.49,-.43).rgb;
  vec3 crumbs=texture2D(lichen,wall*.92+.28*p.xz,-.46).rgb;
  float moss=chart.z*smoothstep(.09,.66,n.y+.91*(crumbs.g-.3)+.24);
  float wet=1.-smoothstep(10.81,11.42,p.y+.25*crack.b);
  float split=1.-smoothstep(.036,.139,abs(crack.r-.095));
  float bark=(chips.r-.318)*2.21+.79*crack.g+1.35*(crumbs.g-.31)-split*.13;
  float grain=clamp(.943+bark*(1.-.56*smoothstep(4.3,24.,dist)),.27,1.58);
  vec3 albedo=pow(dry,vec3(2.17));
  vec3 lichenTone=vec3(.178,.184,.047)*(.47+1.83*crumbs.g);
  albedo=mix(albedo,lichenTone,.39*moss);
  vec3 frost=mix(vec3(.73,.632,.561),vec3(.74,.479,.278),moss);
  albedo=mix(pastureTint(albedo),albedo*frost,harvest)*grain;
  n=normalize(n+crack*.64+.21*(crumbs-.29));
  vec3 lit=surface(albedo,n,.937);
  #else
  vec2 en=vec2(-p.x,p.z);
  vec3 outside=texture2D(bankPhoto,bankUV(en),-.37).rgb;
  float contour=2.06*(noise(en*.437)-.5)+.61*(noise(en*1.67)-.5);
  float edge=smoothstep(20.38,22.26,en.y+.42*contour);
  edge=max(edge,smoothstep(22.68,25.36,en.x+.48*contour));
  edge=max(edge,1.-smoothstep(8.04,10.46,en.y+.31*contour));
  edge=max(edge,1.-smoothstep(.026,.228,chart.z));
  vec2 q=vec2(-p.x,p.z*.62+p.y*.63);
  vec3 grass=texture2D(turf,q*.295,-.47).rgb-.5;
  vec3 grainMap=texture2D(turf,en*.083,-.56).gbr-.5;
  vec3 stone=texture2D(basalt,q*.296,-.38).rgb-vec3(.333,.279,.219);
  vec3 flakes=texture2D(lichen,.548*q,-.45).rgb-vec3(.381,.314,.151);
  vec3 crack=texture2D(joints,.194*q+.018*stone.gb,-.27).rgb-.5;
  float green=smoothstep(-.06,.024,dry.g-dry.r)*smoothstep(.011,.13,dry.g-dry.b);
  float near=1.-smoothstep(4.,22.,dist);
  float tiny=.97*grass.g+.64*flakes.g+.47*grainMap.b;
  float hard=1.2*stone.r+.84*crack.r+.59*flakes.g;
  float detail=mix(hard,tiny,green);
  float grain=clamp(.953+.74*detail*(.26+.74*near)+.37*grass.r+.48*crack.b*near,.42,1.51);
  dry=mix(dry,outside+vec3(.17,.16,.077)*grainMap.g,edge);
  n=normalize(n+vec3(crack.r+grass.b,flakes.b,grainMap.r+crack.b)*(.21+.61*near));
  float wet=1.-smoothstep(10.88,11.41,p.y+.255*flakes.r);
  vec3 grassDay=pastureTint(pow(max(dry,vec3(.026)),vec3(2.17)));
  vec3 grassCold=winterGrass(grassDay,chart.xy);
  float dryEdge=max(smoothstep(18.75,22.36,en.y+contour),smoothstep(21.22,25.45,en.x+contour));
  vec3 albedo=mix(grassCold,grassDay,max(edge,harvest*dryEdge*.73))*grain;
  vec3 lit=surface(albedo,n,.892);
  #endif
  lit*=1.-.37*wet;
  vec3 r=reflect(ray,n);
  float fresnel=pow(clamp(1.+dot(n,ray),0.,1.),4.);
  lit+=mist(r)*wet*(.009+.073*fresnel);
  lit*=shipShadow(p,craft,flying);
  gl_FragColor=vec4(air(lit,ray,dist),1.);
  #include <colorspace_fragment>
}`

export function peatBank(scene,uniforms,terrain){
  const {e,t,dx,dt,slope,nx,ny,offset,unit}=grid
  const count=nx*ny
  const xyz=new Float32Array(count*3),uv=new Float32Array(count*2)
  const seat=new Float32Array(count)
  const faces=new Uint32Array(6*(nx-1)*(ny-1))
  let end=0
  for(let j=0;j<ny;j++){
    let sum=0
    for(let i=0;i<nx;i++){
      const a=i+nx*j
      sum=(sum+heights[a]<<16)>>16
      if(sum===-32768)continue
      const h=unit*sum
      xyz[a*3]=-e-dx*i
      xyz[a*3+1]=offset+h
      xyz[a*3+2]=t+j*dt-slope*h
      seat[a]=xyz[a*3+1]-terrain.elevation(-xyz[a*3],xyz[a*3+2])
      uv[a*2]=(i+.5)/nx
      uv[a*2+1]=1-(j+.5)*4/sheetHeight
      const b=a-nx
      if(!i||!j||!xyz[3*(a-1)]||!xyz[3*b]||!xyz[3*(b-1)])continue
      faces[end++]=b-1;faces[end++]=b;faces[end++]=a-1
      faces[end++]=a-1;faces[end++]=b;faces[end++]=a
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(xyz,3))
  geometry.setAttribute('seat',new T.BufferAttribute(seat,1))
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  geometry.setIndex(new T.BufferAttribute(faces.subarray(0,end),1))
  geometry.computeVertexNormals()
  const bank=new T.Mesh(geometry,new T.ShaderMaterial({uniforms,vertexShader,fragmentShader}))
  bank.name='北潭 · 蚀岸'
  bank.userData.riverCaster=true
  scene.add(bank)
  surveyBlocks(scene,uniforms)
  accents(scene,uniforms,geometry)
  dryBank(scene,uniforms)
}


// The hand-checked stones are closed ring meshes, not flat decals.
// Their UV seams and poles are duplicated in the atlas.
function surveyBlocks(scene,uniforms){
  const {count,cols,width,height,atlas,rows,sides,unit,points,moss}=peat.rubble
  const span=sides+1,size=count*rows*span
  const encoded=new Int16Array(unpack(points).buffer),cover=unpack(moss)
  if(encoded.length!==3*size||cover.length!==count)throw Error('Invalid shore block survey')
  const xyz=new Float32Array(3*size),uv=new Float32Array(2*size),seat=new Float32Array(size)
  const faces=new Uint16Array(count*sides*(rows-2)*6)
  let end=0
  for(let k=0;k<count;k++)for(let j=0;j<rows;j++){
    let e=0,n=0,z=0
    for(let i=0;i<span;i++){
      const a=(k*rows+j)*span+i,b=a+span
      e+=encoded[a*3];n+=encoded[a*3+1];z+=encoded[a*3+2]
      xyz[a*3]=-unit*e;xyz[a*3+1]=unit*z;xyz[a*3+2]=unit*n
      uv[a*2]=(k%cols*width+3.5+i/sides*(width-7))/(cols*width)
      uv[a*2+1]=(atlas-Math.floor(k/cols)*height-3.5-j/(rows-1)*(height-7))/sheetHeight
      seat[a]=cover[k]/255
      if(i===sides||j===rows-1)continue
      if(j>0){
        faces[end++]=a;faces[end++]=a+1;faces[end++]=b
      }
      if(j<rows-2){
        faces[end++]=b;faces[end++]=a+1;faces[end++]=b+1
      }
    }
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(xyz,3))
  geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
  geometry.setAttribute('seat',new T.BufferAttribute(seat,1))
  geometry.setIndex(new T.BufferAttribute(faces,1))
  geometry.computeVertexNormals()
  const material=new T.ShaderMaterial({uniforms,vertexShader,fragmentShader,defines:{NORTH_BLOCK:1}})
  const blocks=new T.Mesh(geometry,material)
  blocks.name='北潭 · 玄武岩块'
  blocks.userData.riverCaster=true
  scene.add(blocks)
}

// Each sedge fan and gravel fragment starts inside a rendered triangle.
// The field records the observed vegetation and talus at that very cell.
function accents(scene,uniforms,ground){
  const field=new Int8Array(unpack(peat.field).buffer)
  const {nx,ny}=grid
  const src=ground.attributes.position.array,tex=ground.attributes.uv.array
  const rnd=random(835051)
  const tuft=[],chips=[]
  for(let j=1;j<ny;j++)for(let i=1;i<nx;i++){
    const a=j*nx+i,k=field[a]
    if(!k||!src[3*a]||!src[3*(a-1)]||!src[3*(a-nx)]||!src[3*(a-nx-1)])continue
    if(k>0){
      if(rnd()<k*.0095)tuft.push(a)
    }else if(rnd()<-k*.0141)chips.push(a)
  }
  const vertices=tuft.length*25+chips.length*14
  const position=new Float32Array(3*vertices),sample=new Float32Array(2*vertices)
  const tone=new Float32Array(3*vertices)
  const faces=new Uint32Array(45*tuft.length+72*chips.length)
  let cursor=0,tip=0,cx,cy,cz,u,v
  function start(a){
    const b=a-nx
    const t=rnd(),s=rnd(),first=t+s<1
    const q=first?1-s-t:s+t-1,r=first?s:1-t,w=first?t:1-s
    const j=first?b-1:a,l=a-1
    cx=src[3*j]*q+src[3*b]*r+src[3*l]*w
    cy=src[3*j+1]*q+src[3*b+1]*r+src[3*l+1]*w
    cz=src[3*j+2]*q+src[3*b+2]*r+src[3*l+2]*w
    u=tex[2*j]*q+tex[2*b]*r+tex[2*l]*w
    v=tex[2*j+1]*q+tex[2*b+1]*r+tex[2*l+1]*w
  }
  function point(x,y,z,t,light,tint){
    const k=cursor++
    position[3*k]=cx+x;position[3*k+1]=cy+y;position[3*k+2]=cz+z
    sample[2*k]=u;sample[2*k+1]=v
    tone[3*k]=t;tone[3*k+1]=light;tone[3*k+2]=tint
  }
  function tri(a,b,c){faces[tip++]=a;faces[tip++]=b;faces[tip++]=c}
  for(const a of tuft){
    start(a)
    const rank=(.051+.091*rnd())*(.67+.33*field[a]/15)
    const tint=rnd(),phase=rnd()*6.283
    for(let j=0;j<5;j++){
      const k=cursor,angle=phase+j*2.39+rnd()*.31
      const x=Math.cos(angle),z=Math.sin(angle)
      const r=rank*(.69+.47*rnd())
      const width=.00165+.0025*rnd(),splay=r*(.27+.65*rnd())
      const h=r*(1.06-.36*splay/r),light=.74+.53*rnd()
      for(const side of [-1,1])
        point(-width*z*side,-.013,width*x*side,0,.39*light,tint)
      for(const side of [-1,1])
        point(.284*x*splay-width*.74*z*side,h*.59,.284*z*splay+width*.74*x*side,.52,light,tint)
      point(x*splay-.09*r,h,z*splay,1,1.48*light,tint)
      tri(k,k+2,k+1);tri(k+1,k+2,k+3);tri(k+2,k+4,k+3)
    }
  }
  for(const a of chips){
    start(a)
    const k=cursor,angle=rnd()*6.283
    const r=.028+.149*rnd()**2.41,h=r*(.51+.46*rnd())
    const width=r*(.63+.41*rnd()),tilt=rnd()-.5
    const tint=rnd(),light=.64+.65*rnd()
    point(0,-h,0,-1,.41,tint)
    for(let j=0;j<6;j++){
      const phi=angle+j*1.0472+.27*rnd()
      const x=-Math.cos(phi)*r,z=Math.sin(phi)*width
      const lower=.77+.29*rnd(),upper=.52+.43*rnd()
      point(x*lower,-h*(.16+.4*rnd()),z*lower,-1,.42*light,tint)
      point(x*upper,h*(.35+.35*rnd())+tilt*x*.45,z*upper,-1,light,tint)
      const m=k+1+2*j,b=k+1+2*((j+1)%6)
      tri(k,b,m);tri(m,b,m+1);tri(m+1,b,b+1);tri(m+1,b+1,k+13)
    }
    point(0,.82*h,0,-1,1.12*light,tint)
  }
  const geometry=new T.BufferGeometry()
  geometry.setAttribute('position',new T.BufferAttribute(position,3))
  geometry.setAttribute('uv',new T.BufferAttribute(sample,2))
  geometry.setAttribute('tone',new T.BufferAttribute(tone,3))
  geometry.setIndex(new T.BufferAttribute(faces,1))
  geometry.computeVertexNormals()
  const grass=new T.Mesh(geometry,new T.ShaderMaterial({uniforms,side:T.DoubleSide,
    vertexShader:`
      uniform float seconds;
      varying vec3 p,N,shade;
      varying vec2 chart;
      attribute vec3 tone;
      void main(){
        p=position;N=normal;shade=tone;chart=uv;
        float wind=sin(2.31*seconds+.42*p.x+.66*p.z)+.49*sin(4.37*seconds+1.22*p.x);
        p.xz+=max(0.,tone.x)*wind*vec2(.009,.004);
        gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader:shared+`
      uniform sampler2D peatPhoto,basalt,lichen;
      ${seasonal}
      uniform vec3 craft;
      uniform float flying;
      varying vec2 chart;
      varying vec3 shade;
      void main(){
        vec3 ray=p-cameraPosition;
        float dist=length(ray);ray/=dist;
        vec3 sampleColor=texture2D(peatPhoto,chart).rgb;
        vec3 n=normalize(N);
        vec3 color;
        if(shade.x<-.5){
          n=normalize(mix(n,normalize(cross(dFdx(p),dFdy(p))),.76));
          vec2 q=p.xz+vec2(.294,.78)*p.y;
          vec3 chip=texture2D(basalt,q*1.14,-.51).rgb;
          vec3 lichenTone=texture2D(lichen,q*.83,-.35).rgb;
          vec3 mineral=mix(chip*vec3(1.11,1.26,1.39),lichenTone,.51*smoothstep(.61,.94,shade.z));
          color=mix(mineral,sampleColor,.41);
        }else{
          n=normalize(vec3(0.,1.,.0)+.34*n);
          vec3 blade=mix(vec3(.433,.489,.153),vec3(.604,.568,.291),smoothstep(.66,.94,shade.z));
          color=mix(sampleColor,blade,.46);
        }
        vec3 source=pow(max(color,vec3(.032)),vec3(2.17));
        vec3 neutral=pastureTint(source);
        vec3 dry=winterGrass(neutral,chart);
        vec3 frost=source*vec3(.811,.764,.698);
        vec3 albedo=(shade.x<-.5?mix(neutral,frost,harvest):mix(neutral,dry,.87))*shade.y;
        vec3 lit=surface(albedo,n,.81)*shipShadow(p,craft,flying);
        gl_FragColor=vec4(air(lit,ray,dist),1.);
        #include <colorspace_fragment>
      }`
  }))
  grass.name='北潭 · 草簇与碎石'
  grass.userData.riverReceiver=true
  scene.add(grass)
}
