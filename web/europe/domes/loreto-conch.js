// Santa Maria di Loreto, rear of the main chapel. Local X points to the
// altar. The two camera stations and measured profiles are documented in
// loreto_conch.py. Photo coordinates here refer to the existing atlas crops.
import { PI, tex, frame } from './stonework.js'
import { pair, lintel } from './sanctuary.js'
import { relief } from './carved-relief.js'

const ash=0x84766a, edge=0xbfae94
export const springCourse=5.101, crown=7.664, shoulder=2.856, throat=2.479
export const returnAt=1.959
const rearCourse=5.337
const vault=tex('altarVaultL',0xeff1fb,null,1.437)
const trim=tex('altarL',0xfff9f0,null,1.175)
const pier=0x847566
const surface=(b,material,points,light=1)=>b.surface(points.map(q=>q[0]),material,points.map(q=>q[1]),light)

// The first and last radii of the decorated barrel were read from both
// stations. Intermediate ridges follow the visible beading on the 882 x
// 496 detail. Columns: depth from mouth, radius, crown height, spring
// height, plate radius, top row, spring row. The inner fan is separate.
const courses=[
  [0,throat,crown,springCourse,340,78,401],
  [.045,2.456,7.619,5.105,336,83,402],
  [.082,2.447,7.613,5.111,332,89,402],
  [.122,2.461,7.628,5.118,328,94,404],
  [.159,2.425,7.584,5.123,324,98,404],
  [.347,2.385,7.559,5.139,315,106,408],
  [.633,2.335,7.514,5.169,302,122,412],
  [.908,2.279,7.482,5.2,289,138,418],
  [1.191,2.221,7.438,5.233,277,154,425],
  [1.514,2.166,7.394,5.268,263,175,434],
  [1.786,2.101,7.332,5.294,252,189,439],
  [1.829,2.078,7.29,5.298,247,195,440],
  [1.889,2.063,7.277,5.304,244,201,440],
  [1.955,2.058,7.277,5.31,242,206,442],
  [2.05,2.036,7.249,5.318,235,216,445],
  [2.131,2.002,7.212,5.326,229,222,446],
  [2.189,1.976,7.175,5.33,224,229,448],
  [2.285,returnAt,7.187,rearCourse,219,235,448]
]

function barrelPoint(cut,j,i){
  const [d,r,h,y,q,v,p]=courses[j]
  const a=i*PI/64,c=Math.cos(a),s=Math.sin(a)
  return [[cut+d,y+(h-y)*s,r*c],[(450+q*c)/882,1-(p+(v-p)*s)/496]]
}

// Radius of the shell, additional depth, radius on the photograph, bead.
const fan=[
  [1,0,1,0],[.937,.087,.925,0],[.831,.223,.81,0],
  [.733,.357,.709,0],[.705,.431,.681,.017],[.677,.466,.652,0],
  [.628,.534,.604,0],[.594,.558,.564,.023],[.52,.617,.492,0],
  [.389,.741,.372,0],[.265,.812,.253,0]
]

function fanPoint(cut,k,i,side=1){
  const [t,offset,q,lift]=fan[k]
  const a=i*PI/64,c=Math.cos(a),s=Math.sin(a)
  const fold=k>=7?(i%2?0:.021):0
  const p=[cut+courses.at(-1)[0]+offset+fold,rearCourse+t*1.85*s+lift*s,t*returnAt*c]
  const dx=219*q*c
  // Keep the fluted band continuous round the cross using the immediately
  // adjoining sector. The blocked central part receives plain shadow.
  const row=448-213*q*s
  // Split UVs (but not the surface) on the axis. Both vertices of a
  // sector must stay to the same side of the photographed cross.
  const u=side*Math.max(Math.abs(dx),Math.min(37,(row-261)*.52))
  return [p,[(450+u)/882,1-Math.min(row,357+.373*Math.abs(u))/496]]
}

export function rearVault(b,cut,back){
  for(let i=0;i<64;i++){
    for(let j=1;j<courses.length;j++){
      const p=(n,m)=>barrelPoint(cut,n,m)
      surface(b,vault,[p(j-1,i),p(j-1,i+1),p(j,i+1),p(j,i)],j===2||j===12?.623:1)
    }
    for(let k=1;k<=10;k++){
      const p=(n,m)=>fanPoint(cut,n,m,i<32?1:-1)
      surface(b,vault,[p(k-1,i),p(k-1,i+1),p(k,i+1),p(k,i)],k===5?.571:1)
    }
    const a=fanPoint(cut,10,i)[0],q=fanPoint(cut,10,i+1)[0]
    b.surface([a,q,[back-.033,rearCourse,0]],0x2e2523)
  }
  for(const s of pair){
    // Horizontal ledges connect each springing line to the recessed side.
    const edge=(x,y)=>[x,y,s*(shoulder+(x-cut)*(returnAt-shoulder)/(back-cut))]
    for(let j=1;j<courses.length;j++){
      const a=barrelPoint(cut,j-1,s>0?0:64)[0],q=barrelPoint(cut,j,s>0?0:64)[0]
      b.surface([a,q,edge(q[0],q[1]),edge(a[0],a[1])],0x6e5844)
    }
    const last=[back,rearCourse,0]
    for(let j=1;j<=10;j++){
      const a=fanPoint(cut,j-1,s>0?0:64)[0],q=fanPoint(cut,j,s>0?0:64)[0]
      b.surface([a,q,edge(q[0],q[1]),edge(a[0],a[1])],0x594737)
    }
    const p=fanPoint(cut,10,s>0?0:64)[0]
    b.surface([p,last,edge(back,rearCourse),edge(p[0],rearCourse)],0x564335)
  }
}

function figure(b,s,y){
  if(s<0){
    // The silhouette from Quirico's exhibition view is unobstructed. The
    // marble itself is 2.30 m tall. Depth and the hidden back are inferred.
    relief(b,tex('susannaL',0xf3f4ff),[500,578],[
      [19,241,255],[23,232,268],[32,222,276],[42,218,280],[56,217,279],
      [65,221,276],[74,226,269],[80,230,264],[88,224,259],[93,222,261],
      [99,216,278],[105,204,293],[118,187,301],[128,180,305],
      [146,171,306],[169,164,309],[183,158,311],[198,148,309],[220,136,288],
      [244,129,289],[277,123,289],[306,120,287],[336,122,284],[349,125,285],
      [367,127,284],[380,139,284],
      [386,150,285],[403,150,286],[416,150,293],[431,151,294],[444,155,295],
      [454,158,296],[469,165,297],[482,167,299],[510,166,299],[521,166,315],
      [531,165,322],[540,160,329],[546,159,332],
      [551,147,333],[566,147,333],[572,147,330]
    ],[.096,y+.005,0],[228,572],2.30/554,.244,0x8b8075,.716,.37)
  }else{
    // fc03 is oblique and partially occluded. Retain this as a recessed
    // photographic panel, without inventing a reverse view of Domitilla.
    const photo=tex('domitillaL',0xffedef,null,.778)
    const point=(i,high)=>{
      const a=i*PI/16,w=Math.cos(a),t=Math.sin(a)
      const row=high?79-29*t:250
      return [[.084,y+.009+(250-row)*.0116,w*.426],[(58+w*37)/109,1-row/325]]
    }
    for(let i=0;i<16;i++){
      surface(b,photo,[point(i,0),point(i+1,0),point(i+1,1),point(i,1)])
    }
  }
}

function curvedNiche(b,s){
  const z=.537,d=.421,level=2.163,spring=4.273,rise=.525
  const point=(u,t)=>[d*Math.sin(u)*Math.cos(t),spring+rise*Math.sin(t),z*Math.cos(u)*Math.cos(t)]
  const ashlar=0x3c3633
  for(let j=0;j<20;j++){
    const a=j*PI/20,h=(j+1)*PI/20
    const left=point(a,0),right=point(h,0)
    b.surface([[left[0],level,left[2]],[right[0],level,right[2]],right,left],ashlar)
    // Ten meridians per quadrant match the twenty voussoirs on the
    // wall face. Fewer leave thin slots visible from the opposite aisle.
    for(let k=0;k<10;k++){
      const p=k*PI/20,q=(k+1)*PI/20
      const face=[point(a,p),point(h,p),point(h,q)]
      if(k<9)face.push(point(a,q))
      b.surface(face,ashlar,null,.88-k*.047)
    }
    const f=u=>[0,spring+rise*Math.sin(u),z*Math.cos(u)]
    b.surface([f(a),f(h),[0,5.35,z*Math.cos(h)],[0,5.35,z*Math.cos(a)]],pier)
  }
  b.wall(0,1.608,0,2*z,level-1.608,pier)
  b.ring(0,spring,0,z+.061,rise+.065,.066,.052,edge,20,0,PI)
  b.ring(-.038,spring,0,z+.069,rise+.072,.017,.027,ash,20,0,PI)
  for(const t of pair){
    b.box(-.022,(level+spring)/2,t*(z+.03),.064,spring-level,.065,edge)
    b.box(-.048,spring,t*(z+.028),.093,.065,.126,ash)
  }
  b.box(.064,level-.073,0,.724,.151,1.252,ash)
  b.box(.05,level-.021,0,.756,.047,1.294,edge)
  b.box(-.061,level-.226,0,.245,.158,.858,0x86715f)
  figure(b,s,level)
}

// A clean section between the right altar column and candlestick, in
// the same bay. Mirror at its edges to retain the grain's aspect ratio
// without projecting a lamp, candle or the outer joint on the side wall.
function revetment(b,z,width){
  const stone=tex('altarL',0xfff7f3,null,.831)
  const n=Math.max(1,Math.round(width/.285))
  const at=(i,j)=>[[-.016,1.774+2.991*j/2,z+width*(i/n-.5)],
    [(438+(i%2)*33)/528,1-(233+(j%2)*172)/647]]
  for(let i=0;i<n;i++)for(let j=0;j<2;j++){
    surface(b,stone,[at(i,j),at(i+1,j),at(i+1,j+1),at(i,j+1)])
  }
}

export function conchWall(b,s,cut,back){
  const a=Math.atan2(back-cut,shoulder-returnAt)
  const span=Math.hypot(back-cut,shoulder-returnAt)
  b.frame((back+cut)/2,s*(shoulder+returnAt)*.5,s*a,()=>{
    const center=s*.475
    b.wall(0,0,0,span+.04,1.655,0x897561)
    b.box(-.041,.917,0,.103,1.344,span,0x987056)
    b.box(-.048,1.608,0,.133,.112,span,edge)
    for(const sign of pair){
      const start=center+sign*.537,end=sign*(span/2+.02)
      b.wall(0,1.609,(start+end)/2,Math.abs(end-start),3.745,pier)
      const width=Math.abs(end-start)-.161
      frame(b,-.009,1.712,(start+end)/2,width,3.105,.047,.039,0x9b8977)
      revetment(b,(start+end)/2,width-.096)
    }
    b.frame(0,center,0,()=>curvedNiche(b,s))
    // The coping sits above the full arch. It formerly cut through the
    // statue and continued across the decorated face of the semidome.
    lintel(b,-.014,4.876,0,span,.221,.184,0x746251,0x8b7966)
    lintel(b,-.012,5.195,0,span,.156,.109,0x7b6858,0x5d5045)
  })
  // The narrow back panels are visible between the reredos and the
  // splayed returns. Only intact marble is projected within the frames.
  const z=s*1.75
  b.frame(back-.035,0,0,()=>{
    frame(b,-.003,1.712,z,.396,3.105,.039,.035,ash)
    revetment(b,z,.323)
    lintel(b,-.014,4.876,z,.442,.221,.184,0x746251,0x8b7966)
    lintel(b,-.012,5.195,z,.442,.156,.109,0x7b6858,0x5d5045)
  })
}

// The smooth Siena shafts have no fluting. Keep the photographed
// Corinthian capitals on separate courses above the polished stone.
export function sienaColumn(b,axis,h,s){
  const x=axis-.148,z=s*1.141,centre=s<0?128:401
  // Only rows 243–308 show the full shaft without a foreground
  // candle. Keep both dark flanks at the original radius.
  const shaft=tex('altarL',0xfff8f2,([,y,u])=>{
    const t=(h(334)-y)/(h(334)-h(473))
    return [(centre+(u-z)*103)/528,1-(243+65*Math.abs((3*t+1)%2-1))/647]
  })
  const cap=tex('altarL',0xfffaf4,([,y,u])=>[
    (centre+(u-z)*114)/528,1-(200+(h(314)-y)*123)/647
  ])
  b.lathe(x,z,[
    [h(483),.19],[h(480),.19],[h(478),.162],[h(476),.172],
    [h(474),.15],[h(473),.147],[h(334+278/3),.147,shaft],
    [h(334+139/3),.141,shaft],[h(334),.132,shaft],
    [h(333),.151,cap],[h(332),.151,cap],[h(331),.139,cap],
    [h(322),.165,cap],[h(319),.184,cap],[h(316),.193,cap],[h(314),.193,cap]
  ],0x9d784f,20)
}

export function pediment(b,axis,h){
  const datum=h(282),pitch=(h(244)-datum)/1.526
  const uv=(z,y)=>[(265+z*118)/528,1-(130-(y-datum)*118)/647]
  // Project the moulded marble only onto its own courses, so it is
  // seen exactly once whatever the viewing height.
  for(const s of pair){
    const row=(d,o)=>{
      const point=(z,y)=>[[axis-d,y,z],uv(z,y)]
      return [point(0,h(244)-o),point(s*(1.526-o/pitch),datum)]
    }
    let prev
    for(const [d,o]of [[.009,.004],[.247,.004],[.257,.033],[.201,.061],[.191,.079],
      [.216,.102],[.193,.123],[.165,.149],[.166,.211],[.079,.223]]){
      const next=row(d,o)
      if(prev)surface(b,trim,[prev[0],prev[1],next[1],next[0]])
      prev=next
    }
    surface(b,trim,[prev[0],prev[1],[[axis-.079,datum,0],uv(0,datum)]])
  }
  const marble=tex('altarL',0xfff9f4,([,y,z])=>uv(z,y))
  for(const [v,w,d,lo]of [[281,3.057,.279,285],[285,2.963,.244,290],[290,2.867,.178,298],
    [298,2.84,.141,306],[306,2.86,.183,310],[310,2.88,.264,314]]){
    b.box(axis-d/2,(h(v)+h(lo))/2,0,d,h(v)-h(lo),w,marble)
  }
  // Traced finial and cross from the centre of altarVaultL.
  relief(b,tex('altarVaultL',0xfff4dc),[882,496],[
    [301,447,454],[307,447,454],[310,436,465],[317,436,465],[318,447,454],
    [333,447,454],[339,442,458],[344,435,465],[355,431,470],[365,418,483]
  ],[axis-.108,h(244)-.006,0],[450,365],.00863,.049,0x635041,1.48,.55)
}
