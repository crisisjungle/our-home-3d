import * as T from 'three'
import {random} from '../outside-art.js'
import head from './upstream.json'
import {shared} from './light.js'

const {lerp,smoothstep:smooth,clamp}=T.MathUtils
const {sin,cos,abs,hypot,max,min}=Math

// In local metres. The drone mosaic (Náttúrufræðistofnun, 2021-08-17)
// constrains the low gravel bar south of the bridge pool, the cut in the
// opposite bank and the bend to E−53. The rest follows the older orthophoto
// and DEM section centres. Water level, bed depth and roughness are models.
// E, south bank N, north bank N, level.
const bend=[
  [-75,-46,-26.8,21.17],[-70,-41,-21.8,21.17],[-64,-35,-15.7,21.17],
  [-60,-30.7,-13.5,21.03],[-56,-26.6,-10.3,20.88],[-53.25,-23.7,-8.1,20.82],
  [-50,-21.6,-5.51,20.71],[-47,-19.63,-3.46,20.62],[-43,-17.19,-1.32,20.47],
  [-39,-15.16,.07,20.31],[-37,-14.55,-.55,20.24],[-35,-13.41,1.08,20.17],
  [-33,-12.58,2.01,20.1],[-30,-11.13,2.32,20.06],[-28,-10.12,2.72,20.03],
  [-25,-9.45,3.11,19.99],[-23,-8.74,2.29,19.96],[-21,-8.23,1.77,19.94],
  [-18,-7.44,1.72,19.91],[-15,-7.3,1.7,19.87]
]

// Monotone cubic sections keep bank tangents continuous without cutting
// corners at a narrow meander or inventing a hump on a shallow reach.
function spline(line){
  const tangent=line.map((b,i)=>{
    const a=line[i-1],c=line[i+1]
    return b.map((v,k)=>{
      const l=a&&(v-a[k])/(b[0]-a[0]),r=c&&(c[k]-v)/(c[0]-b[0])
      return !a?r:!c?l:l*r>0?2*l*r/(l+r):0
    })
  })
  return x=>{
    let i=0,end=line.length-1
    while(end>i+1){
      const j=(i+end)>>1
      if(line[j][0]<=x)i=j
      else end=j
    }
    const a=line[i],b=line[end],span=b[0]-a[0],u=clamp((x-a[0])/span,0,1)
    const l=u*(1-u)*(1-u)*span,r=u*u*(1-u)*span,w=u*u*(3-2*u)
    const at=k=>lerp(a[k],b[k],w)+l*tangent[i][k]-r*tangent[end][k]
    return [at(1),at(2),at(3)]
  }
}

const across=spline(head),elbow=spline(bend)
const turnLevel=(e,n,h)=>lerp(21.17-.017*(n+25),h,smooth(e,-53.25,-34))
// Upper bound of channelWaves away from the two lips. The first term
// bounds the small ripples, the others the moving crest and its splash.
// Store only the per-metre envelope so flight never samples an animation.
const crest=r=>.043+.372*r+.29*smooth(r,.09,.46)
const ceilings=Float32Array.from({length:832},(_,i)=>{
  const n=-856+i,steep=smooth(current(0,n)[2],.026,.24)
  return across(n)[2]+max(.4,.081+crest(.29+.82*steep))
})
export function headwaterFloor(e,n){
  if(n< -25){
    if(e> -50||n< -856)return 0
    const [center,width]=across(n)
    if(abs(e-center)>width+1.45)return 0
    const row=n+856,i=min(ceilings.length-2,Math.floor(row))
    return lerp(ceilings[i],ceilings[i+1],row-i)
  }
  if(e< -75||n>7)return 0
  const [low,high,h]=elbow(e)
  return n>=low-4.4&&n<=high+2.6?turnLevel(e,n,h)+.4:0
}

// From here to the bridge the section direction rotates by a quarter turn.
// Every lane of the last northbound row shares N=−25, level=21.17 with
// the first eastbound row. Carry the surface under both turf shoulders.
export function approach(e,t,n,z){
  const [low,high,h]=elbow(e)
  const a=e< -53.25?
    -25+(e+53.25+20.9*t)*lerp(1.025,18.7/20.9,smooth(e,-67,-53.25)):
    lerp(low-1.3-.47*smooth(e,-33,-27),high+1.8,t)
  const w=smooth(e,-25,-17)
  const y=lerp(a,n,w)
  return [y,lerp(turnLevel(e,y,h),z,w)]
}

// Cut the sagging shoulders of the coarse DEM into the bank. Keep a low
// apron on the inside of each turn, with a steeper face on the outside.
function grade(e,n,y,section){
  let d,z,side
  if(n<=-25){
    const [mid,width,h]=section
    d=abs(e-mid)-width
    side=Math.sign(e-mid)
    z=h
  }else{
    const [low,high,h]=elbow(e)
    d=max(low-n,n-high)
    side=n*2>low+high?-1:1
    z=turnLevel(e,n,h)
  }
  const elbowBank=smooth(n,-65,-36)*(1-smooth(e,-37,-24))
  const limit=4.2+3.9*elbowBank
  if(d>=limit)return y
  if(n> -25&&n< -19){
    const [mid,width,h]=section
    const w=1.-smooth(n,-25,-19)
    d=lerp(d,abs(e-mid)-width,w)
    z=lerp(z,h,w)
  }
  const drone=smooth(e,-63,-51)
  const bay=.5+.5*sin(.143*n+.093*e+side*1.9+.84*cos(.257*e))
  const gravel=sin(2.75*e-.57*n)*cos(3.03*n-.83*e)
  const ripple=.37*sin(.43*n+.7*e)+.28*cos(.78*n-.39*e)+.23*gravel+.15*sin(2.15*n+.62*e)
  // Weather erodes one side before the other. Keep the surveyed waterline
  // in the photographed bend. Farther up, leave a little more exposed silt.
  d+=lerp(.27+.52*bay+.62*ripple,.18*ripple,drone)
  const shoal=side>0?smooth(e,-36,-26):0
  const bank=lerp(.29+.33*(1-bay),.101,shoal)
  const bump=(.057*gravel+.044*sin(1.46*e+.72*n))*(1-.43*shoal)
  const deep=.72+.38*bay+.126*sin(.63*e+.51*n)
  const depth=min(deep,max(0,-d)*(.41+.16*bay))
  const rise=lerp(max(.138*d+.12,y-z+.07),(.128+.012*d)*d+.062,elbowBank*.927)
  const lip=min(bank*max(0,d),rise)
  const bed=z+lip-depth+bump
  const amount=(1-smooth(d,1.84+elbowBank*.43,limit))*(1-smooth(e,-20,-17))
  return lerp(y,bed,amount*smooth(n,-841,-811))
}

// A one-metre corridor fits the existing four-metre upland lattice. The
// exterior ring stays on the original coarse triangles. Stitch only the
// edges shared with the river strip, leaving the other three sides coarse.
export function headwaterBanks(parent,falls,lattice){
  // Scatter upstream and downstream used the same seeded sequence. Keep
  // the old acceptance test for its 35 m overlap, then seat each accepted
  // clast on the new bed. A changed waterline must not move a crest stone.
  const prior=new Float32Array(71*97)
  for(let i=0;i<97;i++){
    const k=(falls.n-10)*2*falls.nx+i*falls.nx+(-52-falls.e)*2
    prior.set(falls.heights.subarray(k,k+71),i*71)
  }
  const survey=lattice(-52,10,71,97,.5,prior)
  const scatterHeight=(x,z)=>survey.contains(x,z)?survey.sample(x,z):undefined
  const e=-404,n=falls.south,step=1,nx=333,ny=713
  const heights=new Float32Array(nx*ny)
  const tile=lattice(e,n,nx,ny,step,heights)
  const cols=(nx-1)/4,rows=(ny-1)/4
  const cuts=new Uint8Array(cols*rows)
  const inside=(i,j)=>i>=0&&i<cols&&j>=0&&j<rows&&cuts[i+j*cols]
  const cell=(x,z)=>inside(Math.floor((x-e)/4),Math.floor((n-z)/4))

  for(let j=0;j<rows-2;j++){
    const [mid,width]=across(n-4*j-2)
    for(let i=0;i<cols;i++){
      if(abs(e+i*4+2-mid)<width+7.7)cuts[i+j*cols]=1
    }
  }
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)if(!inside(i,j)){
    if(inside(i+1,j)===1||inside(i-1,j)===1||inside(i,j-1)===1||inside(i,j+1)===1)
      cuts[i+j*cols]=2
  }
  const interlock=(i,j)=>{
    const u=i>>2,v=j>>2
    if(inside(u,v)!==1)return false
    if(i%4===0&&inside(u-1,v)!==1)return false
    if(j&&j%4===0&&(inside(u,v-1)!==1||i%4===0&&inside(u-1,v-1)!==1))return false
    return true
  }
  for(let j=0;j<ny;j++){
    const z=n-j,section=across(z),center=Math.floor(section[0]-e)
    for(let i=max(0,center-28);i<=min(nx-1,center+28);i++){
      const x=e+i,y=parent.sample(x,z)
      heights[j*nx+i]=interlock(i,j)?grade(x,z,y,section):y
    }
  }
  // At N=−152 the existing half-metre grid meets the new strip. Use the
  // same positions at the common edge, including the intermediate samples.
  for(let j=0;j<falls.ny;j++){
    const north=falls.n-j*falls.step
    if(north>9)continue
    const section=across(north)
    for(let i=0;i<falls.nx;i++){
      const east=falls.e+i*falls.step,k=i+j*falls.nx
      if(east>=-17)break
      if(north> -25&&east< -86)continue
      if(north===n){
        if(cell(east,n)===1)falls.heights[k]=tile.sample(east,n)
      }else falls.heights[k]=grade(east,north,falls.heights[k],section)
    }
  }
  function build(mat){
    const positions=[],normals=[],faces=[]
    const ids=new Int32Array(heights.length)
    const value=(x,z)=>cell(x,z)===1?tile.sample(x,z):parent.sample(x,z)
    function vertex(i,j){
      const k=i+j*nx
      if(ids[k])return ids[k]-1
      const x=e+i,z=n-j,y=value(x,z)
      const top=j===0,fine=top||interlock(i,j)
      const d=top ? .5 : fine ? 1 : 4
      const sample=top?falls.sample:fine?value:parent.sample
      const a=sample(x+d,z)-sample(x-d,z),b=sample(x,z-d)-sample(x,z+d)
      const inv=1/Math.sqrt(a*a+b*b+4*d*d)
      normals.push(a*inv,2*d*inv,b*inv)
      positions.push(-x,y,z)
      if(Number.isInteger(k))ids[k]=positions.length/3
      return positions.length/3-1
    }
    for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
      const shape=inside(i,j)
      if(!shape)continue
      const u=i*4,v=j*4
      if(shape===1){
        for(let l=0;l<4;l++)for(let m=0;m<4;m++){
          const a=vertex(u+m,v+l),b=vertex(u+m,v+l+1)
          const c=vertex(u+m+1,v+l),d=vertex(u+m+1,v+l+1)
          if(v+l===0){
            const q=vertex(u+m+.5,0)
            faces.push(a,b,q,q,b,c)
          }else faces.push(a,b,c)
          faces.push(c,b,d)
        }
      }else{
        const center=vertex(u+2,v+2)
        function edge(x,z,a,b,near){
          const inc=z===0&&b===0 ? .5 : near===1 ? 1 : 4
          for(let t=0;t<4;t+=inc)faces.push(vertex(x+a*t,z+b*t),vertex(x+a*(t+inc),z+b*(t+inc)),center)
        }
        edge(u,v,0,1,inside(i-1,j))
        edge(u,v+4,1,0,inside(i,j+1))
        edge(u+4,v+4,0,-1,inside(i+1,j))
        edge(u+4,v,-1,0,inside(i,j-1))
      }
    }
    const geo=new T.BufferGeometry()
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3))
    geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3))
    geo.setIndex(faces)
    const mesh=new T.Mesh(geo,mat)
    mesh.name='教会山 · 上游谷地'
    return mesh
  }
  return {...tile,scatterHeight,contains:(x,z)=>z<=n&&x<tile.east&&!!cell(x,z),
    sample:(x,z)=>cell(x,z)===1?tile.sample(x,z):parent.sample(x,z),build}
}

// North to east. The direction and the level gradient are evaluated on a
// common baseline, so they vary continuously through the surveyed turns.
function current(e,n){
  if(n<=-25){
    const a=across(n-2),b=across(n+2)
    const x=b[0]-a[0],length=hypot(x,4)
    return [x/length,4/length,(a[2]-b[2])/length]
  }
  const a=elbow(e-2),b=elbow(e+2)
  const v=lerp(1.07,(b[0]+b[1]-a[0]-a[1])*.125,smooth(e,-58,-43))
  const length=hypot(1,v)
  return [1/length,v/length,.012+(a[2]-b[2])/(6*length)]
}

// Only this reach uses negative U.x for depth. The northbound river has
// no jet. Its normal attribute holds the angles to the two banks and the
// up-valley horizon, computed on the final terrain once, at scene setup.
export function shapeCurrent(geometry,ground){
  const {position:p,normal,flow,uv}=geometry.attributes
  for(let i=0;i<p.count;i++){
    const e=-p.getX(i),n=p.getZ(i),z=p.getY(i)
    if(e>=-17)continue
    const [x,y,slope]=current(e,n)
    const column=z-ground.elevation(e,n)
    const depth=max(0,column)
    const angle=(de,dn,m)=>max(0,(ground.elevation(e+de*m,n+dn*m)-z)/m)
    const bank=(a,b)=>max(angle(a,b,4),angle(a,b,10),angle(a,b,23))
    normal.setXYZ(i,bank(-y,x),max(angle(-x,-y,55),angle(-x,-y,170)),bank(y,-x))
    uv.setX(i,-depth)
    const steep=smooth(slope,.026,.24)
    const rib=.5+.21*sin(n*1.34-e*.31)+.17*cos(e*1.58+n*.28)+.12*sin(.63*n+e*.53)
    const ripple=.5+.5*sin(n*1.47+e*.81+2.6*sin(e*1.11-n*.33))
    const wake=smooth(depth,.03,.31)*(1.-smooth(depth,.22,.51))
    const riffle=(.12+.59*steep)*smooth(rib,.4,.87)+.17*wake*ripple+.23*steep
    // On the longer valley run, use the grade and the depth of the
    // channel to set the available energy. A periodic field baked into
    // these metre-spaced rows becomes a lattice of stationary white dots.
    // Carry the bridge approach unchanged through the shared section.
    const core=smooth(depth,.075,.79)
    const energy=.018+.59*steep*(.53+.47*core)+.13*wake
    const power=lerp(riffle,energy,smooth(-n,88,143))
    const speed=(.83+1.94*steep+.76*power)*(.46+.54*smooth(depth,.02,.65))
    const w=1-smooth(e,-23,-17)
    // Roll the occluded outermost edge under the terrain. Leave a margin
    // for the displaced crest, even over a low, scalloped shingle bank.
    const rim=smooth(abs(uv.getY(i)),.875,1)
    p.setY(i,z-rim*w*max(0,column+max(.29,.23+crest(power))))
    flow.setXYZ(i,lerp(flow.getX(i),x*speed,w),lerp(flow.getY(i),y*speed,w),lerp(flow.getZ(i),power,w))
  }
}

export function headwaterSurface(ribbon,ground,lanes){
  function trace(n,t){
    const [center,width,h]=across(n)
    const side=t*2-1
    return [center-side*(width+1.1),n,h,n,side,0,1,0]
  }
  const broad=ribbon(830,16,(s,t)=>trace(Math.round(lerp(-856,-26,s)),t))
  // Fan out over the last metre. Both sides now displace the very same
  // vertices, even at the wave crest. No independently bobbing T-junction.
  const join=ribbon(1,lanes,(s,t)=>{
    const u=(s||lanes%16===0)?t:Math.round(16*t)/16
    return trace(-26+s,u)
  })
  const faces=[]
  for(let i=0;i<16;i++){
    const a=2*Math.round(lanes*i/16),b=2*Math.round(lanes*(i+1)/16)
    faces.push(a,b,b+1)
    for(let j=a;j<b;j+=2)faces.push(a,j+3,j+1)
  }
  join.setIndex(faces)
  for(const strip of [broad,join])shapeCurrent(strip,ground)
  return [broad,join]
}

export const headwaterLight=`
vec3 valleyWater(vec3 flow,vec3 ray){
  vec2 q=vec2(-p.x,p.z);
  vec2 along=normalize(flow.xy+vec2(.0001));
  vec2 across=vec2(-along.y,along.x);
  float t=seconds;
  float depth=max(.0,-U.x);
  float footprint=max(length(dFdx(q)),length(dFdy(q)));
  // Dual phases suppress the reset of each moving parcel. Only the fine
  // ripple dissolves in the distance. The long swells keep disturbing the
  // horizon reflected across an oblique view of the entire valley.
  float rough=flow.z;
  vec2 phase=fract(vec2(.0,.5)+t*.59+.21*noise(q*.081));
  vec2 a=q-flow.xy*(phase.x-.5)/.59;
  vec2 b=q-flow.xy*(phase.y-.5)/.59+vec2(6.4,3.92);
  float weight=abs(phase.x*2.-1.);
  vec4 wave=mix(texture2D(waves,a*.141),texture2D(waves,b*.141),weight);
  vec4 small=mix(texture2D(waves,a*.539),texture2D(waves,b*.539),weight);
  vec4 broad=texture2D(waves,q*.017+vec2(-.012,-.019)*t);
  vec4 cap=texture2D(waves,q*vec2(.92,.64)-t*vec2(.12,.33),-.65);
  vec2 slope=(.315+.33*rough)*(wave.xy-.5)+(.42+.35*rough)*(small.xy-.5)+.33*(cap.xy-.5);
  slope+=.19*(broad.xy-.5)+across*.091*(broad.z-.5)+along*.131*(wave.a-.5);
  vec3 face=normalize(cross(dFdx(p),dFdy(p)));
  if(face.y<.0)face=-face;
  vec3 normal=normalize(vec3(slope.x,1.,-slope.y)+face*(.22+.43*rough));
  vec3 ref=reflect(ray,normal);
  vec2 view=vec2(-ref.x,ref.z);
  float toward=dot(view,across);
  float bank=max(.0,toward)*N.x+max(.0,-toward)*N.z;
  float horizon=bank+max(.0,-dot(view,along))*N.y;
  float opening=smoothstep(-.111,.197,ref.y-horizon-.047+.19*(broad.a-.5));
  float shade=clamp(1.-.67*(N.x+N.z),.29,1.);
  vec3 hill=surface(vec3(.107,.117,.081),vec3(0.,1.,0.),shade*.54);
  hill*=.71+.38*broad.b+.28*(wave.a-.5);
  vec3 sky=mix(hill,mist(ref)*(.335+.23*broad.z),opening);
  // The water reveals the same stone field through refraction on the low
  // bar and at the neck of a riffle. Deeper water absorbs the warm light.
  vec3 pass=refract(ray,normal,.75019);
  vec2 hit=q+vec2(-pass.x,pass.z)*depth/max(.53,-pass.y);
  vec4 grit=texture2D(cobbles,hit/7.2+.037*broad.ba);
  vec2 tangent=grit.rg*2.-1.;
  vec3 bed=vec3(tangent.x,sqrt(max(.02,1.-dot(tangent,tangent))),tangent.y);
  float sun=.46+.72*max(.0,dot(bed,sunDir));
  vec3 stones=mix(vec3(.75,.83,.84),vec3(1.17,.91,.69),grit.a)*grit.b*grit.b*sun;
  stones*=.39+1.5*texture2D(basalt,hit*.216+.02*broad.ba).rgb;
  vec3 body=mix(vec3(.023,.053,.051),stones,exp(-vec3(1.43,1.38,1.46)*depth)*.96);
  body*=.79+.33*broad.a+.33*(wave.b-.5);
  vec3 base=surface(body,normal,shade*.85);
  float f=.056+.72*pow(max(.0,1.-abs(dot(ray,normal))),4.3);
  vec3 color=mix(base,sky,f*(1.-.48*rough));
  color*=(.68+.32*shade)*(.63+.37*smoothstep(.005,.29,depth));
  color+=pow(max(.0,dot(ref,sunDir)),347.)*vec3(.61,.49,.37)*opening*(1.-lightMix.z);
  float wake=1.-smoothstep(.05,.48,depth);
  float foam=smoothstep(.49,.81,.49*wave.a+.28*small.b+.23*small.a+.42*rough);
  float crest=1.-smoothstep(.032,.14+.12*min(1.,footprint),abs(wave.b-.49+.21*(small.b-.5)));
  foam=rough*(.145+.62*foam+.38*crest)+wake*.055*foam;
  float lace=smoothstep(.62,.78,.47*cap.a+.33*small.b+.20*wave.a);
  foam+=lace*(.055+.18*wake+.27*rough);
  if(q.y< -88.){
    // U.y follows the channel through the switchbacks. Break up the
    // broad chutes on the bed scale, then let smaller eddies and bubbles
    // travel down them with the same two phases as the moving wave face.
    float lane=U.y*5.6;
    vec2 uv=vec2(lane,q.y);
    float bar=noise(vec2(.38,.19)*uv+.49*(broad.ba-.5));
    float toe=noise(vec2(.74,.42)*uv+vec2(.31,.47)*bar+.13*(wave.ba-.5));
    float pocket=smoothstep(.21,.81,.36*bar+.64*toe+.37*(wave.a-.5));
    vec2 shear=.13*wave.ba+.093*small.ab;
    vec2 parcel=vec2(lane+.38*(bar-.5),q.y);
    vec2 scale=vec2(.86,.34);
    vec2 offset=vec2(.0,flow.y/.59);
    // Offset the next parcel only when its blend weight is zero.
    vec2 cycle=floor(vec2(.0,.5)+t*.59+.21*noise(q*.081));
    vec2 shift=vec2(.417,.639);
    vec4 surge=mix(texture2D(waves,(parcel-offset*(phase.x-.5))*scale+shear+fract(cycle.x*shift)),
                   texture2D(waves,(parcel-offset*(phase.y-.5))*scale+shear+fract(cycle.y*shift+vec2(.38,.64))),weight);
    float churn=.42*surge.a+.28*wave.b+.21*small.a+.19*surge.b+.14*cap.a;
    float tongue=smoothstep(.53,.838,churn+.21*(pocket-.5));
    float fleck=smoothstep(.57,.89,.47*surge.b+.44*small.b+.26*cap.a);
    float splash=smoothstep(.59,.82,.33*cap.b+.51*surge.a+.32*wave.a+.12*small.a);
    float whiteRun=rough*(.046+.13*pocket+1.07*tongue+.25*fleck+.26*splash+.18*lace);
    whiteRun*=.64+.36*smoothstep(.04,.53,depth);
    whiteRun+=wake*(.121*fleck+.096*lace);
    foam=mix(foam,whiteRun,smoothstep(88.,143.,-q.y));
  }
  vec3 white=surface(vec3(.71,.78,.79),vec3(.0,1.,.0),shade*.84);
  color=mix(color,white*mix(.67,1.11,small.a),min(.96,foam));
  return color*shipShadow(p,craft,flying);
}`

// Low fans of broken basalt lie in the lee of each outside bend. Extend
// the bottom pentagon into the sampled bed, including on a sloping bank.
// Share the photographed gorge material but cull the two reaches separately.
export function riverStones(scene,material,ground){
  const rng=random(47618),xyz=[],weather=[],faces=[]
  function pebble(e,n,r,z){
    const y=ground.elevation(e,n)
    if(y-z>1.02||y+r*.73<z-.035)return
    const h=min(.51,(.34+.57*rng())*r),aspect=.48+.5*rng(),a=rng()*6.283
    const first=xyz.length/3,tone=.32+.59*rng(),green=.24+.39*rng()
    const lean=.27*(rng()-.5)
    for(let i=0;i<5;i++){
      const t=i*1.25664+.46*rng(),u=cos(t),v=sin(t)*aspect
      const size=r*(.81+.44*rng())
      const x=(u*cos(a)-v*sin(a))*size,w=(u*sin(a)+v*cos(a))*size
      const base=min(y-.44*h,ground.elevation(e-x,n+w)-.07)
      const top=y+h*(.42+.34*rng()+u*lean)
      const k=.51+.41*rng()
      xyz.push(-e+x,base,n+w,-e+x*k,top,n+w*k)
      weather.push(.61,tone,green,base-z,1.02,tone,green,top-z)
      const m=first+2*i,l=first+2*((i+1)%5)
      faces.push(m,m+1,l,l,m+1,l+1,first+10,l+1,m+1)
    }
    xyz.push(-e,y+h,n)
    weather.push(1.13,tone,green,y+h-z)
  }
  for(let j=0;j<351;j++){
    const near=j<143
    const n=near?lerp(-230,-25,rng()):lerp(-822,-230,rng())
    const [mid,width,z]=across(n),side=rng()>.5?1:-1
    const fan=sin(.232*n+.19*mid+side*1.41)+.61*cos(n*.125)
    const cliff=smooth(n,-570,-550)*(1-smooth(n,-452,-438))
    if(fan<-.51&&rng()>.39+.48*cliff)continue
    const e=mid+side*(width-1.1+1.85*rng())
    const radius=.18+(.58+.44*cliff)*rng()**1.53
    pebble(e,n,radius,z)
    const pieces=1.6+3*rng()
    for(let k=0;k<pieces;k++){
      const x=e+radius*(rng()-.5)*3.1,b=n+radius*(rng()-.5)*5.2
      pebble(x,b,radius*(.12+.48*rng()),across(b)[2])
    }
  }
  // Remnants of the outer bank between the last hillside clasts and
  // the boulders on the photographed neck of the pool.
  for(let j=0;j<27;j++){
    const a=lerp(-69,-48,rng())
    const [low,high,h]=elbow(a)
    const edge=rng()<.72?high:low
    for(let k=0;k<6;k++){
      const e=a+1.9*(rng()-.5),n=edge+2.4*(rng()-.43)
      if(n> -25)pebble(e,n,.075+.39*rng()**1.74,turnLevel(a,n,h))
    }
  }
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('weather',new T.Float32BufferAttribute(weather,4))
  g.setIndex(faces)
  g.computeVertexNormals()
  const stones=new T.Mesh(g,material)
  stones.name='上游 · 涉水砾石'
  scene.add(stones)
  gravel(scene,material.uniforms,ground)
}

// A thin, discontinuous gravel wash on the low banks. Use the existing
// bed spacing and diagonal. The edge returns into the bed, including the
// last row before the change of resolution at N=-152.
function gravel(scene,uniforms,ground){
  const xyz=[],faces=[],values=[]
  function point(x,n,h,lift,above){
    xyz.push(-x,h+lift,n)
    values.push(above,lift)
    return values.length/2-1
  }
  function apron(start,end,step){
    let prev=new Map()
    for(let n=start;n>=end;n-=step){
      const curr=new Map(),[mid,width,level]=across(n)
      const lo=n> -25?-81:Math.floor(mid-width-6)
      const hi=n> -25?-25:Math.ceil(mid+width+6)
      for(let x=lo;x<=hi;x+=step){
        let d=abs(x-mid)-width,z=level
        if(n> -25){
          const [a,b,h]=elbow(x)
          d=max(a-n,n-b);z=turnLevel(x,n,h)
        }
        if(abs(d)>4.62)continue
        const h=ground.elevation(x,n),above=h-z
        const cover=.59+.31*sin(.42*x+.19*n)+.29*cos(.39*n-.21*x)+.17*sin(n*2.91-x)
        const growth=smooth(above,-.35,-.05)*(1-smooth(above,.023,.45))
        const lip=(1-smooth(abs(d),.64,1.79))*smooth(-x,30,44)
        const patch=cover*growth*lip*smooth(min(start-n,n-end),0,2)
        const lift=min(.072,.154*patch-.061)
        const k=point(x,n,h,lift,above)
        curr.set(x,k)
        const a=prev.get(x-step),b=curr.get(x-step),c=prev.get(x)
        if(a===undefined||b===undefined||c===undefined)continue
        const up=i=>values[i*2+1]>0
        if(up(a)||up(b)||up(c))faces.push(a,b,c)
        if(up(c)||up(b)||up(k))faces.push(c,b,k)
      }
      prev=curr
    }
  }
  apron(7,-152,.5)
  apron(-152,-344,1)
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  g.setAttribute('uv',new T.Float32BufferAttribute(values,2))
  g.setIndex(faces)
  g.computeVertexNormals()
  const mat=new T.ShaderMaterial({
    uniforms,transparent:true,depthWrite:false,
    vertexShader:`
      varying vec3 p,N;
      varying vec2 bar;
      void main(){
        p=position;N=normal;bar=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
    fragmentShader:shared+`
      varying vec2 bar;
      uniform sampler2D basalt,cobbles;
      uniform vec3 craft;
      uniform float flying;
      void main(){
        vec3 ray=p-cameraPosition;
        float d=length(ray);ray/=d;
        vec2 q=vec2(-p.x,p.z);
        vec3 sand=texture2D(basalt,q*.43).rgb;
        vec4 grain=texture2D(cobbles,q*.281+.012*sand.gb).rgba;
        vec3 n=normalize(N+vec3(grain.r-.5,.0,grain.g-.5)*.83);
        float wet=1.-smoothstep(.013,.24,bar.x+.13*(grain.b-.39));
        vec3 tint=mix(vec3(.371,.361,.343),vec3(.465,.423,.337),grain.a);
        vec3 chips=tint*(.19+.95*sand+1.29*grain.b);
        float damp=smoothstep(-.04,.28,bar.x+.18*(grain.b-.36));
        chips=mix(chips,vec3(.337,.348,.18)*(.52+1.72*sand.g),damp*.55);
        vec3 col=surface(pow(chips,vec3(2.17)),n,.79)*(.95-.44*wet);
        col+=mist(reflect(ray,n))*wet*.024;
        col*=shipShadow(p,craft,flying);
        float edge=smoothstep(.001,.029,bar.y);
        float cover=.82+.57*(grain.b-.32)+.61*(sand.r-.29);
        gl_FragColor=vec4(air(col,ray,d),edge*clamp(cover,.2,.98));
        #include <colorspace_fragment>
      }`
  })
  const mesh=new T.Mesh(g,mat)
  mesh.name='上游 · 砂砾浅滩'
  scene.add(mesh)
}
