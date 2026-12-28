import * as T from 'three'
import {inflateMap} from './decode.js'
import {random} from '../outside-art.js'
import {shared} from './light.js'
import {southVertex} from './bench.js'
import beds from './beds.json'
import apron from './apron.json'
import {eastChips} from './eastern-cover.js'
import {lowerChips} from './lower-film.js'
import {fieldStones} from './swales.js'
import atlas from './faces.json'
import ascent from './ascent.json'

// Offcuts settle in small groups at the base of a cliff, and along the
// broken rim just above it. The fragments are modelled individually.
// Circles of equally spaced stones are not inferred from height contours.
const vertex=`
${southVertex}
attribute vec4 fragment;
attribute vec4 lean;
attribute vec3 deposit;
varying vec3 p,N;
varying float root,variation,bleach;
uniform float screenHeight;
void main(){
  vec3 anchor=fragment.xyz;
  bedSignal=southAt(anchor);
  float radius=fragment.w;
  float dist=length(anchor-cameraPosition);
  float extent=radius*screenHeight*projectionMatrix[1][1]/max(1.,dist);
  bleach=deposit.z;
  float amount=smoothstep(.53,2.12,extent)*(1.-smoothstep(427.,890.+547.*step(.01,bleach),dist));
  if(amount<.01){
    p=anchor;N=vec3(0.,1.,0.);root=0.;variation=.0;
    gl_Position=vec4(0.,0.,-9.,1.);return;
  }
  vec2 a=lean.xy,b=vec2(-a.y,a.x);
  vec2 across=a*position.x+b*position.z*lean.z;
  float crest=position.y;
  if(bleach>0.){
    // A chipped top edge and a wide base keep small clasts from reading
    // as round, light-coloured pebbles glued to a dark wall.
    float chop=.52-.27*position.x+.13*position.z;
    crest=min(crest,chop);
    across*=1.247-.196*crest;
  }
  vec3 offset=vec3(across.x,crest*lean.w+dot(deposit.xy,across),across.y);
  p=anchor+offset*radius*amount;
  // As a stone becomes subpixel, settle it into its own contact point.
  p.y-=.07*radius*(1.-amount);
  vec2 sideways=a*normal.x+b*normal.z/lean.z;
  sideways-=deposit.xy*normal.y/lean.w;
  N=normalize(vec3(sideways.x,normal.y/lean.w,sideways.y));
  variation=lean.z+lean.w*.4;
  root=smoothstep(-.47,.65,position.y);
  gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);
}`
const fragment='#define SOUTH_DUSK\n'+shared+`
varying float root,variation,bleach;
uniform sampler2D basalt;
uniform sampler2D reliefShade;
uniform sampler2D joints;
uniform vec3 craft;
uniform float flying;
void main(){
  vec3 v=normalize(N);
  vec2 uv=p.xz+vec2(.32,.57)*p.y;
  vec3 rock=texture2D(joints,uv*.29,-.54).rgb-.5;
  vec3 fleck=texture2D(basalt,uv*.52,-.43).rgb;
  float g=clamp(.295+.17*variation+.13*rock.r+.16*rock.g+(fleck.r-.33)*.47,.14,.67);
  vec3 m=g*mix(vec3(1.067,1.015,.93),vec3(.98,.999,1.046),smoothstep(.86,1.49,variation));
  m=mix(m,vec3(.43,.434,.207)+rock.r*.19,smoothstep(.58,.96,v.y)*.43);
  if(bleach>0.){
    float mineral=.126+.62*bleach+.49*rock.g+.22*rock.r+.64*(fleck.g-.32);
    vec3 stone=vec3(1.071,1.044,.962)*clamp(mineral,.116,.669);
    float moss=smoothstep(.50,.96,v.y+.46*rock.b+.61*rock.g);
    // The exposed blocks on the crest have less yellow moss than the
    // scree apron. There are no marked stones between these two groups.
    float cover=p.z>1100.?.21:.48;
    m=mix(stone,vec3(.483,.464,.245)+rock.r*.2,cover*moss);
  }
  vec2 tc=vec2(.5-p.x*.0001,(p.z+3000.)/9000.);
  vec3 vis=hillside(p,texture2D(reliefShade,tc).rg);
  vec3 n=normalize(v+rock*.176);
  vec3 col=surface(pastureTint(pow(m,vec3(2.17))),n,dot(lightMix,vec3(vis.xy,1.)));
  col*=vis.z*(.37+.72*root)*shipShadow(p,craft,flying);
  vec3 ray=p-cameraPosition;
  gl_FragColor=vec4(air(col,normalize(ray),length(ray)),1.);
  #include <colorspace_fragment>
}`

export function fragments(ground,uniforms){
  const h=ground.elevation,layout=ground.stoneLayout??h,rnd=random(60482)
  const centers=[],patch=[]
  // Each loose fragment is embedded into an actual triangle. The largest
  // radius is 0.89 m. Steep drops are left to the solid interlocking ledges.
  for(let n=1002;n<1942;n+=5.25)for(let e=8;e<507;e+=5.25){
    const x=e+rnd()*5,y=n+rnd()*5,z=layout(x,y)
    if(z<176||z>461)continue
    const de=(layout(x+2,y)-layout(x-2,y))*.25,dn=(layout(x,y+2)-layout(x,y-2))*.25
    const slope=Math.hypot(de,dn)
    if(slope<.13||slope>1.28)continue
    const level=z-.0065*(x-260)-.0017*(y-1360)
    let edge=0
    for(const [top,height,confidence] of beds){
      const d=Math.min(Math.abs(level-top),Math.abs(level-top+height+1.5))
      edge=Math.max(edge,confidence*Math.max(0,1.-d*.27))
    }
    const marks=.5+.27*Math.sin(.085*x-.164*y)+.21*Math.cos(.087*x+.054*y)
    if(rnd()>.15+.27*edge+.22*marks)continue
    const count=1+Math.floor(rnd()*6)
    const size=.148+rnd()**1.27*(.285+.412*edge)
    for(let j=0;j<count;j++){
      const u=x+(rnd()-.5)*j*1.42,v=y+(rnd()-.5)*j*1.18
      const radius=size*(j===0?1:.19+.62*rnd()),angle=rnd()*6.283
      const bed=layout(u,v)
      if(radius<.089||bed>461.1||bed<165.)continue
      const low=Math.min(layout(u+radius,v),layout(u-radius,v),layout(u,v+radius),layout(u,v-radius))
      const height=.48+rnd()*.78
      const center=Math.min(bed-.04*radius,low+1.048-radius*height)
      if(center+radius*height*.88<bed+.046)continue
      const floor=h(u,v)
      const bottom=Math.min(h(u+radius,v),h(u-radius,v),h(u,v+radius),h(u,v-radius))
      const anchored=Math.min(floor-.04*radius,bottom+1.048-radius*height)
      centers.push(-u,anchored,v,radius)
      patch.push(Math.sin(angle),Math.cos(angle),.59+.53*rnd(),height)
    }
  }
  // The broad shelves north of the two cottages have sparse chips at
  // their top and piles of larger, brighter clasts along the lower edge.
  for(let n=431;n<1032;n+=2.23)for(let e=111;e<514;e+=2.23){
    const x=e+rnd()*2.2,y=n+rnd()*2.2
    const edge=ground.scarp(x,y),fan=ground.scarp(x,y,1)
    const concentration=.74*fan+.32*edge
    if(concentration<.03||rnd()>concentration)continue
    const size=.093+rnd()**1.73*(.26+.45*concentration)
    const number=2+Math.floor(rnd()*6)
    for(let j=0;j<number;j++){
      const u=x+(rnd()-.5)*j*.92,v=y+(rnd()-.5)*j*.92
      const r=size*(j===0?1:.13+.71*rnd()),angle=rnd()*Math.PI*2
      if(r<.072)continue
      const bed=h(u,v),rise=.52+.71*rnd()
      const lowest=Math.min(h(u+r,v),h(u-r,v),h(u,v+r),h(u,v-r))
      const center=Math.min(bed-.094*r,lowest+.973-r*rise)
      if(center+.76*r*rise<bed+.033)continue
      centers.push(-u,center,v,r)
      patch.push(Math.sin(angle),Math.cos(angle),.55+.61*rnd(),rise)
    }
  }
  // A few larger stones can be identified on the high shelf. Place
  // those at their projected centres, then scatter only smaller chips
  // downslope of them. The unseen underside stays below the surface.
  const bright=[],scatter=random(86731)
  for(const [x,y,size] of atlas.crest.blocks){
    const de=h(x+1,y)-h(x-1,y),dn=h(x,y+1)-h(x,y-1)
    const a=Math.atan2(dn,de)
    for(let i=0;i<21;i++){
      const s=i?size*(.108+.49*scatter()):size
      const step=i?(1.21+7.36*scatter())*size:0
      const bearing=a+(scatter()-.5)*3.43
      const e=x-step*Math.cos(bearing),n=y-step*Math.sin(bearing)
      const dx=(h(e-s,n)-h(e+s,n))/(2*s),dz=(h(e,n+s)-h(e,n-s))/(2*s)
      const slope=Math.hypot(dx,dz)
      if(i&&(s<.088||slope>2))continue
      const spin=bearing+scatter()*2.11
      const rise=.55+.46*scatter()
      // Keep the short axis tangent to the fall line on a steep shelf.
      // A horizontal footprint with a capped tilt left the downhill
      // corner of a few measured blocks well clear of the terrain.
      const angle=slope>.58?Math.atan2(-dx,dz):spin
      const tilt=slope>.58?.945:.86
      bright.push(dx*tilt,dz*tilt,(i?.433:.605)+.184*scatter())
      centers.push(-e,h(e,n)-.102*s,n,s)
      const across=(.51+.56*scatter())/Math.sqrt(1.+slope*slope)
      patch.push(Math.cos(angle),Math.sin(angle),across,rise)
    }
  }
  // Loose chips exposed by foot traffic. Keep their base in the slope,
  // including the crossing of the two turns at the bottom of the path.
  const stones=random(36355)
  for(let i=1;i<ascent.track.length;i++){
    const [x,y,r]=ascent.track[i-1],[e,n,q]=ascent.track[i]
    const dx=e-x,dz=n-y,len=Math.hypot(dx,dz)
    if(y<409||n>566)continue
    for(let j=0;j<len*6.8;j++){
      const t=stones(),w=r+(q-r)*t
      const side=(stones()-.5)*2.29*w
      const u=x+dx*t+side*dz/len,v=y+dz*t-side*dx/len
      const a=stones()*6.283
      const scale=.032+.117*stones()**4.1
      const ax=(h(u-.1,v)-h(u+.1,v))*5,az=(h(u,v+.1)-h(u,v-.1))*5
      const ease=.72/Math.max(1,Math.hypot(ax,az))
      const rise=.38+.43*stones()
      bright.push(ax*ease,az*ease,.325+.64*stones())
      centers.push(-u,h(u,v)-.147*scale,v,scale)
      patch.push(Math.cos(a),Math.sin(a),.53+.59*stones(),rise)
    }
  }
  lowerChips(h,random(286101),centers,patch,bright)
  eastChips(h,random(1470163),centers,patch,bright)
  const deposit=new Float32Array(3*(centers.length/4+apron.count))
  deposit.set(bright,centers.length/4*3-bright.length)
  const bytes=inflateMap(apron.clasts)
  // The cross-slope position and brightness come from the visible
  // highlights. Tilt each fragment into the actual slope. The unseen
  // thickness of a weathered stone is only inferred from its width.
  for(let k=0;k<apron.count;k++){
    const byte=j=>bytes[k+j*apron.count]
    const e=apron.west+(byte(0)+byte(1)*256)/apron.scale
    const n=apron.north-(byte(2)+byte(3)*256)/apron.scale
    const r=byte(4)/255,tone=byte(5)/255,edge=byte(6)/255,fan=byte(7)/255
    const a=(h(e-r,n)-h(e+r,n))/(2*r),b=(h(e,n+r)-h(e,n-r))/(2*r)
    const slope=Math.hypot(a,b)
    const steep=Math.min(1,slope*.79)
    const tilt=.828/Math.max(1,slope*.598)
    const angle=Math.atan2(a,-b)+(rnd()-.5)*(1.87+1.55*fan-.95*steep)
    // Scaled roughness can enlarge the tallest block. Keep the same
    // headroom above the contact for every scattering sequence.
    const rise=Math.min(.63+.19*edge+.57*rnd(),1.14/r)
    const cross=.62+.57*rnd()-.28*steep
    const z=h(e,n)-(.043+.16*rnd()+.108*steep)*r
    deposit.set([a*tilt,b*tilt,tone*(1-.23*steep)],centers.length/4*3)
    centers.push(-e,z,n,r)
    patch.push(Math.cos(angle),Math.sin(angle),cross,rise)
  }
  const stone=new T.IcosahedronGeometry(1,0)
  const pos=stone.attributes.position
  for(let i=0;i<pos.count;i++){
    const x=pos.getX(i),y=pos.getY(i),z=pos.getZ(i)
    pos.setXYZ(i,x*.98+y*.16,Math.min(y*1.12,.75-.13*x+.17*z),z-.144*y)
  }
  stone.computeVertexNormals()
  const geo=new T.InstancedBufferGeometry()
  geo.setAttribute('position',pos)
  geo.setAttribute('normal',stone.attributes.normal)
  geo.setAttribute('fragment',new T.InstancedBufferAttribute(new Float32Array(centers),4))
  geo.setAttribute('lean',new T.InstancedBufferAttribute(new Float32Array(patch),4))
  geo.setAttribute('deposit',new T.InstancedBufferAttribute(deposit,3))
  geo.instanceCount=centers.length/4
  geo.boundingSphere=new T.Sphere(new T.Vector3(-257,250,1184),908)
  const material=new T.ShaderMaterial({uniforms,vertexShader:vertex,fragmentShader:fragment})
  const mesh=new T.Mesh(geo,material)
  mesh.name='岩台 · 崩落岩块'
  mesh.add(fieldStones(ground,material))
  return mesh
}

