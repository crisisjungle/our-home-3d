// Sections compiled by scripts/europe/domes/navona_roofs.py. Only the
// measured OSM envelopes are extruded. Roof-cladding directions are in
// the local coordinate system of Sant'Agnese, before any visual LOD.
import { PI, tex, cream, ash } from './stonework.js'
import { block, run } from './urban.js'
import { covers } from './rome-roofs.js'
import survey from './navona-roofs.json'

const warmStone=0xc9b9a5,brick=0xbc9278,iron=0x453c32
const terrace=[0xc49f84,0xd2c9b8,0x928e87]
// Eitch is lit by the evening sun. Recover broad diffuse illuminance on
// the two samples before applying local, direction-dependent lighting.
const cladding=[
  ['agneseTile',13,11,0xfff9f1,3.066],
  ['agneseTile',13,11,0xfffefc,3.917],
  ['navCoppi',5,6,0xfffcf5,2.641],
  ['navCoppi',5,6,0xfff6ee,3.254]
]

function slope(b,points,kind,dx,dz,far){
  const slope=Math.hypot(dx,dz)
  if(!slope){
    b.surface(points,terrace[kind-4]??warmStone)
    return
  }
  const [map,cols,rows,color,gain]=cladding[kind]
  const ux=dx/slope,uz=dz/slope,depth=Math.hypot(1,slope)/(rows*.352)
  const tile=tex(map,color,([x,,z])=>[(uz*x-ux*z)/(cols*.35),(ux*x+uz*z)*depth],gain)
  b.surface(points,tile)
  // The long front runs are visible from balconies and the belfries.
  // Smaller triangles at interior courts keep just the measured texture.
  if(!far&&points.length>3&&points.some(([x])=>x>-70&&x<14)){
    b.close(()=>covers(b,points,tile,cols),2)
  }
}

function joint(b,a,c,crest){
  const dx=c[0]-a[0],dz=c[2]-a[2],n=Math.hypot(dx,dz)
  if(n<.123)return
  if(!crest){
    b.beam(a,c,.157,0x8b8078,.08)
    return
  }
  const tile=tex('navCoppi',0xfff6ec,null,3.177)
  let prev
  for(let j=0;j<=4;j++){
    const h=.019+.103*Math.sin(j*PI/4),w=.121*Math.cos(j*PI/4)
    const [p,q]=[a,c].map(([x,y,z])=>[x+w*dz/n,y+h,z-w*dx/n])
    const u=.418+w*.568,v=n/2.112
    if(prev)b.surface([prev.p,prev.q,q,p],tile,[[prev.u,0],[prev.u,v],[u,v],[u,0]])
    prev={p,q,u}
  }
}

// Fold the actual strip of canvas out of the photographic elevation. The
// same strip must not remain visible as a second awning behind the first.
function awnings(b,map,x,y,centre,w,h,spans,far){
  const z=u=>centre+(u-.5)*w
  const m=tex(map,0xffffff,([,v,p])=>[.5+(p-centre)/w,(v-y)/h],1.095)
  const panel=(l,r,base,height)=>{
    if(r>l)b.wall(x,base,z((l+r)/2),w*(r-l),height,m)
  }
  let last=0
  if(!far)for(const [l,r,lo,hi,throwOut,strip]of spans){
    const bottom=y+lo*h,top=y+hi*h,front=x-throwOut
    panel(last,l,y,h)
    panel(l,r,y,lo*h)
    panel(l,r,top,(1-hi)*h)
    b.wall(x+.006,bottom,z((l+r)/2),(r-l)*w,top-bottom,iron)
    b.surface([[front,bottom,z(l)],[front,bottom,z(r)],[x,top,z(r)],[x,top,z(l)]],
      strip?tex(strip):m,null,1.088)
    if(strip)b.wall(front-.006,bottom-.107,z((l+r)/2),w*(r-l),.112,tex(strip))
    last=r
  }
  panel(last,1,y,h)
}

const partyRings=Object.keys(survey).map(key=>[key,block('agnese',key).outer])
function inside(x,z,ring){
  let odd=false
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){
    const [u,v]=ring[i],[r,t]=ring[j]
    if((v>z)!==(t>z)&&x<u+(r-u)*(z-v)/(t-v))odd=!odd
  }
  return odd
}

export function navonaBlock(key){
  const data=survey[key],site=block('agnese',key)
  if(!data)return site
  const {v,base,wells,faces,walls,edges}=data
  site.holes.push(...wells)
  // A high party wall may be visible above the next, lower, roof. The
  // street windows used to project through the flashing onto that wall.
  site.shared=([x,z],[u,t])=>{
    const k=.284/Math.hypot(u-x,t-z),a=(x+u)/2-k*(t-z),c=(z+t)/2+k*(u-x)
    return partyRings.some(([id,ring])=>id!==String(key)&&inside(a,c,ring))
  }
  site.roof={base,emit(b,far,m){
    for(const [kind,dx,dz,...indices]of faces)slope(b,indices.map(i=>v[i]),kind,dx,dz,far)
    for(const ids of walls)b.surface(ids.map(i=>v[i]),m,null,.877)
    if(!far)for(const [a,c,crest]of edges)joint(b,v[a],v[c],crest)
    if(key===1710629)serviceCourt(b,far)
  }}
  return site
}

// navP_155. The three green and cream canopies are on the recessed
// upper storey, not green bands painted onto the main street facade.
export function terrace93(b,w,far){
  const foot=18.757,lintel=20.796,centre=.059
  b.box(3.681,19.786,centre,3.71,2.094,w-.101,0xa88975)
  awnings(b,'nav93Attic',1.792,foot,centre,w-.141,2.048,[
    [0,.107,.223,.455,1.335,'nav93Stripe'],
    [.616,.688,.009,.998,1.833,'nav93Trellis'],
    [.735,.942,.247,.498,1.335,'nav93Stripe']
  ],far)
  b.box(3.604,20.938,centre,4.308,.193,w+.22,0x7d7061)
  b.box(1.035,18.763,0,2.634,.155,w+.119,cream)
  if(far){
    b.wall(-.11,foot,0,w,1.64,tex('nav93Roof'))
    return
  }
  for(const z of [-.49,.104,.181,.478])b.beam([1.672,lintel,z*w],[.088,18.894,z*w],.041,iron)
  for(const y of [18.921,19.83])b.box(-.108,y,0,.069,.072,w,iron)
  b.close(()=>{
    run(w,Math.ceil(w/.192),z=>b.box(-.113,19.359,z,.032,.926,.031,iron))
    for(const [u,span]of [[.14,.051],[.339,.066],[.472,.034],[.682,.055],[.817,.079]]){
      const z=(u-.5)*w
      b.box(.281,19.092,z,.424,.395,w*span,brick)
      b.wall(.039,19.237,z,w*span,.619,tex('nav93Roof',0xffffff,([,y,q])=>
        [u+(q-z)/w,.127+.447*(y-19.237)/.619]))
    }
    // Three flues visible against the sky on this facade.
    for(const u of [.316,.366,.436]){
      const z=(u-.5)*w
      b.box(3.228,21.274,z,.425,.534,.48,brick)
      b.box(3.228,21.572,z,.51,.098,.56,cream)
    }
  },2)
}

// Upper level behind the two shop fronts, identified separately in
// navP_152 and navP_151. The eaves are set back by different amounts.
export function attic75(b,w,far){
  const span=w*.619,z=w*.103
  awnings(b,'nav75Attic',5.228,16.891,z,span,2.193,[
    [.214,.396,.285,.567,1.031],
    [.553,.846,.274,.591,1.124]
  ],far)
  b.box(5.331,19.111,z,.626,.15,span+.191,iron)
  for(const y of [17.141,17.827])b.box(.172,y,0,.067,.073,w,iron)
  if(far)return
  b.close(()=>{
    run(w,Math.round(w/.333),p=>b.box(.169,17.457,p,.043,.723,.041,iron))
    for(const u of [-.328,.037,.463]){
      const p=z+span*u
      b.box(6.231,19.461,p,.31,.481,.239,brick)
      b.box(6.231,19.742,p,.44,.112,.411,cream)
    }
  },2)
}

export function attic71(b,w,far){
  const span=10.383,mid=w/2-span/2-.34
  b.wall(4.179,16.855,mid,span,2.274,tex('nav71Attic'),1.069)
  b.box(4.124,19.149,mid,.443,.087,span+.092,ash)
  for(const c of [-.34,.257]){
    const z=mid+c*span
    b.box(4.198,18.337,z,.414,2.144,.334,0xcbac91)
    b.box(4.202,19.477,z,.458,.118,.511,ash)
  }
  if(far)return
  for(const z of [mid-1.736,mid+2.733]){
    b.box(1.933,17.243,z,.47,.734,.512,0xb19e86)
    b.wall(1.683,16.934,z,.501,.646,tex('nav71Flue'))
  }
  for(const z of [-w*.396,-w*.221]){
    b.box(4.428,17.793,z,.368,1.797,.413,0xcaaa95)
    b.box(4.433,18.752,z,.427,.114,.486,ash)
  }
}

export function pamWings(b,core,side,far){
  for(const sign of [-1,1]){
    const z=(core+side)/2*sign
    b.box(.198,27.167,z,.41,.352,side,warmStone)
    b.box(6.188,27.328,z,.261,.524,side,warmStone)
    b.wall(.424,26.838,z,side,.465,tex('pamTurret',0xffffff,([,y,p])=>
      [.5-(p-z)/side,.36+(y-26.838)*.517]),.931)
    if(far)continue
    b.close(()=>{
      // Rectangular divisions of the two pale gallery roofs.
      run(side-.741,9,p=>b.box(6.159,27.222,p+z,5.373,.119,.095,0xc6bbaa))
      for(const x of [3.591,8.697])b.box(x,27.248,z,.105,.133,side-.448,0xcac1b2)
    })
  }
}

function serviceCourt(b,far){
  // The three paired light frames on the rectangular roof above the school
  // court are present in the same order in both aerial references.
  const x=-78.523
  for(const z of [109.03,112.222,115.445]){
    b.box(x,21.185,z,4.53,1.288,2.554,0xc4c4bc)
    b.box(x,21.827,z,4.66,.098,2.639,0x918f8b)
    if(far)continue
    for(const a of [-1,1]){
      b.cylinder(x+a*1.07,z,21.852,21.941,.871,0x565552,12)
      b.cylinder(x+a*1.07,z,21.94,21.987,.221,0x85847d,10)
    }
    run(3.71,13,p=>b.box(x+p,21.994,z,.033,.024,1.724,0xada499))
  }
}

// BnF btv1b55000613q, section at the right of Robert de Cotte's plan.
// Pixels in the 500 × 745 copy. The springing is normalised to the local
// terrace. Only the shell and rim are supported by the cut and the two
// aerial views, so there is no invented lantern or ornament above them.
export function lorenesiDome(b,far){
  const x=16.453,z=120.319
  const k=Math.hypot(8.06,.42)/224.6
  const curve=[[405.2,314],[405.2,307],[404.4,297],[402.2,286],[398.4,275],
    [393.4,265],[386.5,255.5],[378.1,246.4],[369.5,239.5],[358.2,232.8],
    [350.1,229.6],[349.7,216.6],[339.1,224.9],[339.1,229.7]]
  b.lathe(x,z,curve.map(([u,v])=>[9.229+(309-v)*k,(u-320.7)*k]),0xc2bcb1,far?16:36)
  b.cylinder(x,z,12.082,12.091,.653,0x8a8579,far?16:34)
  b.box(26.421,12.623,120.552,.078,.791,4.286,0xb38162)
  b.box(26.442,13.016,120.55,.244,.097,4.378,0x704f3e)
}

export function braschiLights(b,far){
  // Rectangular cap and a smaller circular centre above the stair side.
  b.cylinder(17.84,-130.42,33.286,33.572,1.194,0xcdbeae,far?12:24)
  b.cylinder(17.84,-130.42,33.54,33.656,.843,0x766f66,far?12:24)
  if(far)return
  // Paired dark marks either side of the ridge above the Navona range.
  for(const x of [-16.831,-6.483,3.727,13.186]){
    const front=-114.74-(25.83+x)*.94/67.94
    for(const d of [2.58,6.729]){
      const h=32.063+1.349*Math.min(d,9.04-d)/4.52
      b.box(x,h+.191,front-d,.776,.718,.641,0xbb9a7a)
      b.box(x,h+.574,front-d,.872,.142,.715,0x8b7562)
      b.box(x,h+.651,front-d,.521,.03,.316,0x4d4542)
    }
  }
}
