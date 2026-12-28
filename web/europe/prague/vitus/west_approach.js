// The two outer thresholds. The central steps and bronze doorway remain
// controlled by Prague details.approach(), which also serves the door tour.
const length=Math.hypot(20.4,7.68),dx=20.4/length,dz=-7.68/length
const sides=[-10.843,10.704]
function local(x,z){
  x+=832.24
  z+=467.56
  return [-dz*x+dx*z,-dx*x-dz*z]
}
const nearby=(x,z)=>x> -849&&x< -824&&z> -488&&z< -444
export function westStep(x,z){
  if(!nearby(x,z))return null
  const [u,d]=local(x,z)
  if(d>5.755||d<3.986)return null
  const a=Math.abs(u-sides[Number(u>0)])
  if(d<3.985+Math.max(0,a-.59)*1.061)return null
  for(let i=2;i>=0;i--)if(a<=1.894-i*.19&&d<=5.755-i*.398)return 72.826+i*.145
  return null
}
export function westBarrier(x,z){
  if(!nearby(x,z))return false
  const [u,d]=local(x,z)
  if(d<-.02||d>7.926)return false
  const a=Math.abs(u)
  if(a>15.41&&a<=20.754){
    // The corner steps away from the rear rib at the 18.9 m section.
    // Keep the projecting plinth solid on both flanks.
    const back=a<19.19?5.36-.893*Math.max(0,a-18.27):3.236-.59*(a-19.19)
    if(d<back)return true
  }
  if(d<2.79)return false
  if(d<5.613&&Math.abs(u-sides[Number(u>0)])<2.671)return westStep(x,z)===null
  return [[-14.608,1.222,7.013],[-7.234,1.122,7.206],
    [7.011,1.139,7.412],[14.446,1.226,7.367]].some(([m,r,s])=>Math.abs(u-m)<r+.171&&d<s+.427)
}
