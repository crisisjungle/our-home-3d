// The end wall changes direction just left of the dark attic opening.
// Make the cut before wall indices are masked for relocated churches.
import {frame,mix} from '../vitus/mesh.js'
import {openShell} from '../mostecka/passage.js'
import {height48} from './moss.js'
import {shade} from './slopes.js'
import survey from './hearth.json' with {type:'json'}
export {default as loftMap} from './loft.webp'

const first=frame([-380,-103.55],[-379.55,-106.5])
const hip=frame([-380,-103.55],[-380.75,-97.35])
const [left,right,sill,lintel]=survey.loft
const umber=shade(0x4f3225),brass=shade(0x817563),wood=shade(0x291911),dark=shade(0x160b07)
const eaves=shade(0x413c37),lip=shade(0x848179),wall=shade(0xc1a682)

export function cutLoft(meshes,header){
  const id=header.features.findIndex(f=>f[0]==='77698')
  const coords=(x,z)=>[(x+380)*first.dx+(z+103.55)*first.dz,(z+103.55)*first.dx-(x+380)*first.dz]
  const cuts=openShell(meshes,new Map([[id,true]]),coords,(_,triangle,key)=>{
    if(key!=='wall5'||triangle.some(p=>Math.abs(p.d)>.002||p.u<-.002||p.u>first.w+.002))return
    return [p=>p.u-left,p=>right-p.u,p=>p.y-sill,p=>lintel-p.y]
  })
  if(!cuts)throw Error('Missing 77698 attic opening in wall5')
  return cuts
}

export const august=(x,y)=>[(x-1150)/770,(y-1728)/688]
const gable=(u,h,d)=>u>=0?first(u,h,d):hip(-u,h,-d)
const fall=u=>{
  const [x,,z]=gable(u,0,0)
  return height48(x,z)+.021
}

function lime(b,a,c,base,light){
  const h=t=>mix(a,c,t)
  // The 2019 photograph has a distinct plaster joint running exactly
  // through the left jamb. Sample the two unobstructed areas separately.
  b.grid('loft',Math.max(2,Math.ceil((c-a)*5)),3,(s,t)=>gable(h(s),mix(base,fall(h(s)),t),.023),
    (s,t)=>light?august(1668+55*s,2076-50*t):august(1441+138*s,2282-98*t),
    (s,t)=>1.102-.093*(1-t)**3+.023*s)
}
export function loftWindow(b){
  const f=first
  const L=left,R=right,B=sill,T=lintel
  lime(b,-hip.w+.046,0,21.118,false)
  lime(b,0,L,21.118,false)
  lime(b,L,R,T,true)
  lime(b,R,first.w,21.118,true)
  b.grid('loft',6,4,(u,v)=>f(mix(L,R,u),mix(21.118,B,v),.023),
    (u,v)=>august(1447+126*u,2281-81*v),1.093)
  // The stepped edge and dark lower lip now follow the six IPR
  // cross sections in moss.js, including the break above the window.
  // Recessed dark left leaf, folded timber shutter and return on the right.
  for(const x of [L,R])b.face('trim',f(x,B,.026),f(x,T,.026),f(x,T,-.205),f(x,B,-.205),wall)
  b.prism('trim',f,L,R,B-.029,B+.041,-.232,.096,lip)
  b.prism('trim',f,L,R,T-.029,T+.015,-.23,.03,umber)
  b.prism('trim',f,L-.062,R+.064,B-.039,B+.008,.074,.142,eaves)
  b.prism('trim',f,L-.088,R+.029,B+.025,B+.046,.067,.139,lip)
  b.prism('trim',f,L-.024,R+.019,B,T,-.218,-.2,dark)
  const m=mix(L,R,.474)
  b.grid('loft',5,5,(s,t)=>f(mix(L,m,s),mix(B+.059,T-.043,t),-.197),
    (s,t)=>august(1589+26*s,2189-91*t),.734)
  const panel=(u,v,x=0)=>f(mix(m,R-.041,u),mix(B+.105,T-.044,v),-.109-.049*u+x)
  b.grid('loft',3,8,(u,v)=>panel(u,v),(s,t)=>august(1619+32*s,2191-92*t),1.158)
  for(const v of [0,.269,.614,.973]){
    b.face('trim',panel(0,v,.008),panel(1,v,.008),panel(1,v+.023,.008),panel(0,v+.023,.008),wood)
  }
  for(const [u,d] of [[L,-.012],[R-.061,-.012],[m-.015,-.056]]){
    b.prism('trim',f,u,u+.044,B+.051,T-.017,-.174,d,wood)
  }
  for(const v of [.094,.685])b.line('trim',panel(.831,v,.015),panel(.965,v,.015),.011,7,brass)
  return {width:R-L,height:T-B,seat:B}
}
