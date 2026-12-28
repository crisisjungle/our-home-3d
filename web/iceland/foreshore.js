import * as T from 'three'
import {inflateMap} from './decode.js'
import observed from './foreshore.json'
import {random} from '../outside-art.js'
import {rock,shared,surfaceVertex} from './light.js'

// The western entrance to Grundarfjörður. The shared half-metre lattice
// holds two exposed gravel bars and a grassy basalt spur. Fractional
// cover follows those surfaces in the sun, the room and the reflection.
const boundary=`
float lipWeight(vec2 en){
  vec2 margin=min(en-vec2(1140.,-480.),vec2(1360.,-340.)-en);
  return smoothstep(1.,20.,margin.x)*smoothstep(1.,19.,margin.y);
}`
// The river orthophoto and this sheet are over a kilometre apart.
// Reuse the inactive bank slot on these tiles alone. R is signed local
// contrast from matched stones on the two ground images. G records
// short-range occlusion where actual clasts meet the ground.
function measuredSheet(){
  const w=1024,h=768,values=new Uint8Array(w*h*2)
  const bytes=inflateMap(observed.contrast)
  const signed=new Int8Array(bytes.buffer,bytes.byteOffset,bytes.length)
  if(signed.length!==w*h)throw Error('Unexpected intertidal contrast')
  for(let k=0;k<signed.length;k++)values[2*k]=128+signed[k]*8
  const t=new T.DataTexture(values,w,h,T.RGFormat)
  t.generateMipmaps=true
  t.minFilter=T.LinearMipmapLinearFilter
  t.magFilter=T.LinearFilter
  t.anisotropy=4;t.needsUpdate=true
  return t
}
function stamp(texture,stones){
  const {width,height,data}=texture.image
  for(const [x,,z,r] of stones){
    const u=(-x-1226)*16-.5,v=(-400-z)*16-.5
    const h=21*r+.5
    if(u<h||u>=width-h||v<h||v>=height-h)continue
    for(let j=Math.ceil(v-h);j<v+h;j++)for(let i=Math.ceil(u-h);i<u+h;i++){
      const k=2*(i+j*width)+1
      const d=((i-u)**2+(j-v)**2)/(h*h)
      if(d<1)data[k]=Math.max(data[k],Math.round(255*(1.-d)**1.13))
    }
  }
  texture.needsUpdate=true
}

export function mouthMaterial(mat){
  if(!mat?.isShaderMaterial)return mat
  const vertexShader='varying vec2 cap;\n'+surfaceVertex.replace('p=position;', 'cap=uv;p=position;')
  const chart=measuredSheet()
  const ground=new T.ShaderMaterial({uniforms:{...mat.uniforms,bankPhoto:{value:chart}},vertexShader,
    fragmentShader:'#define SOUTH_DUSK\n'+rock+boundary+`
    varying vec2 cap;
    // Irregular gravel under the resolved blocks. Keep the bed fixed
    // in metres while reducing lost subpixel highlights in the distance.
    vec3 cobbles(vec2 t){
      vec2 u=floor(t),v=fract(t);
      float d=9.,second=9.,fleck=.5;
      for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){
        vec2 o=vec2(x,y);
        float a=hash(u+o);
        float b=fract(a*23.17+.38);
        vec2 q=o+.1+.8*vec2(a,b)-v;
        float r=dot(q,q);
        if(r<d){
          second=d;d=r;fleck=fract(a*61.12);
        }else second=min(second,r);
      }
      float gap=smoothstep(.0,.18,second-d);
      float top=smoothstep(.0,.42,second-d)*(1.-.69*smoothstep(.04,.67,d));
      return vec3(gap,top,fleck);
    }

    void main(){
      if(cameraPosition.y<0.&&p.y<0.)discard;
      vec3 ray=p-cameraPosition;float dist=length(ray);ray/=dist;
      vec2 en=vec2(-p.x,p.z);
      vec3 normal=normalize(N);
      vec3 c=atmoRock(p,normal,dist);
      float blend=lipWeight(en);
      if(blend>.001){
        vec2 q=en+vec2(.28,-.46)*p.y;
        float rough=noise(q*.94),clump=noise(q*.206),curlA=noise(q*.327);
        vec2 fold=vec2(curlA,clump)-.5;
        vec2 base=q+fold*.25;
        float chip=texture2D(crags,base*.53).g;
        float flake=texture2D(basalt,q*.369).r;
        float moss=.53*fbm(base*1.794)+.47*noise(q*3.74);
        float blade=texture2D(turf,base*.079).g;
        float gravel=noise(base*8.14),grain=noise(q*24.7),grain2=noise(base*41.6);
        float item=chip*.46+grain*.72+.49*flake+.44*gravel;
        float gap=smoothstep(.55,1.05,item);
        float lit=smoothstep(.76,1.46,item);
        vec2 seat=vec2(en.x-1226.,-400.-en.y)/vec2(64.,48.);
        vec2 sampleAt=texture2D(bankPhoto,seat,-.49).rg;
        float detail=sampleAt.r-.50196;
        float contact=sampleAt.g;
        vec2 cellAt=mat2(.768,.64,-.64,.768)*q*vec2(9.42,8.17)+fold*.55+vec2(gravel,grain)*.128;
        float pitch=max(length(dFdx(cellAt)),length(dFdy(cellAt)));
        float close=(1.-smoothstep(.3,1.52,pitch))*(1.-cap.x)*(.53+.39*rough);
        vec3 cells=vec3(.75,.4,.5);
        if(close>.002)cells=cobbles(cellAt);
        float sun=july;
        float shelf=1.-smoothstep(1224.,1247.,en.x);
        float dry=smoothstep(.04,1.06,p.y+.41*(rough-.5)+.25*(chip-.31)-.18*shelf);
        float wet=1.-smoothstep(.1,.459,p.y+.35*(gravel-.52)+.17*(flake-.38)-.025*shelf);
        float flags=smoothstep(.19,.77,cap.y+.44*(chip-.38)+.27*(rough-.55));
        float cover=smoothstep(.052,.61,cap.x+.39*(moss-.46)+.27*(gravel-.52));
        vec3 bank=mix(vec3(.057,.027,.007),vec3(.34,.263,.191),dry);
        bank*=.62+.52*rough+.33*(clump-.39);
        bank*=.49+.27*grain2+.36*gap+.62*lit;
        bank+=vec3(.088,.09,.093)*smoothstep(.91,1.39,item)*(.54+.39*dry);
        bank*=mix(vec3(1.065,1.,.96),vec3(.5,.42,.316),wet);
        bank*=mix(1.,.47+cells.x*(.035+cells.z*.75)+cells.y*.53,close);
        bank*=clamp(1.+2.46*detail,.46,1.76);
        float drift=smoothstep(.21,.78,clump+.42*(moss-.45));
        float wrack=1.-smoothstep(.013,.094,abs(p.y-1.41+.28*(rough-.5)+.28*(moss-.5)));
        bank*=1.-.47*wrack*drift*smoothstep(-452.,-435.,p.z);
        vec3 lava=mix(vec3(.056,.047,.036),vec3(.276,.205,.15),smoothstep(.11,.81,flake+.36*chip));
        lava*=.42+.61*chip+.77*gravel+.42*grain;
        vec3 field=mix(vec3(.037,.077,.012),vec3(.256,.277,.047),smoothstep(.18,.9,.35*clump+.28*blade+.42*moss));
        field=mix(field,vec3(.184,.135,.048)*(.51+.9*blade),autumn);
        field=mix(field,vec3(.261,.173,.081)*(.45+.84*blade),harvest);
        field*=.27+.68*blade+.39*clump+.65*gravel+.349*grain2;
        field=lowPasture(p,field,vec2(cover,blade),.86,dist);
        float hay=smoothstep(.34,.79,fbm(vec2(.81,.36)*base+.591*fold)+.34*(gravel-.5));
        field*=mix(vec3(.82,.88,.79),vec3(1.34,1.12,.99),hay);
        field*=mix(vec3(.86,.96,.84),vec3(1.05,1.04,.94),smoothstep(.11,.67,rough+.34*(blade-.5)));
        field*=mix(vec3(1.),vec3(1.37,1.19,.98),sun*smoothstep(-441.,-430.,en.y));
        vec3 soil=mix(bank,lava,flags);
        soil=mix(soil,field,cover);
        float ao=1.-.21*(1.-gap)-.24*flags*(1.-gravel)-.27*(1.-smoothstep(.49,.86,normal.y));
        ao*=1.-contact*.65;
        ao*=.97+.17*detail;
        vec3 n=brokenNormal(normal,p,.065*flake+.026*grain+.047*chip+.047*gravel+.023*moss+.027*cells.y*close+.04*detail);
        vec3 land=surface(soil,n,.98)*ao*shipShadow(p,craft,flying);
        c=mix(c,land,blend);
      }
      // The U-turn has a narrow grassy centre. Its southern half falls
      // outside the original photographic beach. Keep the short turf
      // between the two gravel mouths even where the tidal blend ends.
      vec2 island=en-vec2(1311.65,-485.1);
      float along=island.x+.055*island.y;
      float across=island.y-.055*island.x;
      if(abs(along)<17.&&across>3.1&&across<12.5){
        float blade=texture2D(turf,en*.11).r;
        float broad=noise(en*.38);
        float local=fbm(en*1.65);
        float grassIsland=smoothstep(3.49,4.44,across+.36*local)*
          (1.-smoothstep(14.15,16.,abs(along)+.48*local))*(1.-smoothstep(10.,12.5,across));
        vec3 moss=mix(vec3(.055,.093,.023),vec3(.176,.196,.058),smoothstep(.23,.7,broad+.47*(blade-.51)));
        moss=pastureTint(moss)*(.46+.63*blade+.53*local);
        vec3 face=brokenNormal(normal,p,.054*local+.043*blade);
        c=mix(c,surface(moss,face,.98)*shipShadow(p,craft,flying),grassIsland);
      }
      gl_FragColor=vec4(air(c,ray,dist),1.);
      #include <colorspace_fragment>
    }`})
  ground.addEventListener('dispose',()=>chart.dispose())
  return ground
}

// Sample actual signed bed elevation at the sea datum, not the 20 m
// coast distance. Bias dry texels beyond zero to preserve the break in
// both channels under bilinear filtering.
export function mouthMap({foreshore:grid}){
  const {heights,nx,ny}=grid
  const bytes=new Uint8ClampedArray(nx*ny)
  for(let i=0;i<bytes.length;i++)bytes[i]=128+56*heights[i]
  const t=new T.DataTexture(new Uint8Array(bytes.buffer),nx,ny,T.RedFormat)
  t.magFilter=t.minFilter=T.LinearFilter
  t.needsUpdate=true
  return t
}
export const mouthWater=boundary+`
uniform sampler2D mouthDepth;
float lipHeight(vec2 en){
  vec2 uv=vec2(en.x-1140.,-340.-en.y)*2.+.5;
  return (255.*texture2D(mouthDepth,uv/vec2(441.,281.)).r-128.)/56.;
}
vec3 lowWater(vec3 sea,vec2 en,float h,float dist,vec3 normal,float wave,float chop){
  float swell=.37*sin(dot(en,vec2(.38,1.27))+seconds*2.1)+.38*wave+.37*chop;
  float wash=1.-smoothstep(.011,.202,abs(h+.055+.062*swell));
  float shallow=1.-smoothstep(.12,1.07,-h);
  float rim=noise(en*vec2(1.51,2.03)+seconds*vec2(.14,.72));
  float pebble=noise(en*vec2(5.71,8.4)+swell*.37);
  vec3 bed=vec3(.046,.049,.033)*(.48+.56*pebble+.5*rim);
  float stream=(1.-smoothstep(-434.,-418.,en.y))*smoothstep(1236.,1248.,en.x)*(1.-smoothstep(1253.,1261.,en.x));
  vec3 littoral=mix(sea,surface(bed,normal,1.),shallow*(.32+.22*rim+.12*stream));
  float head=smoothstep(.89,1.39,rim+.36*pebble+.42*swell);
  float foam=wash*head*(.23+.12*chop)*(1.-smoothstep(145.,560.,dist));
  return mix(littoral,surface(vec3(.58,.65,.67),normal,1.),foam);
}`

// Head-sized fragments concentrate on the two wet shelves. The leading
// blocks on the turf lip are tied to the 170/172 stereo cloud. Smaller
// stones are a stationary reconstruction, not individual measurements.
const blocks=[
  [1272.36,-435.77,.81],[1272.65,-436.69,.69],[1273.28,-437.11,.63],[1274.41,-436.19,.77],
  [1275.33,-436.72,.89],[1276.84,-435.91,.49],[1276.86,-435.19,.61],[1278.29,-436.68,.54],
  [1279.39,-437.55,.89],[1280.23,-436.18,.61],[1281.04,-437.05,.81],[1282.32,-437.25,.74],
  [1282.88,-437.66,.63],[1283.51,-437.29,.61],[1285.08,-435.11,.58],[1285.63,-434.94,.44],
  [1273.25,-434.02,.53],[1271.64,-433.84,.67],[1270.77,-432.46,.72],[1270.36,-431.79,.65],
  [1268.94,-431.08,.51],[1270.43,-434.96,.57],[1270.93,-435.13,.46],[1272.69,-432.91,.49]
]
const chipsVertex=`
  attribute vec4 seated;
  attribute vec4 scale;
  attribute vec4 toe;
  uniform float screenHeight;
  varying vec3 p,N;
  varying vec3 grainType;
  void main(){
    float size=seated.w;
    float range=length(seated.xyz-cameraPosition);
    float span=size*screenHeight*projectionMatrix[1][1]/max(1.,range);
    float rise=smoothstep(.6,2.78,span)*(1.-smoothstep(305.,530.,range));
    vec2 along=scale.xy,crossAxis=vec2(-along.y,along.x);
    vec2 across=along*position.x+crossAxis*position.z*scale.z;
    float high=position.y;
    high=min(high,.67+.17*position.x-.14*position.z+.13*toe.z);
    across*=1.17-.17*high+.089*position.x+.118*position.z;
    vec3 offset=vec3(across.x,high*scale.w+dot(across,toe.xy),across.y);
    p=seated.xyz+offset*rise*size;
    p.y-=.067*size*(1.-rise);
    vec2 n=along*normal.x+crossAxis*normal.z/scale.z-toe.xy*normal.y/scale.w;
    N=normalize(vec3(n.x,normal.y/scale.w,n.y));
    grainType=vec3(toe.z,toe.w,smoothstep(-.25,.66,high));
    gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
  }`
const chipsFragment=shared+`
  uniform sampler2D basalt;
  uniform sampler2D joints;
  uniform float flying;
  uniform vec3 craft;
  varying vec3 grainType;
  void main(){
    vec3 w=N*N;

    vec3 flake=w.y*texture2D(basalt,p.xz*.98,-.32).rgb
      +w.x*texture2D(basalt,p.yz*.98,-.36).rgb
      +w.z*texture2D(basalt,p.xy*.98,-.36).rgb;
    vec3 seam=w.y*texture2D(joints,p.xz*.81,-.41).rgb
      +w.x*texture2D(joints,p.yz*.81,-.41).rgb
      +w.z*texture2D(joints,p.xy*.81,-.41).rgb;
    float v=grainType.x;
    float chip=w.y*noise(p.xz*18.3)+w.x*noise(p.yz*15.1)+w.z*noise(p.xy*16.9);
    float salt=smoothstep(.096,.72,flake.g*.55+seam.g*.32+chip*.37);
    float value=clamp(.127+.276*v+.293*salt+.349*(seam.x-.49)+.29*(chip-.5),.075,.8);
    vec3 c=value*mix(vec3(1.073,.946,.794),vec3(.979,.957,.928),smoothstep(.49,.92,v));
    float tide=smoothstep(.01,.47,p.y+.09*salt);
    vec3 n=normalize(N+.39*(seam-.39)+.15*(flake-.42));
    float algae=(1.-tide)*smoothstep(.24,.74,n.y+.22*v);
    float moss=grainType.y*smoothstep(.55,.95,n.y+.37*(flake.g-.41));
    c=mix(c,vec3(.45,.398,.196)*(.53+.75*salt),moss*.68);
    c=mix(c,vec3(.319,.236,.115)*(.51+.61*salt),algae*.75);
    c*=.52+.48*tide;
    c*=mix(vec3(1.),vec3(1.21,1.1,.927),grainType.y);
    vec3 col=surface(pow(max(c,vec3(.012)),vec3(2.17)),n,.98);
    col*=shipShadow(p,craft,flying)*(.383+.795*grainType.z);
    vec3 ray=p-cameraPosition;
    gl_FragColor=vec4(air(col,normalize(ray),length(ray)),1.);
    #include <colorspace_fragment>
  }`

export function mouthStones(grid,uniforms,texture){
  const {nx,cover,e:base,n:top,step,sample}=grid
  const randomize=random(1982505723),stones=[]
  const sat=x=>Math.max(0,Math.min(1,x))
  function plant(e,n,r,slab=0){
    const y=sample(e,n)
    if(y< -r*.52)return
    const t=Math.max(.21,r*.71)
    const dx=(sample(e-t,n)-sample(e+t,n))/(2*t),dz=(sample(e,n+t)-sample(e,n-t))/(2*t)
    const slope=Math.hypot(dx,dz)
    const w=slab? .68+randomize()*.53:.46+randomize()*.55
    const h=slab? .83+randomize()*.42:.43+randomize()*.64
    const low=Math.min(y,sample(e-t,n),sample(e+t,n),sample(e,n-t),sample(e,n+t))
    const seat=Math.min(y-r*(slab? .042:.089),low+.76-r*h*.69)
    if(seat<y-r*h*.63)return
    const a=randomize()*6.2832
    const value=slab? .34+.53*randomize():Math.pow(randomize(),1.071)
    const tilt=Math.min(.85,.67/Math.max(.01,slope))
    stones.push([-e,seat,n,r,Math.cos(a),Math.sin(a),w,h,dx*tilt,dz*tilt,value,slab])
  }
  for(const [e,n,r] of blocks){
    plant(e,n,r,1)
    for(let j=0;j<5;j++)plant(e+2.3*r*(randomize()-.5),n+2.3*r*(randomize()-.5),r*(.14+.46*randomize()),1)
  }
  for(let i=0;i<12640;i++){
    const east=i<8460?1224+72*randomize():1157+187*randomize()
    const north=i<8460?-453+52*randomize():-457+76*randomize()
    const z=sample(east,north)
    if(z<-.32||z>3.18)continue
    const k=2*(Math.round((east-base)/step)+Math.round((top-north)/step)*nx)
    const grass=cover[k]/255,chunk=cover[k+1]/255
    const line=.52+.23*Math.sin(east*.88+north*.94)+.19*Math.cos(.85*north-.45*east)
    const wet=sat((.63-z)*2.1)
    if(randomize()>(1.-grass)*(.31+.43*line+.45*wet+.54*chunk))continue
    const size=.064+Math.pow(randomize(),2.19)*(.115+.108*wet+.14*chunk)
    plant(east,north,size,chunk*.7)
    if(randomize()<.23+wet*.24){
      const x=east+(randomize()-.5)*1.2
      const y=north+(randomize()-.5)*1.2
      plant(x,y,size*(.49+.41*randomize()))
    }
  }
  stamp(texture,stones)
  stones.sort((a,b)=>b[3]-a[3])
  const clast=new T.IcosahedronGeometry(1,0)
  clast.rotateZ(.93);clast.rotateX(.594)
  const geometry=new T.InstancedBufferGeometry()
  geometry.setAttribute('position',clast.attributes.position)
  geometry.setAttribute('normal',clast.attributes.normal)
  const data=new T.InstancedInterleavedBuffer(new Float32Array(stones.flat()),12)
  for(const [i,name] of ['seated','scale','toe'].entries())
    geometry.setAttribute(name,new T.InterleavedBufferAttribute(data,4,4*i))
  geometry.instanceCount=stones.length
  geometry.boundingSphere=new T.Sphere(new T.Vector3(-1250,2,-418),110)
  const material=new T.ShaderMaterial({uniforms,vertexShader:chipsVertex,fragmentShader:chipsFragment})
  const mesh=new T.Mesh(geometry,material)
  mesh.name='格伦达菲厄泽 · 浅滩礁石'
  mesh.userData.prepareArrival=true
  const bounds=new T.Box3(new T.Vector3(-1347,-1,-459),new T.Vector3(-1154,6,-378))
  mesh.onBeforeRender=(_,scene,camera)=>{
    const range=bounds.distanceToPoint(camera.position)
    const threshold=range*.6/Math.max(1,(uniforms.screenHeight?.value??900)*camera.projectionMatrix.elements[5])
    let lo=0,hi=range>530?0:data.count
    while(lo<hi){
      const k=(lo+hi)>>>1
      if(data.array[12*k+3]<threshold)hi=k
      else lo=k+1
    }
    geometry.instanceCount=lo
  }
  mesh.add(pastureWire(grid,uniforms))
  return mesh
}

// The visible strip of June 2015 pasture wire. Three of the front
// posts appear in both ground shots. The return follows the west view.
const barrier=[
  [1251.65,-462.99,1.05],[1254.67,-460.01,1.14],[1257.12,-457.38,1.09],
  [1259.02,-453.16,1.08],[1264.83,-448.62,1.08],[1271.03,-444.14,1.16],
  [1277.34,-440.39,.87],[1283.87,-438.03,1.15],[1290.52,-437.56,1.08],
  [1296.31,-438.54,1.04],[1302.34,-439.78,1.12]
]
function pastureWire(grid,uniforms){
  const positions=[],tints=[],faces=[]
  function taper(a,b,start,end,c,sides){
    const up=new T.Vector3().subVectors(b,a).normalize()
    const axis=Math.abs(up.y)>.94?new T.Vector3(1,0,0):new T.Vector3(0,1,0)
    const u=new T.Vector3().crossVectors(up,axis).normalize()
    const v=new T.Vector3().crossVectors(up,u).normalize()
    const index=positions.length/3
    for(const [p,r] of [[a,start],[b,end]])for(let i=0;i<sides;i++){
      const t=i*6.2831853/sides
      const q=p.clone().addScaledVector(u,r*Math.sin(t)).addScaledVector(v,r*Math.cos(t))
      positions.push(q.x,q.y,q.z);tints.push(...c)
    }
    for(let i=0;i<sides;i++){
      const k=index+i,j=index+(i+1)%sides
      faces.push(k,k+sides,j,j,k+sides,j+sides)
      if(i>0&&i<sides-1)faces.push(index+sides,j+sides,k+sides)
    }
  }
  let previous
  for(const [e,n,h] of barrier){
    const low=grid.sample(e,n)
    const top=new T.Vector3(-e,low+h,n)
    taper(new T.Vector3(-e,low-.19,n),top,.054,.043,[.42,.312,.19],7)
    if(previous)for(const offset of [.076,.52]){
      let a=previous.clone();a.y-=offset
      for(let k=1;k<=5;k++){
        const t=k/5,b=previous.clone().lerp(top,t)
        b.y-=offset+.208*t*(1.-t)
        taper(a,b,.011,.011,[.43,.417,.35],3)
        a=b
      }
    }
    previous=top
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  geo.setAttribute('tone',new T.Float32BufferAttribute(tints,3))
  geo.setIndex(faces);geo.computeVertexNormals()
  const material=new T.ShaderMaterial({uniforms,
    vertexShader:`
      varying vec3 p,N,board;
      attribute vec3 tone;
      void main(){
        p=position;N=normal;board=tone;
        gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
      }`,
    fragmentShader:shared+`
      varying vec3 board;
      uniform float flying;
      uniform vec3 craft;
      void main(){
        vec3 ray=p-cameraPosition;
        float vein=noise(p.xz*31.+p.y*.76);
        vec3 c=surface(board*(.67+.57*vein),normalize(N),1.)*shipShadow(p,craft,flying);
        gl_FragColor=vec4(air(c,normalize(ray),length(ray)),1.);
        #include <colorspace_fragment>
      }`})
  const wire=new T.Mesh(geo,material)
  wire.name='镇西 · 木桩牧栏'
  wire.userData.prepareArrival=true
  return wire
}
