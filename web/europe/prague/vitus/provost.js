// Staré proboštství, municipal building 71271. City coordinates in metres.
// A–B faces the entrance courtyard. C–D looks across the archaeological
// enclosure towards the cathedral. Keep the shared survey index intact.
import * as T from 'three'
import {frame,masonry,mix} from './mesh.js'
import {wenceslas,buttress} from './provost_corner.js'
import {eastElevation} from './provost_east.js'
import {westAndSouth} from './provost_facade.js'

const id='71271'
const A=[-833.85,-444.75],B=[-824.40,-422.25],C=[-804.55,-430.85],D=[-813.50,-447.20]
const west=frame(A,B),south=frame(B,C),east=frame(C,D)
const facades=[west,south,east]

function local(f,x,z) {
  const u=x-f.a[0],v=z-f.a[1]
  return [f.dx*u+f.dz*v,f.dx*v-f.dz*u]
}

// Envelope from vitus_provost_match.py. The measured surface is smooth,
// so the number of risers comes from the oblique doorway photograph.
const stair={u:11.8559,setback:3.3697,r:6.8315,run:.2865,n:12,y:72.748,rise:.1234}
export function vitusStep(x,z) {
  if(x< -841||x> -826||z< -442||z> -423)return null
  const [u,d]=local(west,x,z)
  if(d<.147)return null
  const q=stair.r-Math.hypot(u-stair.u,d+stair.setback)
  if(q<0)return null
  return stair.y+Math.min(stair.n,1+Math.floor(q/stair.run))*stair.rise
}

export function provostBarrier(x,z) {
  if(x< -836||x> -802||z< -448||z> -420)return false
  for(const f of facades){
    const [u,d]=local(f,x,z)
    if(f===south&&u>f.w-1.59&&u<f.w-.36&&d>=0&&d<.955)return true
    if(u>-.12&&u<f.w+.12&&d>-.7&&d<.147)return true
  }
  return false
}

function entranceSteps(b) {
  const {u,setback,r,run,n,y,rise}=stair
  for(let i=0;i<n;i++){
    const h=y+(i+1)*rise,w=r-i*run
    const section=[[h-rise-(i===0?.15:0),w-.024],[h-.049,w-.024],[h-.035,w],
      [h-.009,w],[h,w-.012]]
    b.grid('tread',56,section.length-1,(a,v,j,k)=>{
      const [level,radius]=section[k],angle=(2*a-1)*Math.acos(setback/radius)
      return west(u+radius*Math.sin(angle),level,radius*Math.cos(angle)-setback)
    },(a,v,p,j,k)=>[a,(i*64+[28,15,7,4,4][k])/768],(a,v,p,j,k)=>[.74,.88,.87,.94,1.03][k])
    const theta=Math.acos(setback/(w-.012))
    b.grid('tread',56,1,(a,v)=>{
      const t=theta*(2*a-1)
      const r=mix(w-.012,Math.max(w-run-.055,setback/Math.cos(t)),v)
      return west(u+r*Math.sin(t),h,r*Math.cos(t)-setback)
    },(a,v)=>[a,(i*64+36+24*v)/768],.83)
  }
}

// M11 shows the dentil course immediately above the attic windows.
// The horizontal returns are mitred where street elevations meet.
function cornice(b,faces) {
  const slope=(a,c)=>{
    const dot=a.dx*c.dx+a.dz*c.dz
    return Math.sqrt((1-dot)/(1+dot))
  }
  const courses=[
    [84.93,-.10,.71],[84.96,.008,.86],[84.996,.039,1.06],[85.024,.093,.83],
    [85.069,.113,.96],[85.097,.114,1.11],[85.12,.226,.68],[85.182,.259,1.08],
    [85.216,.268,.87],[85.22,.331,.71],[85.273,.361,.91],[85.328,.448,1.13],
    [85.346,.464,1.23],[85.378,.469,.74],[85.389,.535,.72],[85.408,.573,1.07],
    [85.465,.618,1.14],[85.482,.651,.93],[85.517,.651,.85],[85.539,.73,.71],
    [85.576,.732,.51],[85.602,.811,.37],[85.653,.816,.27],[85.68,.731,.31],[85.691,-.032,.56]]
  for(let k=0;k<faces.length;k++){
    const f=faces[k],L=k?slope(faces[k-1],f):1,R=k<faces.length-1?slope(f,faces[k+1]):1
    const point=(a,y,d)=>f(mix(-L*d,f.w+R*d,a),y,d)
    b.grid('eaves',1,courses.length-1,(u,v,i,j)=>point(u,...courses[j]),null,
      (u,v,p,i,j)=>courses[j][2])
    const repeat=Math.ceil(f.w/1.6)
    for(let i=0;i<repeat;i++){
      const x=f.w*i/repeat,z=f.w*(i+1)/repeat
      b.grid('provRoof',1,1,(u,v)=>point((i+u)/repeat,85.756-.05*v,-.049+.776*v),
        (u,v)=>{
          const [a,c]=f.plan(mix(x,z,u),-.913+.74*v)
          return [((a+838)*20-64)/624,((c+453)*20-92)/544]
        },.82)
    }
    for(const u of [0,1])for(let j=1;j<courses.length;j++){
      b.face('eaves',point(u,85.34,-.11),point(u,...courses[j-1]),point(u,...courses[j]),null,.79)
    }
    const count=Math.round(f.w/.161)
    for(let i=0;i<count;i++){
      const x=f.w*(i+.5)/count
      b.prism('eaves',f,x-.038,x+.038,85.04,85.127,.075,.213,.91)
    }
    const a=point(0,85.666,.834),q=point(1,85.666,.834)
    b.line('metal',a,q,.041,7)
  }
}

function entranceRail(b) {
  // Single rail along the left side of the fan. No matching right rail
  // appears in either M11 or M16. The lower end meets a single post.
  const points=[[5.94,72.68],[5.94,73.39],[5.968,73.53],[6.036,73.601],
    [6.134,73.651],[10.036,75.108],[10.18,75.123],[10.324,75.114]]
  b.rail('metal',points.map(([u,h])=>west(u,h,.241)),.022,7)
  b.line('metal',west(10.324,75.114,.241),west(10.324,75.114,-.015),.022,7)
}

export function provostOwner(header) {
  return header.features.findIndex(f=>f[0]===id)
}

// The geometric survey still supplies heights and feature ids. Mark the
// display index only, after all the other facade registrations have run.
export function maskProvost(meshes,header) {
  const owner=provostOwner(header)
  if(owner<0)return
  for(const [key,record] of Object.entries(meshes)){
    if(!(key==='roofs'||/^wall\d+$/.test(key))||!record.owners?.includes(owner))continue
    const {indices,position:p,owners}=record
    const mask=record.superseded??=new Uint8Array(owners.length)
    for(let i=0;i<owners.length;i++){
      if(owners[i]!==owner)continue
      const a=3*indices[3*i],b=3*indices[3*i+1],c=3*indices[3*i+2]
      const y=(p[a+1]+p[b+1]+p[c+1])/3
      if(key==='roofs'?y>84:y>91)mask[i]=1
      if(key==='roofs'||y>91)continue
      for(const f of facades){
        if([a,b,c].every(i=>Math.abs(local(f,p[i],p[i+2])[1])<.05))mask[i]=1
      }
    }
  }
}

const plan=(u,v)=>[-838+.05*u,-453+.05*v]
// The stations are in the municipal 5 cm top view. Last column gives
// pitch (height change over unit horizontal distance) on the parent face.
// The inclined vent caps each use the pixels at their own station.
const vents=[
  [282,444,89.04,1.08,1.36,-.950,.312,1.05],
  [250,362,88.79,1.12,1.58,-.950,.312,1.05],
  [305,392,91.04,1.01,1.31,-.950,.312,1.05],
  [348,476,89.54,1.05,1.61,.398,.918,.782],
  [406,395,91.55,1.02,1.67,.398,.918,.782],
  [505,412,89.40,1.04,1.58,.398,.918,.782],
  [535,357,89.45,1.06,1.51,.877,-.480,.972],
  [491,248,88.78,.92,1.15,.877,-.480,.972],
  [371,321,91.31,1.06,1.93,-.366,-.931,.785],
  [298,293,89.21,.99,1.46,-.661,-.751,.82],
  [414,248,89.32,1.03,1.62,-.386,-.922,.775],
  [164,175,87.18,.97,1.72,-.390,-.921,.708],
]
function dormer(b,uv,[u,v,h,width,depth,dx,dz,slope]){
  const [x,z]=plan(u,v)
  const f=frame([x,z],[x+dz,z-dx])
  const a=width/2,g=depth/2
  const bottom=d=>h-d*slope
  const y=d=>bottom(d)+.03+.438*(d+g)/depth
  const face=(offset,d)=>f(offset,y(d),d)
  const corners=[face(-a,-g),face(a,-g),face(a,g),face(-a,g)]
  b.face('provRoof',...corners,1.14,corners.map(uv))
  for(const s of [-1,1]){
    b.face('lead',face(s*a,-g),face(s*a,g),f(s*a,bottom(g)-.074,g),f(s*a,bottom(-g)-.055,-g),.83)
    b.line('lead',face(s*a,-g),face(s*a,g),.026,7,1.3)
    b.line('lead',f(s*a,bottom(-g)+.018,-g),f(s*a,bottom(g)+.018,g),.051,6,.96)
  }
  b.prism('sash',f,-a+.023,a-.023,bottom(g)-.052,y(g)-.022,g-.177,g-.078,.41)
  b.prism('lead',f,-a-.02,a+.02,bottom(g)-.04,bottom(g)+.037,g-.064,g+.082,.85)
  const n=Math.max(3,Math.round(width/.23))
  for(let k=0;k<n;k++){
    const left=-a+k*width/n
    b.line('clay',face(left,g),face(left+width/n,g),.044,7,.73)
  }
}

function chimney(b,u,v,axis,width,depth,minY,maxY) {
  const [x,z]=plan(u,v)
  const f=frame([x,z],[x+axis.dx,z+axis.dz])
  const a=width/2,g=depth/2
  // M72 resolves a plastered lower shaft, dark weather cap, a small
  // turned lip and pale folded strips running across the top.
  const cap=maxY-.614
  b.prism('stack',f,-a,a,minY,cap+.04,-g,g,.98)
  b.prism('lead',f,-a-.025,a+.025,cap-.048,cap+.022,-g-.033,g+.033,.76)
  b.prism('metal',f,-a-.018,a+.018,cap+.022,maxY-.078,-g-.014,g+.014,.93)
  b.prism('stack',f,-a-.071,a+.071,maxY-.083,maxY-.01,-g-.073,g+.073,1.12)
  b.prism('lead',f,-a-.052,a+.052,maxY-.01,maxY,-g-.056,g+.056,1.36)
  const n=Math.ceil(width/.24)
  for(let i=1;i<n;i++){
    const s=-a+width*i/n
    b.line('lead',f(s,maxY+.005,-g-.052),f(s,maxY+.005,g+.051),.01,5,1.48)
    for(const j of [-1,1])b.line('metal',f(s,cap+.02,j*(g+.017)),f(s,maxY-.07,j*(g+.017)),.012,6,1.44)
  }
}

function ridges(b){
  const group=[
    [[83,165,85.74],[174,201,88.17],[224,323,88.13],[342,380,93.08],[442,339,92.99]],
    [[174,201,88.17],[220,107,85.74]],[[272,615,85.74],[342,380,93.08]],
    [[442,339,92.99],[669,443,85.74]],[[442,339,92.99],[490,116,85.74]],
    [[342,380,93.08],[263,211,85.74]],
  ]
  for(const pts of group){
    const line=pts.map(([u,v,y])=>{
      const [x,z]=plan(u,v)
      return [x,y+.023,z]
    })
    b.rail('clay',line,.081,8,1.2)
  }
  for(const [u,v,h]of [[342,380,93.08],[442,339,92.99]]){
    const [x,z]=plan(u,v)
    b.lathe('lead',x,h,z,[[-.073,.141],[.13,.098],[.147,.051],[.246,.027],[.292,.016]],9)
    b.line('metal',[x,h+.181,z],[x,h+.618,z],.011,6)
  }
}
function roof(b,record,owner) {
  const {position,indices,owners}=record
  const point=i=>[position[3*i],position[3*i+1],position[3*i+2]]
  const uv=([x,y,z])=>[((x+838)*20-64)/624,((z+453)*20-92)/544]
  for(let k=0;k<owners.length;k++){
    if(owners[k]!==owner)continue
    const i=3*k,a=point(indices[i]),d=point(indices[i+1]),c=point(indices[i+2])
    if(Math.min(a[1],d[1],c[1])<84||Math.max(a[1],d[1],c[1])>93.5)continue
    b.face('provRoof',a,d,c,null,1,[uv(a),uv(d),uv(c)])
  }
  // The IPR 2023 elevation raster distinguishes four chimney heads. The
  // survey's coarse centred block is removed by maskProvost above.
  for(const row of vents)dormer(b,uv,row)
  ridges(b)
  chimney(b,217,259,south,1.37,1.04,86.5,89.72)
  chimney(b,366,364,west,2.09,1.01,91.31,94.26)
  chimney(b,438,265,south,1.09,.87,88.78,92.31)
  chimney(b,489,341,south,1.69,.92,89.59,93.22)
}

export function provost(parent,meshes,owner,maps,surface) {
  if(owner<0)return null
  const group=new T.Group()
  group.name='Praha · Staré proboštství · '+id
  const mats={
    provRoof:surface('ProvRoof',maps.provRoof,0xffffff,true),
    provWest:surface('ProvWest',maps.provWest,0xffffff,true),
    provEast:surface('ProvEast',maps.provEast,0xffffff,true),
    leanTo:surface('LeanTo',maps.leanTo,0xffffff,true),
    provSouth:surface('ProvSouth',maps.provSouth,0xffffff,true),
    portal:surface('ProvDoor',maps.portal,0xffffff,true),
    arms:surface('ProvArms',maps.arms,0xffffff,true),
    sash:surface('Sash',null,0x3b302a,true),
    foundation:surface('Podium',null,0x716458,true),
    eaves:surface('Eaves',null,0xbab4a5,true),
    metal:surface('Metal',null,0x514b45,true),
    tread:surface('Treads',maps.treadStone,0xffffff,true),
    wenceslas:surface('Wenceslas',maps.wenceslas,0xffffff,true),
    bracket:surface('Bracket',maps.bracket,0xffffff,true),
    buttress:surface('Buttress',maps.buttress,0xffffff,true),
    staff:surface('Staff',null,0x415664,true),
    gilt:surface('Gold',null,0xe4c278,true),
    clay:surface('Clay',null,0x7e5140,true),
    lead:surface('Lead',null,0x84928d,true),
    stack:surface('Limewash',null,0xcdd4ce,true),
  }
  const b=masonry(group,mats)
  roof(b,meshes.roofs,owner)
  westAndSouth(b,west,south)
  eastElevation(b,east)
  wenceslas(b,west,south)
  buttress(b,south)
  entranceSteps(b)
  entranceRail(b)
  cornice(b,facades)
  b.finish()
  for(const mesh of group.children){
    mesh.receiveShadow=mesh.castShadow=true
    mesh.userData.municipalId=id
  }
  parent.add(group)
  return group
}
