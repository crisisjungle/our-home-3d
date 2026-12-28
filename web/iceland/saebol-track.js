// Fákafell: fitted to both edges of the gravel ring in the 2025 aerial.
// The same sections are used by the walking surface and the local chart.
// Metres along the yard, then across it towards the sea.
const C=Math.cos(.367),S=Math.sin(.367)
export const paddockEN=(u,v)=>[1530+C*u-S*v,-590+S*u+C*v]
export const paddockUV=(e,n)=>[C*(e-1530)+S*(n+590),C*(n+590)-S*(e-1530)]
const fit=[-81.80225,58.03453,55.01241,17.73026,14.9385,-0.01506,1.69625]
const [u,v,A,B,R,yaw,half]=fit
const c=Math.cos(yaw),s=Math.sin(yaw)

export function trackOffset(x,z){
  const dx=Math.abs((x-u)*c+(z-v)*s)-A+R
  const dz=Math.abs((z-v)*c-(x-u)*s)-B+R
  return Math.hypot(Math.max(0,dx),Math.max(0,dz))+Math.min(0,Math.max(dx,dz))-R
}

function around(x,z){
  return paddockEN(u+x*c-z*s,v+x*s+z*c)
}
const corners=[[A-R,B-R],[R-A,B-R],[R-A,R-B],[A-R,R-B]]
const rails=[]
for(const [i,[x,z]] of corners.entries()){
  for(let j=0;j<=22;j++){
    const a=(i+j/22)*Math.PI/2
    const dx=Math.cos(a),dz=Math.sin(a)
    rails.push([-half,half,0].map(k=>around(x+(R+k)*dx,z+(R+k)*dz)))
  }
}
rails.push(rails[0])
export const stableTrack={id:'Fákafell',width:half*2,coords:rails.map(p=>p[2])}

export const stableLanes=new Set([556951464,1240845602,1240845603,64526785,169376942])
// Two yard drives and a narrow lane meet between low paddock walls.
// The old mapped centres touched the corner of the western loose box.
export function stableLine(id,line){
  // GRU 2025: the darker lane runs seaward of the straight, with its
  // centre 3.8 m beyond the running line. The OSM endpoints are shared
  // junctions. Keep them, but avoid paving the same face twice for 80 m.
  if(id===64526785)return [line[0],line[1],paddockEN(-9.4,78.08),
    around(A-R+12,B+3.79),around(R-A-12,B+3.79),
    paddockEN(-149,80.41),line.at(-1)]
  if(id===556951464)return [line[0],line[1],...[[12.6,55.4],[8.98,40.2],[6.93,32.13],
    [6.45,17.6],[6.36,-11.9],[5.04,-16.3],[1.2,-19.49],[-6.17,-20.19],
    [-76.52,-21.44],[-86.75,-21.6]].map(p=>paddockEN(...p))]
  if(id===1240845602)return [[6.93,32.13],[19.5,29.7],[38.14,23.42],[52,20.42],[67.2,18.23]].map(p=>paddockEN(...p))
  if(id===1240845603)return [[-76.52,-21.44],[-76.54,.9],[-76.36,11.96],
    [-73.77,15.33],[-65,15.62],[-17.23,16.23],[-4,16.1],[6.45,17.6]].map(p=>paddockEN(...p))
  return line
}

export function trackPanels(b,ground,pave){
  const edge=([e,n])=>[-e,0,n]
  let last
  for(const [inside,outside] of rails){
    const left=edge(inside),right=edge(outside)
    if(last)pave(b,ground,[last[0],last[1],right,left],0x887f74,1.077,trackHeight)
    last=[left,right]
  }
}
export const trackHeight=(ground,e,n)=>ground.elevation(e,n)
// The hill trail otherwise stands 5 cm above the lane at the Y.
export function hillTrailHeight(ground,e,n){
  const t=Math.max(0,Math.min(1,(1491-e)/15))
  return ground.elevation(e,n)+.05*t*t*(3-2*t)
}
