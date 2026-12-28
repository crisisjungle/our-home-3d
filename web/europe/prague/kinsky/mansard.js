// The hipped roof belongs to the range on Staroměstské náměstí. The
// courtyard wings remain in the IPR city. All lengths below are metres.
import {cross,dist,frame,lerp,mix,unit as norm} from '../vitus/mesh.js'
import {tone} from './mapping.js'

const points=[
  [730.06,22.71,-183.15],[716.40,22.72,-180.04],[715.42,22.72,-179.02],
  [719.60,22.72,-159.56],[725.46,22.72,-139.51],[726.64,22.72,-138.93],
  [737.79,22.72,-144.54],[737.36,24.58,-145.59],[733.13,26.77,-181.67],
  [717.81,26.77,-178.12],[720.68,26.77,-162.37],[727.05,26.77,-141.71],
  [727.05,27.00,-141.71],[736.85,26.77,-146.82],
  [726.95,32.59,-172.72],[732.62,32.67,-152.64],[742.40,26.77,-149.70],
]
const top=[8,9,9,10,11,11,13]
// Measured against eight clear 52 x 56 px K36 samples back-projected
// to the three municipal facets. See kinsky_courses.py.
const tileW=18*.2025,tileH=12*.3633
const sub=(p,q)=>p.map((a,i)=>a-q[i])
const add=(p,q,t=1)=>p.map((a,i)=>a+t*q[i])
const horizontal=([x,,z])=>[x,z]
const up=[0,1,0]
const line=(i,j)=>frame(horizontal(points[i]),horizontal(points[j]))

function matched(entry,i){
  const {position:p,indices}=entry
  return [0,1,2].map(k=>{
    const n=indices[i*3+k]*3
    return points.findIndex(([x,y,z])=>Math.max(Math.abs(x-p[n]),Math.abs(y-p[n+1]),Math.abs(z-p[n+2]))<.027)
  })
}

// Retain the old ownership and height indices. Only the rendered subset
// changes. The two thin triangles close the obsolete 23 cm vertical
// step between the south side roof and the west roof.
export function maskRoofJoints(entry,owner){
  let n=0
  for(let i=0;i<entry.owners.length;i++){
    if(entry.owners[i]!==owner)continue
    const refs=matched(entry,i)
    if(!refs.includes(12)||!refs.includes(11)||!(refs.includes(13)||refs.includes(5)))continue
    const mask=entry.superseded??=new Uint8Array(entry.owners.length)
    mask[i]=1
    n++
  }
  if(n!==2)throw Error('Recheck Kinský south hip '+n)
}

function upper(b,refs,face){
  const verts=refs.map(i=>points[i])
  // Keep each continuous row aligned across a surveyed triangle
  // diagonal. K36 records a 10 x 16 px repeat near the southern hip.
  const sin=refs.includes(13)||(refs.includes(8)&&refs.includes(9))?.621:
    refs.includes(8)?.57:.2079/.3633
  const coords=verts.map(([x,y,z])=>[
    ((x-face.a[0])*face.dx+(z-face.a[1])*face.dz)/tileW,
    (y-26.77)/sin/tileH,
  ])
  b.face('tiles',...verts,null,tone(.891,0,.099),coords)
}

// Rounded overlapping ceramic hip tiles. Two of the rear hips already
// have their original ridgeCaps strip and must not be covered a second time.
function caps(b,a,c,r=.128){
  const axis=norm(sub(c,a))
  const side=norm(cross(up,axis)),rise=norm(cross(axis,side))
  const n=Math.max(1,Math.round(dist(a,c)/.373))
  for(let i=0;i<n;i++){
    const levels=[0,.091,.90,.967,1.014]
    const lift=[.902,1,1.061,1.149,1.142],light=[.431,.914,.972,1.238,.611]
    b.grid('tileEnd',6,4,(s,t,k,j)=>{
      const angle=(s-.5)*Math.PI*1.06
      const radius=r*lift[j]
      const centre=lerp(a,c,(i+levels[j])/n)
      return add(add(centre,rise,radius*Math.cos(angle)-.021),side,radius*Math.sin(angle))
    },null,(s,t,p,k,j)=>light[j]*(.821+.37*Math.sin(s*Math.PI)))
  }
}

// Lower skirting flares out, turns almost vertical beneath a short
// projecting course and terminates at the measured break in pitch.
// Pairs are elevation and normalized travel from eave to undercut.
const profile=[
  [22.775,0],[22.93,.018],[23.076,.078],[23.30,.207],[23.55,.353],
  [23.76,.473],[23.97,.581],[24.17,.653],[24.40,.719],[24.70,.795],
  [25.10,.862],[25.55,.919],[26.08,.966],[26.42,.992],[26.56,1],
]
const lip=[[.006,-.028],[-.119,-.167],[-.167,-.084],[-.12,.03],[-.017,.026],[.018,.042],[.015,.026]]
const setback=[[.16,.405],[.51,.317],[.51,.317],[.577,-.15],[.252,-.682],[.252,-.682],[-.154,-.398]]
const ring=top.map((k,i)=>{
  const f=points[i],t=points[k],[a,c]=lip[i],[v,w]=setback[i]
  const low=[f[0]+a,0,f[2]+c],high=[t[0]+v,0,t[2]+w]
  return profile.map(([y,r])=>{
    const [x,,z]=lerp(low,high,r)
    return [x,y,z]
  })
})

// Intersect a ruled lower roof at a given jamb and world elevation.
export function apron(i,x,y,offset=.018){
  const f=line(i,i+1)
  let j=1
  while(j<profile.length-1&&y>profile[j][0])j++
  const t=Math.min(1,Math.max(0,(y-profile[j-1][0])/(profile[j][0]-profile[j-1][0])))
  const a=lerp(ring[i][j-1],ring[i][j],t),c=lerp(ring[i+1][j-1],ring[i+1][j],t)
  const u=p=>(p[0]-f.a[0])*f.dx+(p[2]-f.a[1])*f.dz
  const d=p=>(p[2]-f.a[1])*f.dx-(p[0]-f.a[0])*f.dz
  return f(x,y,mix(d(a),d(c),(x-u(a))/(u(c)-u(a)))+offset)
}

function lower(b){
  const count=profile.length-1
  for(let i=0;i<6;i++){
    const f=line(i,i+1)
    const point=(s,j)=>lerp(ring[i][j],ring[i+1][j],s)
    const upperA=points[top[i]],upperB=points[top[i+1]]
    const bevel=top[i]===top[i+1]
    // Surface distance, projected perpendicular to each course. The
    // texture never inherits the sideways drift toward a hip.
    const depth=p=>p[2]*f.dx-p[0]*f.dz
    const travel=[0]
    for(let j=1;j<=count;j++){
      const a=point(.5,j-1),c=point(.5,j)
      travel.push(travel.at(-1)+Math.hypot(depth(a)-depth(c),a[1]-c[1]))
    }
    const uv=(p,j)=>[((p[0]-f.a[0])*f.dx+(p[2]-f.a[1])*f.dz)/tileW,travel[j]/tileH]
    const shade=j=>tone(.491-.041*j/count-.336*Math.max(0,(j-8)/6)**2,0,.092)
    b.grid('tiles',bevel?1:12,count-(bevel?1:0),(s,t,k,j)=>point(s,j),
      (s,t,p,k,j)=>uv(p,j),(s,t,p,k,j)=>shade(j))
    if(bevel){
      const a=ring[i][count-1],c=ring[i+1][count-1],p=ring[i][count]
      b.face('tiles',a,c,p,null,shade(count),[uv(a,count-1),uv(c,count-1),uv(p,count)])
    }else{
      const bottom=ring[i][count],end=ring[i+1][count]
      const lo=add(upperA,up,-.092),hi=add(upperB,up,-.092)
      b.face('tiles',bottom,end,hi,lo,tone(.306,0,.044))
      const n=Math.round(dist(upperA,upperB)/.2025)
      b.grid('tiles',4*n,1,(s,t)=>{
        const p=lerp(upperA,upperB,s)
        return add(p,up,(1-t)*(-.093+.024*Math.cos(2*Math.PI*n*s)))
      },(s,t)=>[s*n/18,t*.021],tone(.539,0,.075))
      b.line('metal',lo,hi,.031,5,.684)
    }
    const a=ring[i][0],c=ring[i+1][0]
    b.face('tiles',points[i],points[i+1],c,a,tone(.45,0,.054))
  }
  for(const i of [0,6]){
    // Fold into the unmodified court wings on their real boundary.
    const edge=ring[i],end=points[top[i]]
    const join=y=>i===6?(y<24.58?lerp(points[6],points[7],(y-22.72)/1.86):
      lerp(points[7],end,(y-24.58)/2.19)):lerp(points[0],end,(y-22.71)/4.06)
    b.grid('tiles',1,count,(s,t,k,j)=>lerp(edge[j],join(edge[j][1]),s),
      (s,t)=>[s*.223,t*1.16],tone(.427,0,.12))
    b.face('tiles',edge[count],join(edge[count][1]),end,add(end,up,-.092),tone(.458,0,.074))
  }
  // The lower corners each have two seams that converge at the fold.
  for(const i of [1,2,4,5]){
    const path=ring[i]
    b.rail('tileEnd',path,.078,7,.749)
    for(let j=2;j<path.length;j+=2){
      b.line('tileEnd',path[j],lerp(path[j],path[j-1],.11),.089,7,.846)
    }
  }
}

export function mansard(b,entry,owner){
  const {owners}=entry
  const mask=entry.superseded??=new Uint8Array(owners.length)
  const centre=line(14,15),north=line(9,8),south=line(11,16)
  let base=0,front=0,rear=0
  for(let i=0;i<owners.length;i++){
    if(owners[i]!==owner)continue
    const refs=matched(entry,i)
    if(refs.includes(-1))continue
    mask[i]=1
    if(refs.some(j=>j<8)){
      base++
      continue
    }
    if(refs.includes(16)||refs.every(j=>[8,14,15].includes(j)))rear++
    else front++
    const side=refs.includes(14)&&!refs.includes(15)?north:
      refs.includes(13)&&!refs.includes(14)?south:centre
    upper(b,refs,side)
  }
  if(base!==11||front!==5||rear!==3)throw Error('Recheck Kinský roof registration '+[base,front,rear])
  lower(b)
  for(const [i,j] of [[9,14],[14,15],[11,15]])caps(b,points[i],points[j])
  return {facets:base+front,rear}
}

// Used at the zinc flashing and the two little inspection covers. Keep
// the original 2009 triangulation where the eaves are not exactly level.
const plates=[[11,13,15],[16,15,13],[10,11,15],[9,10,15],[14,9,15],[9,14,8],[14,15,8],[16,8,15]]
const surface=plates.map(([a,c,e])=>{
  const p=points[a],r=sub(points[c],p),s=sub(points[e],p)
  const k=r[0]*s[2]-s[0]*r[2]
  return (x,z)=>{
    const dx=x-p[0],dz=z-p[2]
    const u=(dx*s[2]-dz*s[0])/k,v=(r[0]*dz-r[2]*dx)/k
    if(u<-.0001||v<-.0001||u+v>1.0001)return null
    return p[1]+u*r[1]+v*s[1]
  }
})
export function pitch(x,z){
  for(const plane of surface){
    const y=plane(x,z)
    if(y!==null)return y
  }
  throw Error('Off Kinský mansard '+[x,z])
}
