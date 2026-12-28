import foreshore from './foreshore.json'
import steps from './riverSteps.json'
import {mix} from '../vitus/mesh.js'

const {origin:[X,Z],front,profile}=steps
const [lowest,rise,upstream,downstream,left,right,...widths]=profile
const going=.35,last=15
const polar=(r,t,y)=>[X+r*Math.cos(t),y,Z+r*Math.sin(t)]
const radius=i=>front-i*going
const level=i=>lowest+i*rise
const entry=radius(last+1)
export const riverSeats=widths.flatMap((width,row)=>{
  const index=1+row*5,r=radius(index),half=width/(2*r)
  return [left,right].map(angle=>({
    angle,width,index,from:angle-half,to:angle+half,
    point:(u,v=0,h=0)=>polar(r-v,angle+u/(r-v),level(index)+h)
  }))
})
const courses=Array.from({length:last+1},(_,i)=>riverSeats.filter(s=>s.index<=i&&i<s.index+3))
const slot=(i,t)=>courses[i]?.find(s=>s.from<t&&t<s.to)
const top=(i,t)=>level(slot(i,t)?.index??i)
const clamp=q=>Math.max(0,Math.min(1,q))
const weight=q=>clamp(q)*clamp(q)*(3-2*clamp(q))

// The laser terrain predates reconstruction. Blend only the slope alongside
// the stairs. The first and last courses close the rounded ends of the cut.
const waterline=t=>{
  const edge=foreshore.water
  if(t>=edge[0][1])return edge[0][0]
  for(let i=1;i<edge.length;i++){
    const [v,a]=edge[i-1],[w,c]=edge[i]
    if(t>=c)return mix(v,w,(a-t)/(a-c))
  }
  return edge.at(-1)[0]
}
function shore(r,t){
  const wet=waterline(t)
  return .04+.445*(wet-r)/(wet-28.615)
}
export function embankment(x,z,y){
  if(x< -30||x> -13||z< -276||z> -253)return y
  const dx=x-X,dz=z-Z,t=Math.atan2(dz,dx),r=Math.hypot(dx,dz)
  const offset=Math.max(0,t-downstream,upstream-t)*r
  const w=weight((2.64-offset)/1.99)*weight((r-entry+1.684)/1.214)*weight((front+2.2-r)/1.575)
  const shoreMask=r>front-.386?
    weight((2.81-offset)/2.312)*weight((r-front+.386)/.574)*weight((x+13)*.853)*weight((z+276)*.4)*weight((-253-z)*.5):0
  if(!w&&!shoreMask)return y
  const roughen=.044*Math.cos(t*207+r*9.1)*Math.cos(t*165-r*4.13)
  const y0=level(last)
  const bank=r<entry+.464?y0:y0-(r-entry-.464)*(rise/going)
  const toe=.641-(r-front)*.19
  const above=mix(y,Math.max(toe,bank-.253*weight((r-entry-.411)/.947)+roughen*weight((r-entry-.449)/.75)),w)
  return mix(above,shore(r,t),shoreMask)
}
export function stairHeight(x,z){
  if(x< -27||x> -16||z< -272||z> -259)return
  const dx=x-X,dz=z-Z,t=Math.atan2(dz,dx),r=Math.hypot(dx,dz)
  if(t<upstream||t>downstream||r>front||r<entry)return
  const i=Math.min(last,Math.floor((front-r)/going))
  return top(i,t)
}
// The high vertical back panels are too tall to walk straight over.
export function seatBack(x,z,pad=.14){
  if(x< -27||x> -16||z< -272||z> -259)return false
  const dx=x-X,dz=z-Z,t=Math.atan2(dz,dx),r=Math.hypot(dx,dz)
  return riverSeats.some(s=>{
    const v=radius(s.index)-r
    if(v<going-pad||v>3*going+pad)return false
    const u=r*Math.abs(t-s.angle),half=(s.to-s.from)*r*.5
    return u<half+pad&&(v>3*going-pad||u>half-pad)
  })
}

export const stairCut=`
  vec2 shore=p-vec2(${X},${Z});
  float rStep=length(shore);
  float turn=atan(shore.y,shore.x);
  float arcGap=max(turn-${downstream},${upstream}-turn)*rStep;
  if(arcGap<-.00021 && rStep<${front}-.001 && rStep>${entry}+.001)discard;
`
const granite=[.413,.402,.393],wood=[.244,.10,.039],sole=[.154,.143,.129]
const span=(a,c,n)=>Array.from({length:n+1},(_,k)=>mix(a,c,k/n))
function run(b,kind,a,c,r,h,inner,back,tint){
  const n=Math.max(2,Math.ceil(r*(c-a)/.186))
  const sand=kind==='parkGranite'
  const front=back<h
  const u=(c-a)*r
  // Use identical samples along matching arcs, including the backs of seats.
  b.grid(kind,n,1,(s,v)=>polar(mix(inner,r,v),mix(a,c,s),mix(back,h,v)),
    (s,v)=>[sand?u*Math.min(s,1-s):u*s,front?(v-1)*(h-back):v*(r-inner)],tint)
}

export function riverStair(b){
  // Lay actual courses and cut out three treads under each inset seat.
  // A deep face across the back of the recess replaces three small risers.
  for(let i=0;i<=last;i++){
    const r=radius(i),y=level(i),q=radius(i+1)
    const cut=[...new Set([upstream,downstream,...courses[i],...(courses[i-1]||[])].flatMap(v=>typeof v==='number'?[v]:[v.from,v.to]))].sort((a,b)=>a-b)
    for(let j=1;j<cut.length;j++){
      const a=cut[j-1],c=cut[j],t=(a+c)*.5
      if(slot(i,t))continue
      const h=i?top(i-1,t):y-rise
      const count=slot(i-1,t)?1:Math.max(1,Math.round((c-a)*r/1.687))
      const parts=span(a,c,count)
      for(let k=0;k<count;k++){
        const w=parts[k],e=parts[k+1]
        run(b,'parkGranite',w,e,r,y,q,y,granite)
        run(b,'parkGranite',w,e,r,y,r,h,granite)
        if(!i)run(b,'parkGranite',w,e,r-.043,h,r-.043,h-.675,sole)
      }
    }
    for(const s of courses[i]){
      if(i===s.index)continue
      for(const t of [s.from,s.to])
        b.face('solid',polar(q,t,y),polar(r,t,y),polar(r,t,level(s.index)),polar(q,t,level(s.index)),[.19,.196,.226])
    }
    for(const t of [upstream,downstream])b.face('solid',
      polar(r,t,y),polar(q,t,y),polar(q,t,y-.521),polar(r,t,y-.521),[.227,.211,.194])
  }
  // Closures along the promenade and granite plinth.
  run(b,'parkGranite',upstream,downstream,entry,level(last),entry,level(last)-.243,granite)
  run(b,'parkGranite',upstream,downstream,front,lowest-rise,front-.043,lowest-rise,sole)
  for(const s of riverSeats){
    const r=radius(s.index),y=level(s.index),a=s.from,c=s.to
    const face=(r,h,ri,h0)=>run(b,'stairOak',a,c,r,h,ri,h0,wood)
    face(r,y,r,y-rise)
    const count=7
    for(let k=0;k<count;k++){
      const outer=r-3*going*k/count,inner=outer-3*going/count
      face(outer,y,inner,y)
    }
  }
}

// The edge of the irregular old foundation is clearest in TaK 07.
// Keep it distinct from the tooled, concentric new granite above it.
const shoreRocks=[]
export function beachTop(x,z){
  if(x< -26||x> -13||z< -271||z> -255)return -Infinity
  let h=-Infinity
  for(const [px,pz,r,y]of shoreRocks){
    if((x-px)**2+(z-pz)**2<r*r)h=Math.max(h,y)
  }
  return h
}
export function riverStones(b,height){
  shoreRocks.length=0
  const colors=[[.353,.321,.274],[.249,.235,.212],[.314,.279,.231],
    [.148,.134,.109],[.389,.358,.3],[.271,.229,.183]]
  let seed=14322
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  function stone(r,t,width,tall,roll,color,fixed=false){
    const [x,,z]=polar(r,t,0)
    const base=height(x,z)
    if(!Number.isFinite(base))return
    const top=fixed?.712+rnd()*.021:base+tall*.784
    const h=fixed?.36:base-Math.max(.094,tall*.41)
    const c=Math.cos(roll),s=Math.sin(roll)
    const depth=width*(fixed?.752:.615+.382*rnd())
    const skew=fixed?.012:tall*.313
    const shape=[[-.48,-.31],[-.311,-.503],[.423,-.484],[.505,-.216],[.484,.362],[.278,.5],[-.413,.458],[-.5,.236]]
    const dx=(rnd()-.5)*skew,dz=(rnd()-.5)*skew
    const corners=shape.map(([u,v])=>{
      const l=width*(u+(rnd()-.5)*.086)
      const w=depth*(v+(rnd()-.5)*.086)
      const place=(m,y,p)=>[x+m*(s*l+c*w)+p*dx,y,z+m*(-c*l+s*w)+p*dz]
      const a=place(1,h,0),e=place(1,top-tall*(.147+.264*rnd()),.423)
      const d=place(.856-rnd()*.16,top-skew*rnd(),1)
      return [a,e,d]
    })
    const center=[x+dx,top+.007,z+dz]
    for(let i=0;i<corners.length;i++){
      const [a,c,d]=corners[i],[v,w,t]=corners[(i+1)%corners.length]
      b.face('foreshore',a,v,w,c,color)
      b.face('foreshore',c,w,t,d,color)
      b.face('foreshore',d,t,center,null,color)
    }
    shoreRocks.push([x,z,.438*width,center[1]])
  }
  let t=upstream
  while(t<downstream){
    const r=front+.158
    const w=.416+rnd()*.357
    const dt=Math.min(w/r,downstream-t)
    stone(r,t+dt/2,dt*r*1.051,.235,t+dt/2,colors[Math.floor(3*rnd())],true)
    t+=dt
  }
  for(const [i,[r,a,,width,h,turn]]of foreshore.blocks.entries()){
    stone(r,a,width,h,turn*2*Math.PI,colors[[3,1,2,3,5,1,2,3,3,4,4,1,2,4,2,3,1,4,5,2][i]])
  }
}
