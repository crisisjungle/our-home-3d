// The low end of the refuge island. Ordered survey vertices of
// ZPS KR 100021742043 (including road datum). The 2014 Holmstad V85
// close-up and 2018 V157 give the exposed face, joints and kerb band.
import {frame,mix} from '../vitus/mesh.js'
import {M,patch,rgb} from './stone.js'
export const kerb=[
  [-563.4545,-69.835,9.87],[-563.2691,-69.0024,9.83],
  [-562.7507,-68.0239,9.83],[-561.9836,-67.2916,9.79],
  [-561.574,-67.1764,9.80],[-560.9078,-67.1773,9.78],
  [-560.533,-67.4612,9.79],[-560.3429,-68.1334,9.79],
  [-560.6402,-69.4856,9.81],[-560.6614,-69.743,9.823]
]
const zone=(x,z)=>x>=-563.47&&x<=-560.335&&z> -69.75&&z< -67.17
export function crown(x,z,y){
  if(!zone(x,z))return y
  const grade=Math.min(1,(z+69.75)/.7476)
  return mix(y,Math.max(y,9.913-.009*(x+561.52)-.005*(z+68.54)),grade)
}
export function islandWalk(x,z,walk){
  if(!zone(x,z))return null
  let inside=false
  for(let i=0,j=kerb.length-1;i<kerb.length;j=i++){
    const [a,b]=kerb[i],[c,d]=kerb[j]
    if((b>z)!==(d>z)&&x<(c-a)*(z-b)/(d-b)+a)inside=!inside
  }
  return inside?crown(x,z,walk(x,z)):null
}
export function clockKerb(b,query){
  const mortar=rgb(0x6e604e),lip=rgb(0xab9b7b)
  for(let i=0;i<kerb.length-1;i++){
    const a=kerb[i],c=kerb[i+1]
    const f=frame(a.slice(0,2),c.slice(0,2))
    const plot=(s,t,d=0)=>{
      const x=mix(a[0],c[0],s),z=mix(a[1],c[1],s)
      const top=crown(x,z,query.walk(x,z))
      const y=mix(mix(a[2],c[2],s)-.022,top,t)
      return f(s*f.w,y,d)
    }
    const n=Math.max(2,Math.ceil(f.w/.125))
    b.grid(M,n,1,(s,t)=>plot(s,t,.002),null,mortar)
    const free=Math.min(.033,.006/f.w)
    const stone=(u,h,d)=>plot(mix(free,1-free,u),h,.007+d)
    patch(b,stone,'clockKerb',0,1,.01,.866,.001,1.454,n,1)
    b.grid(M,n,2,(u,v,i,j)=>stone(u,[.858,.951,1][j],[0,-.003,-.021][j]),null,lip)
  }
}
