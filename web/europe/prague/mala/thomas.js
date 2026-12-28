// Kostel sv. Tomáše, Praha 1. All heights use the river datum.
// The ridge and ball follow building 75601. The city describes a slender
// octagonal spire. Measured outline in scripts/europe/prague/thomas.py.
import {frame,lerp,mix,TAU} from '../vitus/mesh.js'
export {default as thomasMap} from './thomas.webp'
const NW=[-452.4,-256.35],SW=[-451.55,-248.6],SE=[-442.5,-249.6],NE=[-443.35,-257.35]
const west=frame(NW,SW),south=frame(SW,SE)
const point=(x,y,z)=>south(south.w*.5+x,y,z-west.w*.5)
const [cx,,cz]=point(0,0,0)
const ink=(x,y)=>[x/768,y/1024]
const radius=2.494,neck=46,tip=68.086,ball=69.64
export const thomasPigments={
  patina:0x69837b,patinaSeam:0x455e5c,flashing:0x8aaba1,ochre:0xe4c7a0,flute:0xdbd2c6,
  reveal:0xaa927e,louvre:0x382e2a,windowIron:0x241f21,bronzeBall:0xa17137}
export function maskThomas(meshes,header){
  const id=header.features.findIndex(t=>t[0]==='75601')
  const m=meshes.wall4
  if(id<0||!m?.owners)throw Error('Missing St Thomas spire')
  let count=0
  for(let i=0;i<m.owners.length;i++){
    if(m.owners[i]!==id)continue
    if(![0,1,2].some(k=>m.position[3*m.indices[3*i+k]+1]>60))continue
    m.superseded??=new Uint8Array(m.owners.length)
    m.superseded[i]=1;count++
  }
  // The south side is split by a 50 cm ledge in the cadastral model.
  if(count!==5)throw Error('Unexpected St Thomas envelope '+count)
}
export function thomasCrown(x,z){
  if(x< -454||x> -441||z< -259||z> -247)return null
  const u=(x-cx)*south.dx+(z-cz)*south.dz,d=(z-cz)*south.dx-(x-cx)*south.dz
  const side=Math.max(Math.abs(u),Math.abs(d),Math.abs(u+d)*Math.SQRT1_2,Math.abs(u-d)*Math.SQRT1_2)
  if(side<.46)return 71.653
  if(side<radius*.92388+.055)return mix(tip,neck,(side-.055)/(radius*.92388))
  if(Math.abs(u)<4.946&&Math.abs(d)<4.265){
    const apothem=radius*.92388
    const ratio=Math.max((Math.abs(u)-apothem)/(4.923-apothem),(Math.abs(d)-apothem)/(4.222-apothem),
      (Math.abs(d)+Math.abs(u)-apothem*Math.SQRT2)/(9.145-apothem*Math.SQRT2))
    const flare=mix(neck,43.562,Math.min(1,Math.max(0,ratio)**(1/2.09)))+.052
    return Math.abs(u)<.404&&d>0||Math.abs(d)<.404&&u<0?Math.max(flare,45.59):flare
  }
  return null
}
function oct(i,y,r){
  const a=(i+.5)*TAU/8
  return point(r*Math.cos(a),y,r*Math.sin(a))
}
// The flat copper panels terminate in a concave flared skirt. Each
// diagonal panel folds into a corner and each axial panel spans an eave.
function crown(b){
  function edge(i,t){
    const x=(i+.5)*TAU/8,c=Math.cos(x),s=Math.sin(x)
    const h=mix(43.562,neck,t)
    const v=(1-t)**2.09
    return point(mix(radius*c,Math.sign(c)*4.923,v),h,mix(radius*s,Math.sign(s)*4.222,v))
  }
  for(let i=0;i<8;i++){
    const A=oct(i,neck,radius),C=oct(i,tip,.05)
    const flute=i===2||i===6
    const offset=flute?195:4
    const face=(u,v)=>lerp(oct(i,mix(neck,tip,v),mix(radius,.05,v)),
      oct(i+1,mix(neck,tip,v),mix(radius,.05,v)),u)
    b.grid('thomas',3,27,face,(u,v)=>ink(offset+u*175,885-v*880),i%2?.873:.987)
    b.line('patinaSeam',A,C,.022,5,.85)
    // Actual horizontal laps, about 0.44 m at the bottom. Local
    // aperture and patching need only appear on their recorded facets.
    for(let k=1;k<=46;k++){
      const y=k/50
      b.line('patina',face(0,y),face(1,y),.009,4,.76)
    }
    b.grid('thomas',6,13,(s,t)=>lerp(edge(i,t),edge(i+1,t),s),
      (s,t)=>ink(mix(6,178,s),mix(1012,905,t)),i%2?.861:.982)
    const seam=f=>Array.from({length:12},(_,k)=>lerp(edge(i,k/11),edge(i+1,k/11),f))
    b.rail('patinaSeam',seam(0),.024,5,.938)
    if(i%2)for(let j=1;j<8;j++)b.rail('patina',seam(j/8),.016,4,.77)
    if(i===1||i===3){
      const a=edge(i,.82),d=edge(i+1,.82)
      const f=frame([d[0],d[2]],[a[0],a[2]])
      const x=f.w*.5
      b.prism('windowIron',f,x-.295,x+.295,45.116,45.504,-.08,.331,.57)
      b.prism('flashing',f,x-.358,x+.358,45.497,45.55,-.258,.444,.834)
    }
  }
  b.post('patinaSeam',cx,cz,.061,tip-.05,ball+.42,9,.66)
  b.lathe('bronzeBall',cx,ball,cz,Array.from({length:15},(_,i)=>{
    const a=Math.PI*(i/14-.5)
    return [Math.sin(a)*.364,Math.cos(a)*.369]
  }),24,1.05)
  b.lathe('gold',cx,ball,cz,[[-.196,.302],[-.095,.362],[.057,.372],[.129,.345],[.218,.294],[.26,.245]],24)
  b.post('gold',cx,cz,.032,ball+.28,71.653,8,.929)
  const frameY=ball+1.326
  const at=(x,y)=>point(x,frameY+y,0)
  b.line('gold',at(-.526,0),at(.526,0),.032,6,.964)
  for(const i of [-1,1])for(const j of [-1,1]){
    b.rail('bronzeBall',[at(i*.461,0),at(i*.172,j*.215),at(0,j*.581)],.019,5,.958)
    b.line('gold',at(i*.34,j*.337),at(0,0),.018,5)
  }
}
// The west and south louvres have different sill heights. Make the
// recess and shutters physical and leave the IPR masonry behind them.
function bellFace(b,f,isWest){
  const x=f.w*.5,d=.163,y0=36.487,keystone=42.156,arch=41.128
  const sill=isWest?39.141:39.646
  const h=(s,v,r=d)=>f(x+s,v,r)
  const uv=(u,v)=>ink(387+(u+3.447)/6.894*374,8+(42.531-v)*62.7)
  const trim=(a,c,lo,hi,d1,d2,key,light)=>b.prism(key,f,x+a,x+c,lo,hi,d1,d2,light)
  for(const k of [-1,1]){
    const lo=k<0?-x:1.68,hi=k<0?-1.68:x
    trim(lo,hi,y0,42.683,-.04,d,'ochre',.975)
    const y=k*(x-.49)
    trim(y-.47,y+.47,y0,42.611,d,d+.123,'flute',.944)
    for(const [base,step,r]of [[41.991,.103,.201],[42.093,.072,.238],[42.17,.155,.253],[42.325,.146,.306]]){
      trim(y-.512,y+.512,base,base+step,d,d+r,'flute',.986)
    }
    b.ring('flute',f,x+y,41.715,d+.143,.173,.041,18,.85)
    for(let n=-2;n<=2;n++)trim(y+.149*n-.034,y+.149*n+.034,41.993,42.09,d+.195,d+.231,'reveal',.995)
  }
  // Deep jambs and a fan intrados. Preserve actual shadow on the
  // return, including the small curls above the opening.
  const width=1.037
  for(const s of [-1,1]){
    const a=s<0?-1.69:width,c=s<0?-width:1.69
    b.grid('thomas',2,9,(u,v)=>h(mix(a,c,u),mix(y0,42.59,v)),
      (u,v)=>uv(mix(a,c,u),mix(y0,42.59,v)),1.012)
    trim(s*width-.066,s*width+.066,37.859,arch,-.027,d+.098,'flute',.98)
    trim(s*1.179-.041,s*1.179+.041,37.953,arch,d,d+.037,'flute',1.013)
  }
  b.grid('thomas',22,2,(u,v)=>h(width*Math.cos(Math.PI*u),mix(arch+width*Math.sin(Math.PI*u),42.666,v)),
    (u,v)=>uv(width*Math.cos(Math.PI*u),mix(arch+width*Math.sin(Math.PI*u),42.58,v)),.993)
  for(const [r,t]of [[1.063,.058],[1.186,.037]]){
    b.rail('flute',Array.from({length:23},(_,i)=>h(r*Math.cos(i*Math.PI/22),
      arch+r*Math.sin(i*Math.PI/22),d+.073)),t,6,.975)
  }
  b.grid('reveal',24,2,(u,v)=>h(width*Math.cos(u*Math.PI),arch+width*Math.sin(u*Math.PI),mix(.026,d+.087,v)),null,.89)
  trim(-width,width,37.836,sill,.005,.042,'ochre',.883)
  trim(-width,width,sill,arch,.006,.035,'reveal',.82)
  b.grid('windowIron',20,2,(u,v)=>h(.782*Math.cos(Math.PI*u),mix(arch,arch+.97*Math.sin(Math.PI*u),v),.047),null,.73)
  b.grid('thomas',4,12,(u,v)=>h(mix(-.743,.743,u),mix(sill,arch+.13,v),.055),
    (u,v)=>ink(mix(560,614,u),mix(225,78,v)),.735)
  for(let i=0;i<24;i++){
    const lo=sill+.102*i
    if(lo>=keystone-.273)break
    const w=lo>arch?.738*Math.sqrt(Math.max(.03,1-((lo-arch)/.96)**2)):.743
    trim(-w,w,lo,lo+.036,.05,.094,'louvre',.76)
  }
  trim(-.808,.808,sill-.097,sill,.051,.116,'iron',.841)
  trim(-1.704,1.704,y0,37.873,-.041,d,'flute',.87)
  for(const [a,s,dep]of [[37.682,.148,.246],[37.829,.064,.358],[37.892,.093,.416]]){
    trim(-1.729,1.729,a,a+s,d,dep,'flute',.943)
  }
  for(const [a,s,dep]of [[36.282,.09,.171],[36.371,.108,.233],[36.476,.144,.343],[36.616,.071,.401],
      [42.465,.186,.216],[42.649,.096,.252],[42.745,.148,.314],[42.891,.175,.268],
      [43.066,.09,.323],[43.155,.136,.347],[43.287,.137,.388],[43.42,.114,.419]]){
    trim(-x-dep,x+dep,a,a+s,-.076,dep,'flute',.954)
  }
  trim(-x-.395,x+.395,43.512,43.561,-.09,.41,'patinaSeam',.891)
  if(!isWest)return
  // This is a circular glazed opening with two intersecting muntins.
  // It has no dial, hour marks or hands.
  const cy=34.706
  trim(-x,x,31.621,36.315,-.1,.054,'ochre',.951)
  for(const k of [-1,1]){
    const u=(x-.517)*k
    trim(u-.467,u+.467,31.679,36.384,.042,.171,'flute',.956)
    b.ring('flute',f,x+u,35.795,.174,.308,.046,22,.89)
  }
  const round=(u,r,d)=>h(Math.cos(TAU*u)*r,cy+Math.sin(TAU*u)*r,d)
  b.grid('thomas',36,3,(u,v)=>round(u,v*1.006,.071),(u,v)=>ink(262+58*Math.cos(TAU*u)*v,962-58*Math.sin(TAU*u)*v),.793)
  b.grid('flute',36,1,(u,v)=>round(u,mix(1.002,1.409,v),.217),null,.934)
  b.grid('reveal',36,1,(u,v)=>round(u,1.003,mix(.071,.217,v)),null,.792)
  for(const r of [1.008,1.364])b.ring('flute',f,x,cy,.231,r,.058,30,.994)
  for(const t of [0,.25])b.line('windowIron',round(t,1,.134),round(t+.5,1,.134),.047,8,.763)
}
export function thomas(b){
  bellFace(b,west,true)
  bellFace(b,south,false)
  // The rear stonework is retained. Continue only the eave return.
  for(const f of [frame(SE,NE),frame(NE,NW)]){
    for(const [lo,hi,d]of [[42.654,43.332,.25],[43.332,43.544,.388]])
      b.prism('flute',f,-d,f.w+d,lo,hi,-.047,d,.941)
  }
  crown(b)
}
