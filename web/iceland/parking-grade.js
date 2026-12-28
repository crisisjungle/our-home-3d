import {local,lot} from './parking-plan.js'

// Broad paved area seen by the three municipal cameras. The older 4 m
// elevation grid follows the hollow beneath it. The local fit in
// reconstruction/carpark.py uses 89 ties in the paved rectangle. Its
// common height datum is approximate, especially away from the stalls.
export const padLevel=(x,z)=>17.48378-.01965*x-.013797*z

function ramp(from,to,v){
  const t=Math.max(0,Math.min(1,(v-from)/(to-from)))
  return t*t*(3-2*t)
}
function distance(x,z){
  let inside=false,squared=Infinity
  for(let i=0;i<lot.length;i++){
    const [a,b]=lot[i],[A,B]=lot[(i+1)%lot.length]
    const u=A-a,v=B-b
    if((b>z)!==(B>z)&&x<a+u*(z-b)/v)inside=!inside
    const t=Math.min(1,Math.max(0,((x-a)*u+(z-b)*v)/(u*u+v*v)))
    squared=Math.min(squared,(x-a-u*t)**2+(z-b-v*t)**2)
  }
  return inside?0:Math.sqrt(squared)
}

// Reshape the original sample lattice once. The flight, vehicles, shadows,
// paths and ground mesh must all see exactly the same interpolation. End
// the blend before either the N120 waterfall seam or Route 54.
export function gradeParking({e,n,nx,ny,step,heights}){
  const left=Math.max(0,Math.ceil((-92-e)/step)),right=Math.min(nx-1,Math.floor((14-e)/step))
  const top=Math.max(0,Math.ceil((n-260)/step)),bottom=Math.min(ny-1,Math.floor((n-124)/step))
  for(let j=top;j<=bottom;j++)for(let i=left;i<=right;i++){
    const [x,z]=local(e+i*step,n-j*step)
    if(x< -28||x>32||z< -33||z>92)continue
    const main=ramp(11.4,1.86,distance(x,z))
    // The north-west corner narrows to a single entry lane. Return to the
    // measured approach gently over 32 m instead of cutting across its bend.
    const centre=-9.41+.0097*Math.max(0,z-60)**2
    const entry=ramp(42,55,z)*ramp(92,60,z)*ramp(12,3.42,Math.abs(x-centre))
    const blend=Math.max(main,entry)*ramp(-28,-22.3,x)
    const k=i+j*nx
    heights[k]+=blend*(padLevel(x,z)-heights[k])
  }
}
