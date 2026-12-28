// Street numbers 16..20. u increases towards Železná, d into the
// square. 548/20 starts at the outer arris, 1.132 m in front of 549.
import {frame} from '../vitus/mesh.js'
import {size,rects,base,top} from './atlas.js'
export const ids=['80848','80866','80892','80938','80997','80847']
export const axes=[
  frame([759.45,-80.65],[749.8,-78.2]),
  frame([749.8,-78.2],[735.8,-74.55]),
  frame([735.8,-74.55],[724.45,-69.45]),
  frame([724.45,-69.45],[715.85,-63.05]),
  frame([714.95,-63.75],[705.6,-55.7]),
  frame([781.6,-83.4],[759.45,-80.65]),
]
export const local=(f,x,z)=>[(x-f.a[0])*f.dx+(z-f.a[1])*f.dz,(z-f.a[1])*f.dx-(x-f.a[0])*f.dz]
export const clamp=t=>Math.min(1,Math.max(0,t))
export function texture(name,u,v){
  const [x,y,w,h]=rects[name]
  return [(x+.5+clamp(u)*(w-1))/size[0],1-(y+.5+(1-clamp(v))*(h-1))/size[1]]
}
export function wall(i){
  const line=axes[i]
  const delta=i===4?t=>.047*t-.097:i===0?t=>.026+.006*t:i===3?t=>.044+.004*t:()=>.028
  const f=(u,y,d=0)=>line(u,y,d+delta(u))
  const plan=(u,d=0)=>line.plan(u,d+delta(u))
  const uv=(u,y)=>texture('house'+i,u/line.w,(y-base[i])/(top[i]-base[i]))
  return Object.assign(f,{w:line.w,i,uv,plan,base:base[i]})
}
export const mortar=[.51,.429,.341],slate=[.205,.182,.17],terracotta=[.46,.126,.061]
export const pale=[.688,.626,.521],grey=[.244,.231,.211],brass=[.534,.286,.092]
export const timber=[.085,.05,.032],green=[.143,.189,.164]
export const dye=(rgb,k)=>rgb.map(x=>x*k)
