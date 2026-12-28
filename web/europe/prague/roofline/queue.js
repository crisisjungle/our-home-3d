// Day-specific street figures for E2 and U0. Yaw and gait are estimates.
// distance = 0 at the matching photographic instant, 6.73 s.
// Coordinates are metres in the city datum, not screen-facing sprites.
import data from './square_cast.json' with {type:'json'}
import seating from '../../tyn/cafe.json' with {type:'json'}

const norm=Math.hypot(.482,.876),c=-.482/norm,s=.876/norm
export const cornerPoint=(u,v)=>[-494.5+c*u+s*v,-134.68+s*u-c*v]
const under=(u,v)=>[-487.83-.988179*u-.1533*v,-118.96-.1533*u+.988179*v]
function loop(site,low,high,mid,r,from,upper){
  const span=high-low,half=span+Math.PI*r,total=half*2
  const start=upper?half+high-from:from-low
  function pos(d){
    const a=d+start,n=Math.floor(a/half),h=a-n*half,sign=n%2===0?1:-1
    const angle=Math.max(0,h-span)/r
    const u=(sign>0?low:high)+sign*(Math.min(h,span)+r*Math.sin(angle))
    const v=mid-sign*r*Math.cos(angle)
    return site(u,v)
  }
  function sample(d){
    const [x,z]=pos(d),[a,b]=pos(d+.006),[e,f]=pos(d-.006)
    const len=Math.hypot(a-e,b-f)
    return {x,z,dx:(a-e)/len,dz:(b-f)/len,metres:d}
  }
  return {sample,total}
}
export const parasol={u:-1.82,v:-.9,angle:-15.08,w:1.801,d:1.709}
export const poles={
  e2:[-496.478,-129.93,2.38,.568,.445],
  u0:[-496.012,-131.026,2.317,.607,.457]
}
// The street photograph does not show the back of the patio. Place
// seats only around the visible front group. Deck height follows each
// table independently. Origins and yaw also drive the seat scans.
export const tables=[
  [-.793,.134,41,21],[-2.318,.139,75,31],
  [-.713,2.176,51,85],[-2.319,2.15,61,11]
]
export const stools=tables.flatMap(([u,v,l,r])=>[[l,-1],[r,1]].map(([id,d])=>{
  const [x,z]=cornerPoint(u,v+d*seating.offsets[id])
  return {kind:1000+id,x,z,yaw:Math.atan2(-s*d,c*d)}
}))
export function crossingVisitors(ground){
  const waiting=stools.map(({x,z,yaw,kind},i)=>({x,z,yaw,kind,stopped:true,
    seated:true,y:ground(x,z),offset:i*.753,scale:1,sceneDate:'u0',room:null,square:null}))
  for(const [day,list]of Object.entries(data)){
    list.forEach(([u,v,h,x,z,kind,angle,colour,scale],i)=>{
      const rain=day==='e2'
      const flash=rain&&i===22
      const person={room:null,square:null,kind,coat:parseInt(colour,16),scale,
        sceneDate:day,read:[u,v,h],offset:i*.471+.254,ink:flash?4.85:rain?1.44:1.689,
        shade:flash?1.267:rain?.864:.971,dye:flash?1:rain?.866:.827,
        trousers:rain&&[1,22,23].includes(i)?.314:rain?.75:.833}
      let line
      if(rain&&i<3)line=loop(cornerPoint,-5.102,1.546,-.319,1.105,[-.493,.225,.873][i],i<2)
      if(!rain&&i===7)line=loop(under,6.682,13.51,2.526,.641,8.318,true)
      if(line){
        const rate=rain?1.053:.941
        waiting.push({...person,line,rate,base:-6.73*rate,amplitude:0,side:0})
      }else waiting.push({...person,x,z,yaw:angle*Math.PI/180,stopped:true})
    })
  }
  return waiting
}
