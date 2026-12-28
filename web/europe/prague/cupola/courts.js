// Survey-local elevations. The setback d faces the square in both frames.
// For a through passage t=-d grows towards the rear wall.
import {frame,mix,lerp} from '../vitus/mesh.js'
import {shade} from '../roofline/slopes.js'
import {openShell} from '../mostecka/passage.js'
const {abs,min,max,sin,cos,PI,hypot}=Math

function local(a,b){
  const f=frame(a,b)
  f.to=(x,z)=>[(x-a[0])*f.dx+(z-a[1])*f.dz,(z-a[1])*f.dx-(x-a[0])*f.dz]
  return f
}
export const S=local([-628.4,-130.12],[-672.4,-133.28])
export const N=local([-663.5,-237],[-614.05,-235.10])

// Portal stations [distance, centre, half width, floor, spring, rise,
// wall slope and pavement crossfall per metre u]. Street thresholds and far openings
// are fixed to the perpendicular sections of the surveyed walls. Inside,
// only interpolate between evidenced sections. Avoid embellishing vaults
// outside the two fields of view.
const hall=[
 [.59,33.678,1.425,17.529,19.858,1.058,0,.041],
 [1.38,33.795,1.413,17.449,19.828,1.047,0,.033],
 [13.88,35.919,1.102,16.596,19.361,1.083,.136,0],
 [14.895,36.133,1.105,16.521,19.311,1.095,.142846,0],
 [22.453,37.603,1.167,16.085,19.111,1.117,.2000,0],
 [23.28,37.804,1.203,15.998,19.194,1.146,.1964,0],
 [34.111,40.304,1.512,14.916,19.415,1.222,.18716,.051],
 [34.931,40.599,1.534,14.824,19.416,1.397,.18716,.055]]
const college=[
 [.331,23.111,1.272,19.769,22.204,1.297,0,-.034],
 [1.458,23.073,1.259,19.807,22.258,1.286,0,-.027],
 [19.559,22.449,1.242,20.849,23.223,1.191,.03192,.001],
 [20.432,22.406,1.237,20.864,23.25,1.194,.03192,.004]]
const position=(f,a,q,h,w=0)=>f(a[1]+q,h,a[6]*q-a[0]+w)
const blend=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t))
const paths=[{f:S,stations:hall,id:'77121'},{f:N,stations:college,id:'74524'}]

function here(x,z){
  if(x< -683||x> -627)return
  if(z> -136&&z< -93)return paths[0]
  if(z< -232&&z> -260)return paths[1]
}
function interior(f,stations,x,z){
  const [u,d]=f.to(x,z),a=stations[0],b=stations.at(-1)
  if(u<a[1]-3.2||u>b[1]+3.9||-d<a[0]-1.642||-d>b[0]+2.028)return
  // The portal plane at the far end is oblique. Interpolate at a fixed
  // lateral coordinate, as on the actual ruled floor.
  let back=false,i=1,t
  for(;i<stations.length;i++){
    const P=stations[i-1],Q=stations[i]
    const near=P[0]-(u-P[1])*P[6],far=Q[0]-(u-Q[1])*Q[6]
    t=(-d-near)/(far-near)
    if(t<=1)break
  }
  if(i===stations.length){i--;back=true}
  const A=blend(stations[i-1],stations[i],max(0,min(1,t)))
  const lateral=abs(u-A[1])
  const offset=back?-d-b[0]+(u-b[1])*b[6]:t<0?d+a[0]:0
  return {lateral,offset,y:A[3]+(u-A[1])*A[7],r:A[2],back,i}
}
export function courtWalk(x,z,ground){
  const route=here(x,z)
  if(!route)return null
  const v=interior(route.f,route.stations,x,z)
  // V132: the curved balcony projects farther than the door sill. The
  // same public walk continues underneath it out to the street.
  if(!v||v.lateral>v.r-.241||v.offset>(route.f===S&&!v.back?1.528:1.26))return null
  if(v.offset)return mix(v.y,ground(x,z),min(1,v.offset/1.033))
  return v.y
}
export function courtBlocked(x,z){
  const route=here(x,z)
  if(!route)return false
  const {f,stations}=route
  const [u,d]=f.to(x,z)
  const v=interior(f,stations,x,z)
  if(v){
    if(v.lateral<=v.r-.241&&v.offset<=(f===S&&!v.back?1.528:1.26))return false
    if(v.offset<=.345)return true
    if(f===S&&!v.back&&v.offset<.698&&v.lateral<2.892)return true
  }
  if(f===S)return u>4.19&&u<42.232&&d<-.003&&d> -1.432
  return u>11.786&&u<49.55&&d<.018&&d> -1.05
}

export function cutCourts(meshes,header){
  // Leave both long façades for removePrecinct, where their complete wall
  // material is replaced. Clip only the rear openings, preserving the
  // original texture coordinates of the rest of each wall.
  const cuts=[]
  for(const {f,stations,id} of paths){
    const n=header.features.findIndex(v=>v[0]===id)
    if(n<0)throw Error('Missing Prague survey building '+id)
    cuts.push(openShell(meshes,new Map([[n,stations]]),f.to,(_,tri,key)=>{
      if(key!==(f===S?'wall2':'wall4'))return
      const i=f===N?3:tri.some(p=>p.d< -30)?7:tri.every(p=>p.d< -20)?4:3
      const a=stations[i]
      if(!tri.every(v=>abs(v.d+a[0]-a[6]*(v.u-a[1]))<.037))return
      return [v=>a[4]+a[5]+.092-v.y,v=>v.u-a[1]+a[2]-.006,v=>a[1]+a[2]-.006-v.u]
    }))
  }
  if(cuts[0]!==4||cuts[1]!==1)throw Error('Check municipal courtyard returns '+cuts)
  return cuts
}

const chalk=shade(0xd4c5ae),lime=shade(0xe5d9c5),base=shade(0x817669)
const grey=shade(0x9b9489),shadow=shade(0x59504a),iron=shade(0x474641)
const blue=shade(0x747d81),bronze=shade(0x787266)
const tint=(c,x)=>c.map(v=>x*v)
function lane(K,f,a,b,covered=true){
  const {B}=K,n=Math.ceil((b[0]-a[0])/.441)
  const shape=(u,v)=>blend(a,b,v)
  const floor=(u,v,h=0)=>{
    const q=shape(u,v)
    const dx=(u*2-1)*(q[2]+.053)
    return position(f,q,dx,q[3]+h+dx*q[7])
  }
  B.grid('sett',9,n,(u,v)=>floor(u,v),(u,v)=>{
    const q=shape(u,v)
    return [(2*u-1)*(q[2]+.053)/1.744,q[0]/1.595]
  },(u,v)=>covered?.754-.123*abs(2*u-1):.821)
  for(const s of [-1,1]){
    const edge=(v,h,m)=>{
      const q=shape(0,v)
      return position(f,q,s*(q[2]+m),q[3]+h+s*(q[2]+m)*q[7])
    }
    B.grid('stone',n,1,(u,v)=>edge(u,-2.415*(1-v),.049),null,shadow)
    if(covered){
      B.grid('stone',n,9,(u,v)=>{
        const q=shape(0,u)
        return position(f,q,s*q[2],mix(q[3]-.032+s*q[2]*q[7],q[4]+.009,v))
      },null,chalk)
      B.grid('stone',n,1,(u,v)=>edge(u,.447*v,-.018),null,base)
      B.grid('stone',n,1,(u,v)=>edge(u,.442+.043*v,-.038),null,grey)
    }
  }
  if(covered){
    B.grid('stone',26,n,(u,v)=>{
      const q=shape(u,v)
      return position(f,q,q[2]*cos(u*PI),q[4]+q[5]*sin(PI*u))
    },null,lime)
  }
}
function surround(K,f,a,sign,front){
  const {B,rod}=K
  const [,,w,y,h,r]=a
  const g=(q,H,d=0)=>position(f,a,q,H,sign*d)
  const full=front&&f===S,spandrel=front?(full?21.334:24.438):h+r+.132
  const width=front?(full?.273:.238):.131
  const arc=(u,rim,d)=>g((w+rim)*cos(u*PI),h+(r+rim)*sin(u*PI),d)
  B.grid('stone',30,3,(u,v)=>lerp(arc(u,0,.027),g(w*cos(u*PI),spandrel,.026),v),null,
    full?grey:chalk)
  for(let i=0;i<30;i++){
    const s=i/30,t=s+1/30
    B.face('stone',arc(s,0,.118),arc(t,0,.118),arc(t,width,.121),arc(s,width,.121),
      front?lime:chalk)
    B.face('stone',arc(s,0,.118),arc(t,0,.118),arc(t,0,-.127),arc(s,0,-.127),base)
  }
  for(const s of [-1,1]){
    const edge=(u,v,d)=>g(s*(w+width*u),mix(y-.741,h+.036,v),d)
    B.grid('stone',3,9,(u,v)=>edge(u,v,.118),null,front?lime:chalk)
    B.grid('stone',2,9,(u,v)=>edge(0,v,.118-.284*u),null,base)
  }
  if(front)for(const z of [.053,width-.028]){
    rod(Array.from({length:34},(_,i)=>arc(i/33,z,.119)),.036,lime,8)
  }
}
function floorClosures(K,f,a,front){
  const pad=a.slice()
  pad[0]+=front?-.779:.654
  pad[3]=front?17.547:14.795
  if(f===N)pad[3]=front?19.666:20.817
  if(f===N&&front)pad[7]=-.05
  if(f===S&&!front)pad[7]=.041
  lane(K,f,...(front?[pad,a]:[a,pad]),false)
}
function ground(K,f,b){
  for(let i=1;i<b.length;i++)lane(K,f,b[i-1],b[i],i!==4)
  for(const j of (f===S?[0,3,4,7]:[0,3])){
    surround(K,f,b[j],j%2?-1:1,j===0)
    if(j===0||j===b.length-1)floorClosures(K,f,b[j],j===0)
  }
}

function glazedCourt(K){
  const {B,rod}=K
  // IPR 2023: the narrow strip west of the low roof admits daylight
  // between the gateways. Across that strip keep the old courtyard wall.
  const pt=(x,t,h)=>{
    const edge=blend(hall[3],hall[4],t)
    const inside=position(S,edge,-edge[2],h)
    return lerp(S(mix(23.476,25.713,t),h,mix(-16.745,-24.843,t)),inside,x)
  }
  B.grid('stone',17,13,(u,v)=>pt(u,v,22.208+.248*u),null,grey)
  B.grid('stone',18,14,(u,v)=>pt(1,u,mix(13.683,22.446,v)),null,chalk)
  B.grid('stone',18,1,(u,v)=>pt(1,u,mix(15.292,16.871,v)),null,base)
  for(const s of [.014,.114]){
    rod(Array.from({length:13},(_,k)=>pt(1,k/12,22.38+s)),.083,iron,7)
  }
  const pane=(u,v,h=0)=>S(27.756+2.843*u+.882*v,
    22.685+.528*u+h,-17.02+.474*u-4.61*v)
  for(const j of [0,1]){
    B.grid('stone',5,1,(u,v)=>lerp(pane(u,j),pane(u,j,-1),v),null,base)
    B.grid('stone',6,1,(u,v)=>lerp(pane(j,u),pane(j,u,-1),v),null,base)
  }
  B.grid('stone',4,6,(u,v)=>pane(u,v),null,blue)
  for(let j=0;j<=5;j++)rod([pane(0,j/5,.011),pane(1,j/5,.011)],j%5?.033:.069,iron)
  for(let j=0;j<=2;j++)rod([pane(j/2,0,.011),pane(j/2,1,.011)],.068,iron)
}
export function innerCourts(K){
  for(const {f,stations,id}of paths){
    ground(K,f,stations)
    if(f===S)glazedCourt(K)
    K.endLot(id)
  }
  return paths.map(v=>v.stations.length)
}

