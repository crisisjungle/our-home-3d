// Profiles pass through the observed ring at the foot of the dome and
// the inner rim of its lantern. The outer and inner shells are separate.
// Photo coordinates refer to 960 px wide images, as in ceilings.py.
import { PI, TAU, tex } from './stonework.js'

const roofs={
  glory:{
    crop:[209,228,742,762],centre:[475,494],crown:[475.36,494.17],
    radius:9.13,rz:9.13,base:36.38,top:48.75,eye:2.08,
    foot:[250,249,248,248,247,247,247,248],throat:42.5,
    // Intrados, recessed gold frame and the dove above the opening.
    finish:[[48.799,2.108,41.6],[48.87,2.035,40.6],[49.014,2.037,39.9],
      [49.128,1.985,38.8],[49.306,2.011,38.3],[49.327,1.937,37.6],
      [49.582,1.927,36.9],[50.003,1.822,35.2],[50.119,1.846,34.6],
      [50.212,1.741,33.6],[51.461,1.738,32.7],[51.628,1.676,31.4],
      [53.447,1.674,30.1],[54.136,1.612,29.2],[54.389,1.514,28.6],
      [54.679,1.453,27.4],[55.163,1.051,20.9],[55.492,.63,12.72]],
  },
  mariani:{
    crop:[49,43,913,907],centre:[480,477],crown:[482.94,475.14],
    radius:7.36,rz:7.36,base:19.33,top:27.74,eye:1.96,
    foot:[402,402,400,401,404,402,394,397],throat:71.4,
    // Dark ring at the inside of the dedication, then the gilt surround
    // and the small painting of the Virgin and Child.
    finish:[[27.862,1.911,69.4],[27.897,1.866,68.4],[28.009,1.862,66.7],
      [28.027,1.814,66.2],[28.283,1.79,65.3],[28.487,1.671,63.4],
      [28.544,1.639,61.8],[28.604,1.67,60.1],[28.67,1.588,59.2],
      [28.871,1.576,58.1],[29.262,1.567,56.4],[29.718,1.525,54.7],
      [29.861,1.399,51.2],[29.937,1.384,50.39],[30.242,1.349,47.6],
      [30.668,1.247,45.6],[31.137,1.16,42.45],[31.257,1.17,41.04],
      [31.418,1.119,38.5],[31.581,1.034,35.6],[31.691,.975,33.6],
      [31.812,.874,29.9],[31.974,.42,15.5]],
  },
  stucco:{
    crop:[171,53,759,603],centre:[463,329],crown:[462.81,329.39],
    radius:7.55,rz:7.81,base:25.54,top:35.71,eye:1.55,
    foot:[260,274,286,282,263,276,278,269],throat:38,
    // Slightly oval springing. The collar becomes circular as it rises.
    finish:[[35.747,1.543,37.8],[35.809,1.492,36.3],[35.929,1.48,36.04],
      [35.984,1.514,35.7],[36.127,1.468,35.08],[36.287,1.431,34.48],
      [37.278,1.426,33.7],[38.273,1.418,32.8],[39.818,1.411,31.32],
      [40.164,1.34,29.15],[40.513,1.282,27.02],[40.847,.823,16.7]],
  },
}
const mix=(a,b,t)=>a+(b-a)*t
const around=(array,i,t)=>mix(array[i],array[(i+1)%8],t)
const intervals=[0,.132,.216,.287,.309,.336,.346,.395,.4,.427,.438,.462,.5]
const rib=[0,.021,0,0,.067,.072,.164,.163,.082,.072,.152,.152,.117]
const half=PI/8

function arc(name){
  // One eighth from arris to arris. A duplicate endpoint closes every
  // patch. Both sides of a rib have the same measured pigment and depth.
  const t=name==='glory'?Array.from({length:7},(_,i)=>i/12):intervals
  const level=(u,j)=>[u,name==='glory'?0:rib[j]]
  const one=t.map(level)
  return one.slice(1).reverse().map(([u,d])=>[-u,d]).concat(one)
}
function raised(name){
  // The stars and inscription surround the oculus, inside the ribs.
  if(name==='mariani'){
    return [[78.2,.057],[82.1,.063],[92.7,.044],[95.7,.091],[99.7,.103],
      [101.2,.142],[106.3,.042],[110.4,.169],[113.8,.079],[121,0]]
  }
  if(name==='stucco')return [[41,.099],[48,.035],[54.7,.091],[66.1,.126],[68.1,.147],[77,.046],[83,.013],[86,0]]
  return [[43,.069],[46.1,.149],[47.8,.064],[51.3,.12],[55.1,.144],[58.6,.053],[61.2,.128],
    [63.8,.206],[67,.183],[72,.089],[78,.055],[82,0]]
}
const detail=Object.fromEntries(Object.keys(roofs).map(k=>[k,raised(k)]))
function offsets(name,d){
  const {throat}=roofs[name]
  let old=throat,h=0
  for(const [p,q]of detail[name]){
    if(d<=p)return mix(h,q,(d-old)/(p-old))
    old=p;h=q
  }
  return 0
}
export function romanCeiling(b,cx,name){
  const {radius,rz,base,top,eye,foot,throat,finish,crop,centre,crown}=roofs[name]
  const [l,u,r,v]=crop
  const color=tex(name,0xffffff,null,name==='stucco'?1.206:1)
  const point=(x,y,z,px,py)=>[[cx+x,y,z],[(px-l)/(r-l),(v-py)/(v-u)]]
  const polar=(a,y,rx,rz,q,f=0)=>{
    const c=Math.cos(a),s=Math.sin(a)
    return point(rx*c,y,rz*s,mix(crown[0],centre[0],f)+q*s,mix(crown[1],centre[1],f)+q*c)
  }
  const eyeHeight=1.63
  const factor=(y,h)=>(h/(y-eyeHeight)-eye/(top-eyeHeight))/(radius/(base-eyeHeight)-eye/(top-eyeHeight))
  const angle=Math.acos(eye/radius)
  const dome=(i,d,t)=>{
    const [g,depth]=d
    const a=(i+g)*PI/4
    const h=base+(top-base)*Math.sin(t*angle)/Math.sin(angle)
    const dist=radius*Math.cos(t*angle),f=factor(h,dist)
    let x=dist,z=dist+(rz-radius)*f
    let e=around(foot,g<0?(i+7)%8:i,g<0?1+g:g)
    if(name==='mariani'){
      // The flats of the octagonal springing run into a round aperture.
      // The projecting, stepped fascia covers the ends of the eight ribs.
      const extension=1/Math.cos(g*PI/4)-1
      x=z=dist*(1+extension*f)
      e*=1+Math.min(extension,.029)
    }
    const distance=mix(throat,e,f)
    const relief=depth*Math.min(1,Math.max(0,(distance-(name==='mariani'?109:78))*.09))+
      offsets(name,distance)
    return polar(a,h-relief*Math.sin(t*angle),x-relief*Math.cos(t*angle),
      z-relief*Math.cos(t*angle),distance,f)
  }
  const segment=arc(name)
  const ring=profile=>segment.map(([q])=>polar((profile.i+q)*PI/4,profile.h,profile.r,profile.r,profile.src))
  const join=(lower,upper)=>{
    for(let j=0;j<lower.length-1;j++){
      const q=[lower[j],lower[j+1],upper[j+1],upper[j]]
      b.surface(q.map(p=>p[0]),color,q.map(p=>p[1]))
    }
  }
  const steps=[0,.022,.048,.079,.116,.166,.225,.296,.368,.444,.52,.586,.638,.691,
    .732,.772,.796,.816,.836,.853,.867,.882,.896,.911,.928,.943,.959,.973,.985,.994,1]
  for(let i=0;i<8;i++){
    let previous
    for(const t of steps){
      const row=segment.map(d=>dome(i,d,t))
      if(previous)join(previous,row)
      previous=row
    }
    for(const [h,r,src]of finish){
      const row=ring({i,h,r,src})
      join(previous,row);previous=row
    }
    const tip=point(0,finish.at(-1)[0]+.047,0,...crown)
    for(let j=1;j<previous.length;j++){
      const tri=[previous[j-1],previous[j],tip]
      b.surface(tri.map(p=>p[0]),color,tri.map(p=>p[1]))
    }
  }
}
