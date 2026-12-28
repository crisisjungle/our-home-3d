// The course scale belongs to the covering rather than the footprint.
// Keep each surveyed triangle and run the cross-slope coordinate along
// its eave. The Q37 annex and the older pantiles have different pitches.
import {frames,topAt} from './mask.js'
import {mix,lerp,dist} from '../vitus/mesh.js'

const spans={slate:[4.37,3.078],return:[1.388,4.212],old:[3.402,1.376],lid:[3.402,1.376]}
const shade={slate:[.266,.292,.372],return:.94,old:[.918,.797,.698],lid:[.826,.739,.677]}
const lead=[.083,.109,.128],tile=[.428,.125,.069],zinc=[.356,.390,.399]
function cap(b,p,q,slate) {
  const a=lerp(p,q,0),e=lerp(p,q,1)
  a[1]+=.024;e[1]+=.024
  b.line('work',a,e,slate?.066:.093,7,slate?lead:tile)
  if(slate)return
  const n=Math.round(dist(a,e)/.344)
  // Small overlap at the lip, not a series of separate roof cylinders.
  for(let j=1;j<n;j++)b.line('work',lerp(a,e,(j-.067)/n),lerp(a,e,j/n),.105,7,[.526,.178,.099])
}
function slopes(b,deck) {
  const edges=new Map()
  let ridges=0
  for(const {tri,axis} of deck){
    const {kind,x,z,slope}=axis,[width,pitch]=spans[kind]
    const uv=tri.map(([u,h,v])=>[(u*z-v*x)/width,
      (u*x+v*z-(h-89.35)*slope)/Math.hypot(1,slope)/pitch])
    b.face(kind==='lid'?'old':kind,...tri,null,shade[kind],uv)
    for(let i=0;i<3;i++){
      const a=tri[i],c=tri[(i+1)%3],t=tri[(i+2)%3]
      const key=[a.toString(),c.toString()].sort().join('/')
      const prev=edges.get(key)
      if(!prev){edges.set(key,{axis,t});continue}
      const v=prev.axis
      if(v.x*x+v.z*z>.89||v.kind!==kind)continue
      const turn=(p,f)=>(p[0]-a[0])*f.x+(p[2]-a[2])*f.z+(p[1]-a[1])/f.slope
      if(turn(prev.t,axis)>-.008||turn(t,v)>-.008)continue
      cap(b,a,c,kind==='slate')
      ridges++
    }
  }
  return ridges
}

// Cross-checked between the DSM, true orthographic and A24. Lists run
// left to right in each frame. Distances refer to the front apron.
const red=[
  ['H0',[-.621,9.93,20.19,30.64,40.59],-2.302,1.247,1.601],
  ['H0',[-5.826,4.645,14.9,25.32,35.44,46.72],-4.765,1.308,1.734],
  ['L0',[6.251],-2.495,1.166,1.706],
  ['L1',[10.266,16.38,22.495],-2.31,1.137,1.635],
  ['L1',[10.414,16.36,22.57],-9.78,1.137,1.654,-1],
]
const chapel=[
  ['H1',[1.99],-2.905,1.15,2.56],
  ['H1',[9.10],-1.438,1.024,1.092],
  ['H1',[16.60,22.40],-4.145,1.114,1.268]
]
const slate=[
  ['S0',[3.69,9.89,18.1],-1.79],['S1',[8.202,17.69],-2.176],
  ['S2',[4.55,14.74,25.67,34.93,44.61],-1.813],
  ['S3',[6.35,17.517,27.611,35.41,45.071],-1.847],['S4',[1.716],-1.84]
]
const flues=[
  ['L1',8.41,-10.68,94.229,1.509,1.548],
  ['H0',34.64,-1.51,92.493,1.237,1.762],
  ['H0',45.54,-1.68,95.876,1.573,1.745],
  ['H0',11.45,.686,88.29,2.453,1.17],
  ['H0',29.12,-21.18,96.485,.775,.659],
  ['S3',15.04,-3.897,96.717,.902,1.306],
]

function monitor(b,deck,key,u,d,width,length,dir=1) {
  const f=frames[key],w=width/2
  const h=topAt(deck,...f.plan(u,d)),tail=d-dir*length
  const s=topAt(deck,...f.plan(u,tail))
  if(!(s>h+.368))return false
  const y=Math.min(s-.146,h+(key==='L1'?.785:.817))
  const front=(a,z,dz=0)=>f(u+a,z,d+dz*dir)
  const rear=(a,z=0)=>f(u+a,s+.029+z,tail)
  const length3=Math.hypot(s+.029-y,length+.134)
  for(const k of [-1,1]){
    const x=k*w
    b.face('work',front(x,h-.252),front(x,y),rear(x),rear(x,-.284),k>0?[.204,.129,.088]:[.144,.109,.099])
    b.line('work',front(x,h-.031,.098),rear(x,-.018),.045,5,lead)
    b.line('work',front(x,h,.022),front(x,y,.022),.026,5,lead)
    b.line('work',front(x+k*.056,y,.134),rear(x+k*.056),.028,5,lead)
  }
  b.grid('shed',1,1,(a,c)=>front(mix(-w,w,a),mix(y,h,c)),null,.231)
  b.line('work',front(-w-.078,h,.097),front(w+.078,h,.097),.059,5,lead)
  b.line('work',front(-w-.087,y-.02,.124),front(w+.087,y-.02,.124),.069,6,lead)
  const u1=(2*w+.142)/3.402,v1=length3/1.376
  b.face('old',rear(-w-.071),rear(w+.071),front(w+.071,y,.134),front(-w-.071,y,.134),
    [.776,.662,.621],[[0,0],[u1,0],[u1,v1],[0,v1]])
  return true
}

function eye(b,deck,key,u,d) {
  const f=frames[key],h=topAt(deck,...f.plan(u,d))
  if(!(h>86.4))return false
  const w=.557,rect=(u1,v,z=0)=>f(u+u1,h+v,d+z)
  b.grid('ocular',1,1,(u,v)=>rect(mix(-w,w,u),mix(.789,0,v)),null,.748)
  b.prism('work',f,u-w-.063,u+w+.063,h-.057,h+.068,d-.141,d+.157,lead)
  for(const k of [-1,1]){
    const s=w*k,tip=rect(s,1.062,-1.308)
    b.face('work',rect(s,-.21),rect(s,.683),tip,rect(s,.723,-1.308),lead)
    b.face('work',rect(s+k*.102,.708,.139),rect(0,.988,.144),
      rect(0,1.337,-1.606),tip,[.258,.353,.389])
    b.line('work',rect(s+k*.102,.703,.139),rect(0,.998,.144),.039,6,zinc)
    b.line('work',rect(s,.016,.08),tip,.036,5,lead)
  }
  return true
}

function chimney(b,deck,key,u,d,top,width,depth) {
  const f=frames[key],w=.5*width,dz=.5*depth
  const pt=(x,y,z)=>f(u+x,y,d+z)
  const corners=[[-w,-dz],[w,-dz],[w,dz],[-w,dz]]
  const base=corners.map(([x,z])=>topAt(deck,...f.plan(u+x,d+z)))
  if(!base.every(Number.isFinite))return false
  for(let i=0;i<4;i++){
    const [x,z]=corners[i],[a,c]=corners[(i+1)%4],y=base[i],v=base[(i+1)%4]
    const left=pt(x,Math.min(y-.36,top-.38),z),right=pt(a,Math.min(v-.36,top-.38),c)
    b.face('wall',pt(x,top-.093,z),pt(a,top-.093,c),right,left,i===2?1.013:.741)
    const foot=(x,y,z)=>pt(x*1.04,y,z*1.05)
    b.face('work',foot(x,y+.264,z),foot(a,v+.264,c),foot(a,v-.212,c),foot(x,y-.212,z),lead)
    b.line('work',foot(x,y+.085,z),foot(a,v+.085,c),.08,6,zinc)
  }
  b.prism('work',f,u-w-.032,u+w+.032,top-.306,top-.188,d-dz-.028,d+dz+.028,[.395,.376,.356])
  b.prism('work',f,u-w-.092,u+w+.092,top-.134,top,d-dz-.079,d+dz+.079,zinc)
  b.prism('work',f,u-w,u+w,top,top+.019,d-dz,d+dz,[.557,.626,.674])
  return true
}

export function roofs(b,deck,saints=false) {
  const counts={planes:deck.length,ridges:slopes(b,deck),windows:0,eyes:0,flues:0}
  for(const [key,us,d,w,length,dir]of saints?chapel:red)
    for(const u of us)counts.windows+=+monitor(b,deck,key,u,d,w,length,dir)
  if(!saints){
    for(const [key,us,d]of slate)for(const u of us)counts.eyes+=+eye(b,deck,key,u,d)
    for(const p of flues)counts.flues+=+chimney(b,deck,...p)
  }
  return counts
}
