import {datum,draft} from './pilot.js'
// Optional helm assistance. The low crossing also sets a trim altitude.
// The same collision checks, inertia, wind, ballast and cabin controls remain
// active. Rejoining computes the closest point without moving the craft.
// A low crossing of the first spillway. Approach from the west, turn back
// into the open bay before descending and skim the last long bend at sea
// level. As with the regular tours the hull has to clear the entire route.
const crossing=[[0,0],[-34,194],[-38,326],[-32,383],[-12,423],[26,445],
  [74,449],[116,448],[144,440],[159,418],[160,384],[146,341],
  [117,230],[86,52],[38,-66],[-53,-151],[-145,-182]]
const paths={
  crossing,
  cliffs:[[0,0],[-144,485],[-157,559],[-222,716],[-222,790],[-163,987],[-130,1130],[-76,1230],[26,1340]],
  sea:[[0,0],[-52,268],[-380,512],[-717,738],[-770,1090],[-578,1430],[-113,1580],[500,1420],[1120,830],[1320,260],[1070,-382],[460,-667],[-170,-730]]
}
export function initialYaw(id){
  const [x,z]=paths[id][1]
  return Math.atan2(x,z)
}
function onSegment(f,a,b){
  const [x,z]=a,dx=b[0]-x,dz=b[1]-z,len=Math.hypot(dx,dz)
  const k=Math.max(0,Math.min(1,((f.x-x)*dx+(f.z-z)*dz)/(len*len)))
  return {x:x+k*dx,z:z+k*dz,remaining:len*(1-k),distance:Math.hypot(f.x-x-k*dx,f.z-z-k*dz)}
}
export function guide(f){
  let path=null,i=1
  function stop(){path=null}
  function begin(id){
    path=paths[id]
    if(!path)return false
    let best=Infinity
    for(let j=1;j<path.length;j++){
      const d=onSegment(f,path[j-1],path[j]).distance
      if(d<=best){i=j;best=d}
    }
    return true
  }
  function drive(){
    let closest=onSegment(f,path[i-1],path[i])
    while(i<path.length-1&&closest.remaining<4){
      i++;closest=onSegment(f,path[i-1],path[i])
    }
    const last=i===path.length-1
    let [x,z]=path[i],left=closest.remaining
    const passage=path===crossing
    const range=passage?13+Math.abs(f.speed)*.48:38+Math.abs(f.speed)*.83
    if(left>range){
      x=closest.x+(x-closest.x)*range/left;z=closest.z+(z-closest.z)*range/left
    }else if(!last){
      const next=path[i+1],k=Math.min(1,(range-left)/Math.hypot(next[0]-x,next[1]-z))
      x+=(next[0]-x)*k;z+=(next[1]-z)*k
    }
    const direction=Math.atan2(x-f.x,z-f.z)-f.yaw
    const angle=Math.atan2(Math.sin(direction),Math.cos(direction))
    const steer=Math.max(-1,Math.min(1,angle*3.25))
    // Slow as the canopy touches cloud or water, retaining momentum.
    const speed=passage?(i<=1?.79:i===2?.82:i<=6?.89:i<=10?.51:1):.87
    const throttle=speed*Math.max(0,Math.cos(angle))**3
    const dist=Math.hypot(f.x-path[i][0],f.z-path[i][1])
    if(last&&dist<9){stop();return {steer:0,drive:0,done:true}}
    return {steer,level:passage?(i>15?-120:i>10?draft-datum('cliffs'):0):undefined,drive:throttle*(last?Math.min(1,dist/42):1)}
  }
  return {begin,stop,drive,get crossing(){return path===crossing},get active(){return !!path}}
}
