// IPR eave line of the projecting west range, in metres. The front
// changes direction 19.904 m from the northern end. Both returns start
// with a short chamfer, so offset edges must meet at a mitre.
import {frame,mix} from '../vitus/mesh.js'
import {cuts,atlas,reliefs} from './images.js'
import heights from './relief.bin'

export const unit=x=>Math.max(0,Math.min(1,x))
export const N=[730.06,-183.15], A=[716.40,-180.04], B=[715.42,-179.02]
export const C=[719.60,-159.56], D=[725.46,-139.51], E=[726.64,-138.93], S=[737.79,-144.54]
const chain=[N,A,B,C,D,E,S]
const segments=chain.slice(1).map((p,i)=>frame(chain[i],p))
const corners=chain.map((p,i)=>{
  const {dx:a,dz:b}=segments[Math.max(0,i-1)]
  const {dx:c,dz:d}=segments[Math.min(i,segments.length-1)]
  const q=1/(1+a*c+b*d)
  return [-(b+d)*q,(a+c)*q]
})
function pair(i){
  const first=segments[i],second=segments[i+1]
  function point(u,y,d=0){
    const right=u>first.w
    const f=right?second:first,p=right?u-first.w:u
    if(!d)return f(p,y)
    const j=right?i+1:i,v=p/f.w
    const [x,,z]=f(p,y)
    return [x+d*mix(corners[j][0],corners[j+1][0],v),y,z+d*mix(corners[j][1],corners[j+1][1],v)]
  }
  return Object.assign(point,{w:first.w+second.w,turn:first.w,first,second})
}
export const west=pair(2),north=pair(0),south=pair(4)
// The 2009 shell extruded the roof drip line down to the street. A fit
// through 2023 I3S masonry at 8–22 m puts the reveals well behind that
// line. Keep the eave reference for the measured attic, figures and the
// ownership query. Only the rendered walls and balcony move inwards.
// Each pair is the wall datum at the ends of one run before the 12 cm
// mean plaster and reveal relief. See kinsky_roof.py for the fit.
const back=[[-.945,-1.036],[-1.25,-1.25],[-.997,-1.077],[-1.077,-1.255],[-1.603,-1.603],[-1.329,-1.073]]
const inset=chain.map((p,i)=>{
  if(i===0||i===segments.length){
    const f=segments[i?i-1:0],d=i?back[i-1][1]:back[0][0]
    return [-d*f.dz,d*f.dx]
  }
  const a=segments[i-1],b=segments[i]
  const da=back[i-1][1],db=back[i][0]
  const r=(db-da*(a.dx*b.dx+a.dz*b.dz))/(b.dx*a.dz-b.dz*a.dx)
  return [r*a.dx-da*a.dz,r*a.dz+da*a.dx]
})

function masonryLine(i){
  const f=segments[i]
  const ends=[i,i+1].map(j=>inset[j][0]*f.dx+inset[j][1]*f.dz)
  // Ease the mitre into the unpierced corners. Preserve the surveyed
  // centres of the thirteen openings, rather than scaling the whole run.
  const w=Math.min(f.w,2.195)
  return (u,y,d=0)=>{
    const a=unit(1-u/w),b=unit(1-(f.w-u)/w)
    const point=f(u+ends[0]*a+ends[1]*b,y,mix(...back[i],u/f.w)+d)
    for(const [j,k] of [[i,a],[i+1,b]]){
      point[0]+=d*k*(corners[j][0]+f.dz)
      point[2]+=d*k*(corners[j][1]-f.dx)
    }
    return point
  }
}
function wallPair(i,eave){
  const a=masonryLine(i),b=masonryLine(i+1)
  const point=(u,y,d=0)=>u>eave.turn?b(u-eave.turn,y,d):a(u,y,d)
  return Object.assign(point,{w:eave.w,turn:eave.turn,eave})
}
export const frontWall=wallPair(2,west),northWall=wallPair(0,north),southWall=wallPair(4,south)

// The survey also contains a two-triangle *horizontal floor* under
// the south return. Once the old wall is hidden, this red roof sample
// would cover the municipal paving at 7.06 m. Keep the collision index.
export function maskOldBase(entry,owner){
  const {position:p,indices,owners}=entry
  let n=0
  const mask=entry.superseded??=new Uint8Array(owners.length)
  for(let i=0;i<owners.length;i++){
    if(owners[i]!==owner)continue
    if([0,1,2].every(k=>{
      const j=indices[i*3+k]*3
      return Math.abs(p[j+1]-7.06)<.009&&p[j]>726.57&&p[j]<737.87&&p[j+2]> -146.88&&p[j+2]< -138.87
    })){
      mask[i]=1
      n++
    }
  }
  if(n!==2)throw Error('Recheck Kinský south pavement '+n)
}

export function maskOldJoint(entry,owner){
  const {position:p,indices,owners}=entry
  let n=0
  for(let i=0;i<owners.length;i++){
    if(owners[i]!==owner)continue
    const pts=[0,1,2].map(k=>indices[i*3+k]*3)
    const base=pts.every(j=>p[j+1]<=7.07&&p[j]>726.57&&p[j]<727.11&&p[j+2]> -141.79&&p[j+2]< -138.87)
    // The projection used to lap a metre onto house 79642, covering
    // its north niche with a thin piece of the palace image.
    const returnWall=pts.every(j=>Math.hypot(p[j]-737.35,p[j+2]+145.60)<.037||
      Math.hypot(p[j]-737.80,p[j+2]+144.55)<.037)
    if(!base&&!returnWall)continue
    const mask=entry.superseded??=new Uint8Array(owners.length)
    mask[i]=1
    n++
  }
  if(n!==4)throw Error('Recheck Kinský junction '+n)
}

export function maskOldWalls(entry,owner){
  const {position:p,indices,owners}=entry
  let n=0
  const mask=entry.superseded??=new Uint8Array(owners.length)
  for(let i=0;i<owners.length;i++){
    if(owners[i]!==owner)continue
    const ends=[0,1,2].map(k=>{
      const a=indices[i*3+k]*3
      return chain.findIndex(([x,z])=>Math.max(Math.abs(p[a]-x),Math.abs(p[a+2]-z))<.033)
    })
    if(ends.includes(-1)||Math.max(...ends)-Math.min(...ends)!==1)continue
    mask[i]=1
    n++
  }
  if(n!==13)throw Error('Recheck Kinský west wall survey '+n)
  return n
}
export const bays=[3.12,5.96,9.20,11.70,14.23,17.72,20.36,23.03,26.53,29.02,31.51,34.75,37.52]
export const portals=[11.70,29.02]

// Same metric coordinate as kinsky_match.xyz. Use the straight (unmitred)
// normal for independent structures such as the pediment and attic.
export const along=(u,y,d=0)=>u<west.turn?west.first(u,y,d):west.second(u-west.turn,y,d)
export function unproject(x,z){
  const u=x-C[0],v=z-C[1]
  const f=u*west.first.dx+v*west.first.dz<0?west.first:west.second
  return [west.turn+u*f.dx+v*f.dz,-u*f.dz+v*f.dx]
}

// Vertex channels hold surface shading, glass and warm light separately.
// The gallery's evening photograph shows a dark roof and plinth behind
// the otherwise brightly lit white order.
export const tone=(value=1,glass=0,light=.81)=>[value,glass,light]
export function uv(name,s,t){
  const [x,y,w,h]=cuts[name]
  return [(x+.5+s*(w-1))/atlas[0],1-(y+.5+t*(h-1))/atlas[1]]
}
export const patch=(name,mirror=false)=>(s,t)=>uv(name,mirror?1-s:s,1-t)
export function displacement(name,s,t){
  const [offset,n,m]=reliefs[name]
  const x=unit(s)*n,y=unit(t)*m
  const i=Math.min(Math.floor(x),n-1),j=Math.min(Math.floor(y),m-1)
  const a=offset+j*(n+1)+i
  return mix(mix(heights[a],heights[a+1],x-i),mix(heights[a+n+1],heights[a+n+2],x-i),y-j)/255
}
export function interp(path,q){
  let i=1
  while(i<path.length-1&&path[i][0]<q)i++
  const [a,u]=path[i-1],[b,v]=path[i]
  return mix(u,v,unit((q-a)/(b-a)))
}
