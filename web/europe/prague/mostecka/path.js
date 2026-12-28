// A continuous westward walk with a brief look to each side. X and Z
// are metre stations on the surveyed street. Pan and tilt are degrees.
// A positive pan looks right towards Dražického náměstí.
export const mosteckaSeconds=76
export const mosteckaRoute=[
  [-325.8,-80.52,  1,12],
  [-330.2,-81.01,  0, 8],
  [-335.3,-80.89,  2, 7],
  [-340.8,-81.64, 17,10],
  [-346.9,-82.83, 32,16],
  [-352.7,-83.76,  1, 9],
  [-356.9,-84.11,-31,10],
  [-362.6,-85.05,-41,14],
  [-368.1,-85.95,-21,10],
  [-373.8,-87.52, 13, 9],
  [-379.3,-88.86, 24,15],
  [-385.2,-90.44,  1,11],
  [-390.8,-92.39,-21,10],
  [-397.2,-94.21,-35,17],
  [-402.7,-95.9, -13,12],
  [-409.5,-97.95, 17,12],
  [-415.4,-99.8,  23,16],
  [-421.6,-101.84, 2,10],
  [-427.4,-103.89,-25,11],
  [-433.7,-106.29,-33,17],
  [-438.7,-107.95, -8,13],
]
const radians=Math.PI/180
const stations=[0]
for(let i=1;i<mosteckaRoute.length;i++){
  const [a,b]=mosteckaRoute[i-1],[x,z]=mosteckaRoute[i]
  stations.push(stations[i-1]+Math.hypot(x-a,z-b))
}
export const mosteckaLength=stations.at(-1)

export function mosteckaAt(seconds,walk){
  const d=Math.max(0,Math.min(1,seconds/mosteckaSeconds))*mosteckaLength
  let i=0
  while(i+2<stations.length&&stations[i+1]<d)i++
  const span=stations[i+1]-stations[i]
  const t=(d-stations[i])/span
  const slope=(j,k)=>{
    const a=Math.max(j-1,0),b=Math.min(j+1,stations.length-1)
    return (mosteckaRoute[b][k]-mosteckaRoute[a][k])/(stations[b]-stations[a])
  }
  const [x,z,pan,tilt]=mosteckaRoute[i].map((start,k)=>{
    const end=mosteckaRoute[i+1][k]
    return start+(end-start)*t*t*(3-2*t)+t*(1-t)*span*((1-t)*slope(i,k)-t*slope(i+1,k))
  })
  const y=walk(x,z)+1.63
  const heading=Math.atan2(-(slope(i,1)*(1-t)+slope(i+1,1)*t),1)+pan*radians
  return {eye:[x,y,z],target:[x-12*Math.cos(heading),y+12*Math.tan(tilt*radians),z-12*Math.sin(heading)],fov:62}
}
