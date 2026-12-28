// Retain plane coordinates from the municipal mesh. The red tiled
// roofs of the next property and the school have different owners.
import {faces,local,parapetAt,walls,limits} from './frame.js'
import {mix,frame} from '../vitus/mesh.js'
import {piece} from './parts.js'
import {maskStreet} from './overlap.js'
const decks=new WeakMap()
export const ownerOf=header=>header.features.findIndex(f=>f[0]==='80254')
export function maskSouthRow(meshes,header,fronts){
  const owner=ownerOf(header)
  if(owner<0)return null
  if(decks.has(meshes))return decks.get(meshes)
  const planes=[]
  let sides=0
  for(const key of ['wall1','wall2','roofs']){
    const m=meshes[key]
    if(!m?.owners?.includes(owner))continue
    const {indices,position,owners}=m
    const mask=m.superseded??=new Uint8Array(owners.length)
    for(let i=0;i<owners.length;i++){
      if(owners[i]!==owner)continue
      const tri=[0,1,2].map(j=>{
        const n=3*indices[i*3+j]
        return [position[n],position[n+1],position[n+2]]
      })
      if(key==='roofs'){
        if(!tri.every(p=>p[1]>=24.85))continue
        planes.push(tri)
      }else{
        if(!faces.some(f=>tri.every(([x,,z])=>{
          const [u,d]=local(f,x,z)
          return Math.abs(d)<.067&&u>=-.08&&u<=f.w+.08
        })))continue
        sides++
      }
      mask[i]=1
    }
  }
  const record={planes,sides,street:fronts?maskStreet(fronts):[]}
  decks.set(meshes,record)
  return record
}

// The projected roof patch is 824 × 854 pixels at 4 cm per texel.
const topUV=([x,,z])=>[((x-740)/.04-219)/824,((z+128)/.04-135)/854]
function yAt(deck,x,z){
  let y=-Infinity
  for(const [a,b,c]of deck){
    const l=b[0]-a[0],h=b[2]-a[2],m=c[0]-a[0],n=c[2]-a[2]
    const den=l*n-m*h
    if(Math.abs(den)<1e-6)continue
    const r=((x-a[0])*n-(z-a[2])*m)/den
    const s=((z-a[2])*l-(x-a[0])*h)/den
    if(r>=-.0001&&s>=-.0001&&r+s<=1.0001)y=Math.max(y,a[1]+(b[1]-a[1])*r+(c[1]-a[1])*s)
  }
  return y
}
// IPR 2023 visible rectangles, in the corresponding surveyed wall
// frame, followed by an upper bound over the sloping base and rim.
const skylights=[
  [0,2.905,-2.96,.541,.562,26.72],
  [0,7.382,-3.197,.529,.568,26.78],
  [0,12.87,-3.219,.543,.585,26.79],
  [0,2.02,-11.855,.76,.78,27.41],
  [0,1.894,-15.56,.578,.597,27.17],
  [0,5.173,-15.466,.806,.801,27.38],
  [0,5.373,-17.628,.805,.796,27.14],
  [0,7.578,-13.076,.831,.812,28.29],
  [0,9.607,-12.649,.696,.68,28.51],
  [3,4.595,-2.809,.521,.631,26.96],
  [3,4.904,-8.234,.567,.445,28.22]
]
// Width follows the long cap. The first shaft is the white one
// visible in S7 just behind the single scroll on the shop gable.
// Do not include the stack on the party wall over the next address.
const shafts=[
  [3,3.172,-8.285,1.669,.708,30.057],
  [3,9.667,-8.507,1.991,.766,30.866],
  [3,4.503,-18.083,2.098,.793,30.073],
  [0,1.783,-19.104,1.898,.668,29.49]
]
function roofLight(b,deck,k,u,v,w,d){
  const f=faces[k]
  const frame=(h,l)=>[[u-w*.5-l,v-d*.5-l],[u+w*.5+l,v-d*.5-l],[u+w*.5+l,v+d*.5+l],[u-w*.5-l,v+d*.5+l]].map(([x,z])=>{
    const y=yAt(deck,...f.plan(x,z))
    return f(x,y+h,z)
  })
  const base=frame(-.018,.055),trim=frame(.126,.045),pane=frame(.158,-.022)
  if(base.some(p=>!Number.isFinite(p[1])))return
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    b.face('iron',base[i],base[j],trim[j],trim[i],.76)
    b.face('zinc',trim[i],trim[j],pane[j],pane[i],.732)
  }
  b.face('roof',...pane,1.011,pane.map(topUV))
}
function flue(b,deck,k,x,d,w,l,top){
  const f=faces[k],u1=x-w*.5,u2=x+w*.5
  const v1=d-l*.5,v2=d+l*.5
  const y=Math.min(...[u1,u2].flatMap(u=>[v1,v2].map(v=>yAt(deck,...f.plan(u,v)))))-.093
  if(!Number.isFinite(y))return
  // Light masonry behind the scroll has a narrow dark metal drip,
  // a raised lip and a separate curved cover across the top.
  const h=top-.346
  for(const u of [u1,u2])piece(b,'flue',(s,t)=>f(u,mix(y,h,t),mix(v1,v2,s)),u===u1?.846:.604)
  for(const v of [v1,v2])piece(b,'flue',(s,t)=>f(mix(u1,u2,s),mix(y,h,t),v),v===v1?.716:1.105)
  b.prism('iron',f,u1-.019,u2+.019,h,h+.078,v1-.018,v2+.018,.492)
  b.prism('zinc',f,u1-.044,u2+.044,h+.078,h+.112,v1-.049,v2+.049,.362)
  b.prism('iron',f,u1-.047,u2+.047,h+.112,h+.169,v1-.052,v2+.052,.515)
  const cover=(u,v)=>f(u,top-.177+.177*Math.sin(Math.PI*v),mix(v1-.058,v2+.058,v))
  b.grid('iron',2,12,(s,t)=>cover(mix(u1-.056,u2+.056,s),t),null,.446)
  for(const u of [u1-.056,u2+.056]){
    b.grid('iron',12,1,(s,t)=>{
      const p=cover(u,s)
      p[1]=mix(h+.169,p[1],t)
      return p
    },null,.337)
    b.rail('iron',Array.from({length:13},(_,i)=>cover(u,i/12)),.014,5,.596)
  }
}

// The ridge and both eaves are in the 2009 source. The finer IPR
// glass is divided into eight bays on each side, with unequal end
// panels. Follow the two inclinations, including the step at the
// east eave, instead of placing a new flat glass box over the scan.
function gallery(b,deck){
  const ridge=[[767.8,-106.55],[769.25,-100.1]]
  const rows=[
    [[765.75,-106.15],[767.2,-99.65],[.006,.178,.3,.421,.543,.661,.781,.901,.994]],
    [[769.85,-107.],[771.3,-100.4],[.006,.15,.259,.387,.505,.624,.744,.863,.994]]
  ]
  const edge=([a,c],s)=>[mix(a[0],c[0],s),mix(a[1],c[1],s)]
  for(const [a,c,marks]of rows){
    const point=(t,s)=>{
      const [x,z]=edge([edge(ridge,s),edge([a,c],s)],t)
      return [x,yAt(deck,x,z)+.023,z]
    }
    b.rail('zinc',Array.from({length:24},(_,i)=>point(.99,.008+.984*i/23)),.036,6,.768)
    for(const t of marks)b.rail('zinc',Array.from({length:10},(_,i)=>point(.009+.978*i/9,t)),.021,6,.717)
  }
  b.line('zinc',[767.8,30.574,-106.55],[769.25,30.574,-100.1],.048,7,.818)
}

export function slopes(b,deck){
  // The old LoD2 eave was also the wall. The two attic screens
  // measured on I3S stand behind it by 14–18 cm. Tuck just the
  // corresponding gutter edges under the parapet to prevent a
  // triangular line crossing the shop shutter and make a closed seam.
  const tuck=point=>{
    const [x,y,z]=point
    for(const k of [0,2]){
      const f=walls[k],[u,d]=local(f,x,z)
      if(u<-.5||u>f.w+.52||Math.abs(d)>.286)continue
      return f(u,y,-.192)
    }
    return point
  }
  for(const tri of deck)b.face('roof',...tri.map(tuck),null,1.068,tri.map(topUV))
  for(const aperture of skylights)roofLight(b,deck,...aperture)
  for(const shaft of shafts)flue(b,deck,...shaft)
  gallery(b,deck)
}
const centre=frame([767.8,-106.55],[769.25,-100.1])
export function southClearance(x,z){
  if(x<748.8||x>777.1||z< -120.3||z> -89)return -Infinity
  for(const k of [0,2]){
    const [u,d]=local(walls[k],x,z)
    if(u<limits[k][0]-.22||u>limits[k][1]+.22||d<-.888||d>.55)continue
    return parapetAt(k,u,.427)+.188
  }
  for(const k of [1,3]){
    const [u,d]=local(walls[k],x,z)
    if(u>=limits[k][0]-.107&&u<=limits[k][1]+.107&&d>=-.586&&d<=.541)return 25.181
  }
  // The two eaves differ in height. Bound them using the shallower
  // recorded slope, with enough clearance for the individual ribs.
  const front=local(faces[0],x,z),side=local(faces[3],x,z)
  let height=-Infinity
  const [length,offset]=local(centre,x,z)
  if(length>=-.134&&length<=centre.w+.134&&Math.abs(offset)<=2.251)
    height=30.705-.581*Math.abs(offset)
  for(const list of [skylights,shafts])for(const [k,i,j,w,d,h]of list){
    const [u,v]=k===3?side:front
    if(Math.abs(u-i)<.208+w*.5&&Math.abs(v-j)<.208+d*.5)height=Math.max(height,h+.066)
  }
  return height
}
