import {mix,lerp} from '../vitus/mesh.js'
import {axes,local,uv,tiles,clay,sill,lead,timber,shadow,iron} from './skin.js'

// Cihelná, court side. Course distances in the rectified photograph,
// before correcting for the window and letter occlusions. The strips
// have 15 mm samples in U. Stop at the last visible roll.
const centres=[
  8,22,36,50,64,77,90,104,117,130,144,157,170,184,198,211,226,
  239,252,266,279,292,306,319,333,346,360,373,386,399,
  458,470,483,496,509,523,536,550,563,577,590,603,617,630,643,657,670,683,
  697,711,724,737,749,809,820,833,846,860,873,886,899,912,925,940,952,966,979,992,1005
].map(n=>.015*n)
// (Y, setback). Fit both views together by minimizing the transverse
// drift of the roll crests across the camber. 2009 ends remain fixed.
const profile=[
  [9.458,0],[9.695,-.2482],[9.92,-.5044],[10.22,-.8399],
  [10.41,-1.0116],[10.62,-1.1505],[10.82,-1.2509],[11.07,-1.3633],
  [11.31,-1.4706],[11.55,-1.5912],[11.777,-1.7077]
]
const indices=profile.slice(1).map(([,z],i)=>i)
const f=axes.Q2
const read=(y,k)=>{
  const i=indices.find(i=>y<=profile[i+1][0])??indices.at(-1)
  const [l,u]=[profile[i],profile[i+1]]
  return mix(l[k],u[k],(y-l[0])/(u[0]-l[0]))
}
const at=(u,h,d=0)=>{
  const z=read(h,1)
  const angle=Math.atan2(read(h-.022,1)-read(h+.022,1),.044)
  return f(u,h+d*Math.sin(angle),z+d*Math.cos(angle))
}
export function courtFace(pts){
  return pts.every(p=>{
    const [u,d]=local(f,p)
    return p[1]<11.02&&u>-.013&&u<19.12&&d<.012&&d> -1.405
  })
}
export function camber(b,lower,joint){
  // Each terminal is the original common edge with the other slope,
  // including its small rise in Z on the street end.
  const levels=[[f(0,9.458),lower[0]],[f(f.w,9.458),lower[1]]]
  const boundary=(i,t)=>{
    const [a,l]=levels[i]
    return t<=1?lerp(a,l,t):lerp(l,joint[i],t-1)
  }
  const h=t=>t<=1?mix(9.458,10.911,t):mix(10.911,11.777,t-1)
  const row=(i,j)=>{
    const t=j/12
    if(i===0||i===4)return boundary(i===0?0:1,t)
    return at([0,.47,9.204,17.487][i],h(t))
  }
  const tex=(_,t,p)=>{
    const [u,d]=local(f,p)
    const [x,,z]=f(u,p[1],Math.max(-1.214,d))
    return uv('old',x,z)
  }
  b.grid('tile',4,24,(_,t,i,j)=>row(i,j),tex,(s,t)=>.866*(1-.732*t**8))
  const lip=(p,d)=>[p[0],p[1]+d,p[2]]
  for(let i=0;i<4;i++){
    const a=row(i,24),c=row(i+1,24)
    b.face('solid',a,c,lip(c,.197),lip(a,.197),shadow)
  }
  const crests=[-.092,-.063,-.032,0,.032,.063,.092]
  const crown=[.003,.011,.038,.052,.038,.011,.003]
  // The courses seen in the two ground views overlap. Do not count
  // either the occluded areas or individual courses as complete tiles.
  for(const [index,u]of centres.entries()){
    const end=(u>5.58&&u<6.91||u>11.19&&u<12.3)?10.436:11.688
    const low=index<9?9.948:9.583
    for(let j=0;j<6;j++){
      const from=9.563+j*.351,to=Math.min(end,from+.363)
      if(from>end||to<low)continue
      const begin=Math.max(from,low)
      b.grid('tile',6,3,(_,t,i)=>at(u+crests[i],mix(begin,to,t),crown[i]+.011*(1.-t)),tex,
        (s,t)=>.759+.25*Math.sin(Math.PI*s)-.126*t)
      b.grid('solid',6,1,(_,t,i)=>at(u+crests[i],begin,.005+t*(crown[i]+.006)),null,[.111,.046,.019])
    }
  }
}
export function roofLights(b){
  // Shallow two-light casements in grey flashing, confirmed by the two
  // elevations. The third one was measured on the 2023 roof instead.
  for(const [f,u]of [[axes.Q3,5.453],[axes.Q2,6.672],[axes.Q2,12.038],[axes.Q2,17.075]]){
    const h=10.746,d=-.615
    const face=(w,y,v)=>[f(u-w,y,v),f(u+w,y,v)]
    b.prism('solid',f,u-.434,u+.434,h-.384,h+.39,d-.941,d,shadow)
    b.prism('solid',f,u-.421,u+.421,h-.376,h+.342,d,d+.038,lead)
    b.panel('courtPane',f,u-.316,u+.316,h-.307,h+.273,d+.044,[.028,.019,.012])
    for(const x of [u-.351,u,u+.351])b.prism('solid',f,x-.025,x+.025,h-.343,h+.313,d+.044,d+.087,sill)
    for(const y of [h-.326,h+.309])b.prism('solid',f,u-.379,u+.379,y-.024,y+.024,d+.044,d+.081,sill)
    for(const t of [-1,1])b.prism('solid',f,u+t*.443-.019,u+t*.443+.019,h-.418,h+.392,d-.931,d+.083,lead)
    b.prism('solid',f,u-.472,u+.472,h-.411,h-.328,d-.629,d+.108,lead)
    const [a,c]=face(.528,h+.384,d+.175),[p,q]=face(.505,11.998,d-1.079)
    tiles(b,'old',[a,c,q,p])
    b.line('solid',a,c,.043,8,clay)
    for(let j=0;j<5;j++){
      const t=(j+.492)/5
      b.line('solid',lerp(a,c,t),lerp(p,q,t),.039,7,clay)
    }
    for(const [k,r,t]of [[a,p,-1],[c,q,1]]){
      b.face('solid',r,k,f(u+t*.459,h+.27,d+.064),f(u+t*.456,h-.29,d-.959),timber)
      b.line('solid',k,r,.029,7,lead)
    }
  }
  // Bright flue next to the court valley and a wider stack on the far side.
  const v=axes.V7
  for(const [u,z,w,h,y,low]of [[6.279,-2.693,.442,.414,14.079,10.833],[2.552,-7.56,1.329,.988,14.936,12.173]]){
    const box=(l,r,d,tint)=>b.prism('solid',v,u-w*.5-d,u+w*.5+d,l,r,z-h*.5-d,z+h*.5+d,tint)
    box(low,y-.119,0,[.73,.685,.543])
    box(y-.139,y-.043,.044,lead)
    box(y-.054,y,.063,iron)
  }
}
