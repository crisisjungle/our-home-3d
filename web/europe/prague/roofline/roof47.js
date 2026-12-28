// 47/16 street wing. The 2023 scan records two valleys, the forward
// ridge, a low pair of hipped openings and two long panes at the sides.
// None of these volumes share a roof height with 48/14 to their east.
import {frame,lerp,mix} from '../vitus/mesh.js'
import {courseEnd,augustUV,mossUV} from './moss.js'
import {shade} from './slopes.js'
import {street,face47} from './house16.js'
import fit from './attic.json' with {type:'json'}

export const bay=frame([-394,-109.90],[-386.15,-108.60])
const local=([x,y,z])=>[(x+394)*bay.dx+(z+109.9)*bay.dz,
  (z+109.9)*bay.dx-(x+394)*bay.dz,y]
export const surveyUV=([x,,z])=>[2+((x+466)/.034-2028)/1536,((z+153)/.034-912)/1024]
const clay=shade(0xb75638),maroon=shade(0x773525),metal=shade(0x706b60)
const lead=shade(0x47433d),sand=shade(0xe4ae8a),cream=shade(0xe9cfb3)
const line=(f,x,d)=>f[0]*x+f[1]*d+f[2]
const bridge=d=>(line(fit.east,0,d)-line(fit.west,0,d))/(fit.west[0]-fit.east[0])
const angle=(u,d)=>Math.min(line(fit.west,u,d),line(fit.east,u,d))

// The long east valley is flatter than the west one. At the street the
// tiled eave makes a shallow break before meeting the half-round gutter.
const A=local(street(0,20.812,.012)),B=local(street(street.w,20.749,-.106))
const ridge=u=>-.226-.021*u
const end=u=>mix(A[1],B[1],(u-A[0])/(B[0]-A[0]))
function surface(u,d){
  const t=Math.max(0,Math.min(1,(u-1.34)/5.48))
  const H=d=>mix(line(fit.low,u,d),line(fit.high,u,d),t)
  const f=ridge(u),lip=end(u)
  if(d<2.36)return mix(26.837-u*.058,H(2.36),(d-f)/(2.36-f))
  if(d<5.862)return H(d)
  return mix(H(5.862),mix(A[2],B[2],u/8.27),(d-5.862)/(lip-5.862))
}
const site=(x,d,h=0)=>bay(x,h+surface(x,d),d)

function mainRoof(b){
  const tile=(x,d)=>site(x,d)
  const at=(s,t)=>{
    const u=mix(0,bay.w,s)
    const v=mix(A[0],B[0],s)
    return tile(mix(u,v,t),mix(ridge(u),end(v),t))
  }
  b.grid('hearth',18,19,at,(_,__,p)=>surveyUV(p),.951)
  // Cover the short return at the back and join the actual wall line
  // down the gable on each side. The roofs over the back court stay.
  for(const s of [0,1]){
    b.grid('trim',17,1,(t,v)=>{
      const p=at(s,t)
      const q=lerp(s?[-386.15,26.92,-108.6]:[-394,26.41,-109.9],street(s*street.w,s===1?21.94:21.98,-.017),t)
      return v?p:q
    },null,s?lead:cream)
  }
  b.grid('trim',18,1,(s,v)=>v?at(s,0):lerp([-394,26.41,-109.9],[-386.15,26.92,-108.6],s),null,maroon)
  const peak=t=>at(t,0)
  for(let i=0;i<23;i++){
    const t=i/23
    b.line('trim',peak(t),peak(t+1/23),.097,8,clay)
    b.line('trim',peak(t),peak(t+.0037),.106,8,maroon)
  }
  const lip=(u,y,d)=>street(u*street.w,mix(A[2],B[2],u)+y,mix(.012,-.106,u)+d)
  b.face('trim',lip(0,.017,0),lip(1,.017,0),lip(1,-.086,0),lip(0,-.086,0),lead)
  for(let j=0;j<7;j++){
    const x=(j+.61)/7
    b.rail('trim',Array.from({length:9},(_,k)=>lip(x,-.048-.084*Math.sin(k/8*Math.PI),.018-.085*Math.cos(k/8*Math.PI))),.016,5,lead)
  }
  b.grid('trim',1,9,(s,t)=>lip(s,-.048-.075*Math.sin(t*Math.PI),.018-.08*Math.cos(t*Math.PI)),null,metal)
  for(const d of [-.064,.096])b.line('trim',lip(0,-.047,d),lip(1,-.047,d),.012,6,lead)
}

// Return the measured slopes to the main roof and locate each diagonal
// join by solving both heights at the same point on the city grid.
function intersect(x){
  let a=.24,c=5.986
  for(let i=0;i<17;i++){
    const d=(a+c)*.5
    if(surface(x,d)>angle(x,d))a=d
    else c=d
  }
  return (a+c)*.5
}
function pitched(b){
  const {point}=face47()
  const front=(u,v)=>local(point(u,v,.14))
  const tip=front(528,-311)
  const fin=[[216,-211],[821,-211]]
  const mid=intersect(bridge(1.761))
  const top=d=>bay(bridge(d),angle(bridge(d),d),d)
  for(let i=0;i<2;i++){
    const sub=i?fit.east:fit.west
    const cut=front(...fin[i])
    const lip=d=>(23.873-d*sub[1]-sub[2])/sub[0]
    const join=s=>{
      let d=mid
      for(let j=0;j<3;j++)d=intersect(mix(bridge(d),lip(d),s))
      return d
    }
    const at=(s,t)=>{
      const d=mix(join(s),mix(tip[1],cut[1],s)-.418,t)
      const u=mix(bridge(d),lip(d),s)
      return bay(u,angle(u,d),d)
    }
    // All nine courses traced in V1. The east slope ends at a
    // diagonal. The far side remains hidden in both tower plates.
    if(i){
      const uv=(s,t)=>mossUV(786+(578-161*s)*(1-t),9.5+170*s,6)
      const warm=[1.301,1.257,1.202]
      b.grid('hearth',20,21,at,uv,warm)
      courseEnd(b,at,uv,.954,.999,24,0,.023,warm)
      // 5, 4 and 4 red clips visible in V1 and L29. The folded tip
      // sits above the head of the tile one course below.
      for(const [s,marks]of [[.364,[1364,1433,1499,1569,1635]],
        [.588,[1405,1474,1544,1612]],[.814,[1378,1448,1517,1586]]]){
        for(const x of marks){
          const t=1-(x-1309-4.24*s)/(578-161*s)
          const cleat=(u,z,h)=>{const p=at(u,t+z);p[1]+=h;return p}
          b.grid('trim',1,3,(u,v,_i,j)=>cleat([s-.033,s+.012,s+.012,s+.004][j],
            (u-.5)*.009,[.013,.018,.064,.064][j]),null,clay)
          b.line('trim',cleat(s+.012,-.004,.064),cleat(s+.012,.004,.064),.006,5,maroon)
        }
      }
    }else b.grid('hearth',16,17,at,(s,t,p)=>{
      const [,d]=local(p)
      return [-80-(8.116-d)/1.486,s]
    },[1.625,1.315,1.202])
    const face=(s,h=0)=>bay(mix(tip[0],cut[0],s),mix(tip[2],cut[2],s)+h,mix(tip[1],cut[1],s))
    const shoulder=t=>at(1,t)
    b.grid('trim',18,1,(s,v)=>v?face(s,-.045):at(s,1),null,lead)
    // Counted raised tiles across the pediment in S95.
    for(let j=0;j<14;j++){
      const s=(j+.5)/14,front=face(s,.014)
      b.line('trim',front,at(s,1),.085,9,clay)
      b.line('trim',front,lerp(front,at(s,1),.093),.082,8,maroon)
    }
    if(i){
      // Travelling past the exposed edge, the narrow strip between
      // the rounded covering and the flat tiles stays visible in V1.
      b.grid('hearth',66,3,(s,t)=>{
        const v=s*.81
        const a=lerp(face(v,.021),at(v,1),t)
        a[1]+=.091+.017*Math.sin(s*22*Math.PI)
        return a
      },(s,t)=>augustUV(1264+4*s+28*t,2308+s*133-5*t,8),1.027)
      b.rail('trim',Array.from({length:15},(_,j)=>{
        const p=at(j/16,1)
        p[1]+=.05
        return p
      }),.042,7,metal)
    }
    b.grid('trim',10,1,(s,t)=>face(s,mix(-.134,-.046,t)),null,cream)
    b.line('trim',face(0,-.114),face(1,-.114),.047,7,sand)
    const wall=(t,h)=>{
      const [u,d,y]=local(shoulder(t))
      const x=u+(i?-.066:.066)
      return bay(x,mix(surface(x,d)-.071,y-.022,h),d)
    }
    if(i)b.grid('hearth',18,7,wall,(s,t)=>augustUV(1439-101*s,2551-35*t,12),1.418)
    else b.grid('trim',14,1,wall,null,sand)
    const near=bay(cut[0],surface(cut[0],cut[1]-.327)-.04,cut[1]-.327)
    b.face('trim',wall(1,0),wall(1,1),lerp(face(1,-.069),shoulder(1),.53),near,sand)
    b.face('trim',wall(1,0),wall(1,1),shoulder(1),null,lead)
    b.rail('trim',Array.from({length:17},(_,j)=>at(j/16,0)),.026,6,lead)
    b.rail('trim',Array.from({length:17},(_,j)=>shoulder(j/16)),.024,6,metal)
  }
  for(let i=0;i<19;i++){
    const p=t=>top(mix(mid,tip[1]-.417,t))
    b.line('trim',p(i/19),p((i+1)/19),.087,8,clay)
    b.line('trim',p(i/19),p((i+.071)/19),.091,8,maroon)
  }
}

// V1 sees the return of the small pilaster, the flashing at its
// foot and a separate fan of tiles. These are hidden in the street
// elevation. Keep the shaft parallel to the photographed cornice.
function return47(b){
  const edge=(x,h,d)=>street(x,h,d)
  const width=.321
  const body=(s,t)=>edge(6.071,mix(22.231,23.407,t),-.721-width*s)
  const stone=[1.496,1.407,1.344]
  b.grid('hearth',3,5,body,(s,t)=>augustUV(1299+21*s,2624-78*t,12),stone)
  b.grid('hearth',2,4,(s,t)=>edge(6.071-.162*s,mix(22.257,23.4,t),-.716),
    (s,t)=>augustUV(1297+13*s,2626-76*t,12),stone)
  b.grid('hearth',4,4,(s,t)=>edge(6.128+mix(.391,.024,t),mix(21.937,22.353,t),mix(-.69,-1.052,s)),
    (s,t)=>augustUV(1297+s*28,2654-t*25,12),1.21)
  const cornice=[
    [23.373,.015],[23.41,.049],[23.437,.054],[23.446,.018],[23.467,.019],
    [23.491,.042],[23.531,.04],[23.597,.063],[23.619,.101],[23.656,.101],
    [23.706,.128],[23.737,.148],[23.761,.18],[23.795,.179]]
  function mould(s,j){
    const [h,k]=cornice[j]
    return edge(6.071+k,h,mix(-.721+k,-1.042-k,s))
  }
  const sh=(s,t,_p,i,j)=>j===3||j===9?sand:cream
  b.grid('trim',1,cornice.length-1,(s,t,i,j)=>mould(s,j),null,sh)
  for(const s of [0,1])b.grid('trim',1,cornice.length-1,(u,t,i,j)=>{
    const [x,y,z]=mould(s,j)
    return u?edge(5.877,y,s?-1.039:-.656):[x,y,z]
  },null,sh)
  const seam=s=>street(5.589,24.088,-.987+.087*s)
  const bottom=s=>street(6.259,23.816,mix(-.531,-1.222,s))
  b.face('trim',seam(0),seam(1),bottom(1),bottom(0),maroon)
  for(let j=0;j<4;j++){
    const t=(j+.5)/4
    const a=street(5.719,24.037,mix(-.655,-1.17,t)),c=bottom(t)
    b.line('trim',a,c,.087,9,clay)
    b.line('trim',c,lerp(c,a,.086),.092,9,maroon)
  }
  const d=street(6.132,23.9,-.509),a=street(5.702,24.14,-1.025)
  for(let j=0;j<2;j++){
    const lo=lerp(d,a,j/2),hi=lerp(d,a,(j+1)/2)
    b.line('trim',lo,hi,.094,8,clay)
    b.line('trim',lo,lerp(lo,hi,.123),.1,8,maroon)
  }
}

export function roof47(b){
  mainRoof(b)
  pitched(b)
  return47(b)
  for(let i=0;i<2;i++)lowWindow(b,i)
  sideLights(b)
}

function lowWindow(b,index){
  const [centre,front,r,width,h,lift,slope]=index===0?
    [2.506,2.238,.811,.644,25.591,.199,.362]:[5.481,2.137,.804,.609,25.596,.083,.298]
  // Height samples on the two terraces reveal a peaked and a flatter
  // lid. Solve all six return lines on the host surface independently.
  const value=(s,d)=>h+lift*(1-Math.abs(s))+slope*(front-d)
  const at=(s,d,z=0)=>bay(centre+s*r,value(s,d)+z,d)
  const backs=[]
  for(const j of [-1,0,1]){
    let a=-.252,c=front
    for(let k=0;k<15;k++){
      const d=(a+c)/2
      if(surface(centre+j*r,d)<value(j,d))c=d
      else a=d
    }
    backs.push((a+c)*.5)
  }
  for(const side of [-1,1]){
    const cap=(s,t)=>{
      const d=mix(front+.048,mix(backs[1],backs[1+side],s),t)
      return at(s*side,d)
    }
    b.grid('hearth',5,6,cap,(_,__,p)=>surveyUV(p),1.126)
    b.line('trim',cap(0,0),cap(1,0),.028,6,maroon)
    const back=backs[side+1],w=side*width
    const low=(x,d)=>bay(centre+x,surface(centre+x,d)-.022,d)
    const frontAt=(x,d)=>bay(centre+x,value(x/r,d)-.034,d)
    b.face('trim',frontAt(w,front-.103),frontAt(w,back),low(w,back),low(w,front-.103),cream)
    b.face('trim',at(side,front+.048),at(side,back),frontAt(w,back),frontAt(w,front-.103),maroon)
    b.face('trim',cap(0,0),cap(1,0),frontAt(w,front-.103),frontAt(0,front-.103),lead)
    b.grid('hearth',4,3,(s,t)=>lerp(low(w*s,front-.103),frontAt(w*s,front-.103),t),
      (s,t,p)=>[2+(776+index*263+79.47*w*s)/1536,(833+(26.61-p[1])*75)/1024],1.067)
    b.line('trim',frontAt(w,front-.103),low(w,front-.103),.037,6,lead)
    b.line('trim',cap(1,0),cap(1,1),.019,6,metal)
  }
}

const zinc=shade(0x63676a),brown=shade(0x302e30)
function light(b,p,r,k){
  // The aperture and steel rim sit in the same plane. Keep the IPR
  // reflection on each sheet, including the darker inner roof lights.
  const rect=(l,d,y)=>[p(-l,-d,y),p(l,-d,y),p(l,d,y),p(-l,d,y)]
  const apron=rect(r+.061,k+.071,-.021),rim=rect(r,k,.083),ledge=rect(r-.042,k-.042,.083)
  const glass=rect(r-.077,k-.068,.047)
  for(let i=0;i<4;i++){
    const j=(i+1)%4
    b.face('trim',apron[i],apron[j],rim[j],rim[i],lead)
    b.face('trim',rim[i],rim[j],ledge[j],ledge[i],zinc)
    b.face('trim',ledge[i],ledge[j],glass[j],glass[i],brown)
  }
  b.face('hearth',...glass,1.389,glass.map(surveyUV))
}

function sideLights(b){
  for(const [u,d,k,r]of [[.797,5.944,.86,.361],[7.351,6.118,.788,.413]]){
    light(b,(x,y,h)=>site(u+x,d+y,h),r,k)
  }
}

export function backPitches(b,meshes,owner,id,points){
  const m=meshes.roofs
  const planes=[]
  for(let i=0;i<m.owners.length;i++){
    if(m.owners[i]!==owner||m.superseded?.[i])continue
    const p=points(m,i)
    if(p.some(([x,y,z])=>x< -394.05||x> -378.89||y<20.51||y>27.21||z> -107.2||z< -118.47))continue
    const [a,c,e]=p
    const u=c[0]-a[0],v=c[2]-a[2],r=e[0]-a[0],s=e[2]-a[2],det=u*s-v*r
    if(Math.abs(det)<.018)continue
    if(det>0)p.reverse()
    m.superseded??=new Uint8Array(m.owners.length)
    m.superseded[i]=1
    b.face('hearth',...p,null,1.007,p.map(surveyUV))
    planes.push((x,z,extend=false)=>{
      const l=((x-a[0])*s-(z-a[2])*r)/det
      const h=((z-a[2])*u-(x-a[0])*v)/det
      return !extend&&Math.min(l,h,1-h-l)<-1e-5?-Infinity:a[1]+l*(c[1]-a[1])+h*(e[1]-a[1])
    })
  }
  // Four unobstructed lights, excluding the dark joins against stacks.
  const marks=id===77513?
    [[-391.353,-111.299,.374,.319,.145],[-388.599,-110.891,.409,.33,.151]]:
    [[-384.519,-111.605,.372,.341,.214],[-380.337,-109.871,.433,.358,.214]]
  for(const [x,z,r,t,a]of marks){
    const f=frame([x,z],[x+Math.cos(a),z+Math.sin(a)])
    // Continue the hosting facet across seams under the metal frame.
    const plane=planes.filter(p=>Number.isFinite(p(x,z))).sort((a,b)=>b(x,z)-a(x,z))[0]
    if(!plane)throw Error('Missing inner light '+[x,z])
    light(b,(u,d,h)=>{
      const [X,Z]=f.plan(u,d)
      const y=plane(X,Z,true)
      if(!Number.isFinite(y))throw Error('Roof light left pitch '+[id,X,Z])
      return [X,y+h,Z]
    },r,t)
  }
  return planes.length
}

