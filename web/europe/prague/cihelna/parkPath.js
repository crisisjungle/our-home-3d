import {frame} from '../vitus/mesh.js'

// Inner line of the cycle path and edge of the restored lawn. Points
// measured on Prah_7-1-23 and the 2023 IPR ortho, coordinates in metres.
// The covered western bend is interpolated between the two clear ends.
const rough=[
 [-86.29,-271.72],[-79.17,-269.632],[-73.19,-267.694],[-67.458,-265.279],
 [-61.754,-263.045],[-55.213,-261.141],[-48.418,-259.957],[-43.141,-259.925],
 [-38.27,-260.921],[-34.83,-262.3],[-31.81,-264.257],[-29.721,-266.704],
 [-28.631,-269.434],[-28.185,-272.592],[-27.848,-275.918],[-27.603,-278.998],
 [-27.489,-281.898],[-27.151,-285.392],[-26.791,-288.46],[-26.427,-292.461],
 [-25.969,-295.447],[-25.472,-300.574],[-24.926,-305.575],[-24.053,-311.206],
 [-22.62,-315.876],[-20.51,-319.683],[-18.24,-323.78]
]
// Correction normal to the observed white stripe, not to a circular fit.
const fix=[0,0,-.29,-.797,-1.125,-.784,-.653,-.688,-.749,-.845,-.897,-.811,-.532,-.213,-.112,-.142,-.087,0,.047,.073,.026,.076,.09,.041,-.032,-.044,0]
const border=rough.map((p,i)=>{
  const f=frame(rough[Math.max(i-1,0)],rough[Math.min(i+1,rough.length-1)])
  return [p[0]-f.dz*fix[i],p[1]+f.dx*fix[i]]
})
const west=[
 [-27.601,-278.998],[-27.965,-283.773],[-29.337,-287.833],[-31.309,-289.54],
 [-33.26,-290.18],[-37.958,-291.029],[-42.671,-289.673],[-47.465,-287.821],
 [-54.145,-284.339],[-63.59,-279.534],[-68.74,-276.79],[-68.852,-276.635],
 [-69.509,-274.639],[-69.088,-272.138],[-67.851,-269.851],[-65.731,-267.847],
 [-65.121,-267.631]
]
function fit(points,first=0,end=points.length-1,n=6){
  const p=[]
  for(let i=first;i<end;i++){
    const a=points[Math.max(0,i-1)],u=points[i],v=points[i+1],d=points[Math.min(i+2,points.length-1)]
    for(let j=0;j<n;j++){
      const t=j/n,q=1-t
      p.push(a.map((b,k)=>u[k]*(1+2*t)*q*q+v[k]*(1+2*q)*t*t+
          .5*t*q*((v[k]-b)*q-(d[k]-u[k])*t)))
    }
  }
  return p.concat([points[end]])
}

const segments=[]
export const edge=fit(border)
for(let i=1;i<edge.length;i++){
  const f=frame(edge[i-1],edge[i])
  f.start=segments.length?segments.at(-1).start+segments.at(-1).w:0
  segments.push(f)
}
const park=fit(border,3,15).concat(fit(west,0,15).slice(1))
function lawn(x,z){
  let dist=25,inside=false
  if(x< -75||x> -23||z< -296||z> -254)return -5
  for(let i=0,j=park.length-1;i<park.length;j=i++){
    const a=park[j],b=park[i]
    const dx=b[0]-a[0],dz=b[1]-a[1]
    if((a[1]>z)!==(b[1]>z)&&x<a[0]+(z-a[1])*dx/dz)inside=!inside
    if(dx*dx+dz*dz<1e-8)continue
    const u=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz)))
    dist=Math.min(dist,(x-a[0]-u*dx)**2+(z-a[1]-u*dz)**2)
  }
  return Math.sqrt(dist)*(inside?1:-1)
}
export function way(x,z){
  let du=0,dv=0,best=Infinity
  for(const f of segments){
    const a=x-f.a[0],b=z-f.a[1]
    const u=a*f.dx+b*f.dz,v=b*f.dx-a*f.dz
    const h=v*v+Math.min(0,u,f.w-u)**2
    if(h<best){
      best=h
      du=f.start+Math.max(0,Math.min(u,f.w))
      dv=v
    }
  }
  return [du,dv]
}
export function pathAt(s,y,d=0){
  const f=segments.find(f=>f.start+f.w>=s)??segments.at(-1)
  return f(s-f.start,y,d)
}
export const pathLength=segments.at(-1).start+segments.at(-1).w
export const atKerb=i=>segments[i*6].start
export function groundField(x,z){
  const [u,v]=way(x,z)
  // Reduce the channel ranges away from each border. The first channel
  // is left constant for use as a Lambert incident light reference.
  const green=lawn(x,z)
  return {u,v,green}
}
