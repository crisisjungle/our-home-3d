import {frame,lerp,mix} from '../vitus/mesh.js'
import {axes,ash,plaster} from './skin.js'

// Outer cap of the wall. The 2024 breaklines run inside the plaster.
// Check the four bends against the 2023 surface and April orthophoto.
export const parapet=[[-91.35,-136.50],[-73.963,-147.724],[-57.065,-161.476],[-49.81,-174.6],[-45.419,-182.396]]
const height=[4.609,4.648,4.539,4.577,4.571]
// The apron photo and the April cap shadows place the blocks at
// irregular intervals. Their lengths use the two panorama bearings.
const plinths=[[1.923,10.941,20.033],[9.927,20.938],[9.897],[3.739]]
const levels=[
  [[0,3.843],[.084,3.776],[.234,3.528],[.675,3.526],[1,3.706]],
  [[0,3.706],[.262,3.843],[.728,3.847],[.903,3.977],[1,3.988]],
  [[0,3.988],[.48,3.974],[.794,3.547],[1,3.524]],
  [[0,3.524],[.622,3.525],[1,3.515]]
]
const fronts=[axes.R1.a,axes.R2.a,axes.R3.a,axes.R4.a,axes.R4.b]
const rims=parapet.slice(1).map((p,i)=>frame(parapet[i],p))
const lengths=[0]
for(const r of rims)lengths.push(lengths.at(-1)+r.w)
export const reaches=rims.map((r,i)=>{
  const a=parapet[i],c=parapet[i+1],f=axes['R'+(i+1)]
  const points=[fronts[i],fronts[i+1],c,a]
  const range=points[0].map((v,k)=>points.map(p=>p[k]))
  const seg=points.map((p,k)=>frame(p,points[(k+1)%4]))
  const section=levels[i].map(([t,y])=>{
    const [x,z]=lerp(fronts[i],fronts[i+1],t)
    const [u,v]=lerp(a,c,t)
    return [[x,y,z],[u,y,v]]
  })
  const level=u=>mix(height[i],height[i+1],u/r.w)
  const n=Math.round(r.w/1.037),span=r.w/n
  const cap=u=>level(Math.max(0,Math.min(n-1,Math.floor(u/span)))*span)
  const top=(u,pad=0)=>{
    const pier=plinths[i].find(x=>Math.abs(x-u)<.654+pad)
    return pier!=null?level(pier)+.302:Math.max(cap(u-pad),cap(u+pad))
  }
  return {f,r,section,points,seg,level,top,n,left:Math.min(...range[0]),right:Math.max(...range[0]),
    north:Math.min(...range[1]),south:Math.max(...range[1]),start:lengths[i],i}
})
function side(f,x,z){return (z-f.a[1])*f.dx-(x-f.a[0])*f.dz}
function heightOn(p,q,[g,,h],x,z){
  const [a,b,c]=p,[d,e,f]=q
  const val=((x-a)*(h-c)-(z-c)*(g-a))/((d-a)*(h-c)-(f-c)*(g-a))
  return mix(b,e,Math.max(0,Math.min(1,val)))
}

export function quayPoint(x,z,margin=0){
  if(x< -95.55||x> -44.91||z< -186.18||z> -136.02)return null
  for(const r of reaches){
    if(x<r.left-margin||x>r.right+margin||z<r.north-margin||z>r.south+margin)continue
    if(r.seg.some(f=>side(f,x,z)<-margin-1e-6))continue
    const {section:q}=r
    for(let i=1;i<q.length;i++){
      const [a,b]=q[i-1],[d,c]=q[i]
      if(i<q.length-1&&(x-d[0])*(c[2]-d[2])-(z-d[2])*(c[0]-d[0])>1e-7)continue
      // Split the quadrangle along the same diagonal used by b.face.
      const cross=(x-a[0])*(c[2]-a[2])-(z-a[2])*(c[0]-a[0])
      const y=cross>0?heightOn(d,a,c,x,z):heightOn(a,c,b,x,z)
      return {y,wall:-side(r.r,x,z),along:r.start+(x-r.r.a[0])*r.r.dx+(z-r.r.a[1])*r.r.dz,r}
    }
  }
  return null
}
export const bottom=(x,z)=>quayPoint(x,z,.36)?.y??3.541

const num=n=>n.toFixed(7)
export function quayCut(){
  const area=({seg})=>seg.map(f=>'dot(P-vec2('+f.a.map(num).join(',')+'),vec2('+[-f.dz,f.dx].map(num).join(',')+'))').reduce((a,b)=>'min('+a+','+b+')')
  const distance=reaches.map(area).reduce((a,b)=>'max('+a+','+b+')')
  return 'if(all(lessThan(abs(P-vec2(-70.,-161.)),vec2(26.,26.)))&&'+distance+'>.0007)discard;'
}
export function promenade(b){
  for(const {f,r,section:q,i,n,level}of reaches){
    const flag=pts=>b.face(i===3?'service':'stone',...pts,1,
      pts.map(p=>[p[0]*.854-p[2]*.521,p[2]*.854+p[0]*.521]))
    for(let j=1;j<q.length;j++)flag([q[j-1][0],q[j-1][1],q[j][1],q[j][0]])
    if(i===0)b.face('solid',q[0][0],q[0][1],q[0][1].map((v,k)=>k===1?2.941:v),f(0,2.94),ash)
    if(i===3)b.face('solid',q.at(-1)[0],q.at(-1)[1],r(r.w,2.794),f(f.w,2.794),ash)
    // Brick parapet and two-sided ashlar fascia. A single local grid
    // drives the ledge, visible coping joints and the no-step strip.
    const length=r.w
    const at=(u,offset,d)=>r(u,level(u)+offset,d)
    b.face('brick',at(-.031,-1.55,-.52),at(length+.031,-1.55,-.52),at(length+.031,-.111,-.52),at(-.031,-.111,-.52),1,
      [[0,0],[length,0],[length,1.439],[0,1.439]])
    b.face('bank',at(-.04,-2.89,-.067),at(length+.04,-2.89,-.067),at(length+.04,-.119,-.067),at(-.04,-.119,-.067),1,
      [[0,0],[length,0],[length,2.771],[0,2.771]])
    for(let j=0;j<n;j++){
      const a=length*j/n,c=length*(j+1)/n-.005,tint=j%3===1?[.489,.416,.343]:[.528,.464,.381]
      const low=level(a)-.133,hi=level(a)
      b.prism('solid',r,a,c,low,hi,-.584,.012,tint)
      b.prism('solid',r,a,c,low-.018,low,-.535,-.022,ash)
    }
    for(const u of plinths[i]){
      const top=level(u)
      b.prism('solid',r,u-.607,u+.607,top-.18,top+.195,-.545,-.029,[.339,.085,.031])
      b.face('brick',at(u-.607,-.171,-.547),at(u+.607,-.171,-.547),at(u+.607,.196,-.547),at(u-.607,.196,-.547),1,
        [[u-.607,1.379],[u+.607,1.379],[u+.607,1.746],[u-.607,1.746]])
      b.prism('solid',r,u-.654,u+.654,top+.19,top+.302,-.612,.016,plaster)
    }
    for(const x of [0,r.w]){
      b.prism('solid',r,x-.088,x+.088,1.857,level(x)-.124,-.548,-.084,ash)
      b.prism('solid',r,x-.105,x+.105,level(x)-.133,level(x)+.006,-.614,.019,plaster)
    }
  }
}
