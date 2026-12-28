// The local frame comes from the 80697 survey mesh. U increases to the
// right facing the chapel. D increases into Staroměstské náměstí.
import {mix} from '../vitus/mesh.js'
import {rects,atlas} from './rects.js'

export const id='80697'
const x0=656.211797,z0=-59.924606
export const angle=-.450905844
const s=Math.sin(angle),c=Math.cos(angle)
export const world=(u,y,d)=>[x0+s*u+c*d,y,z0-c*u+s*d]
export const local=(x,y,z)=>[(x-x0)*s-(z-z0)*c,y,(x-x0)*c+(z-z0)*s]
export const front=[world,(u,y,d)=>world(d,y,-u),(u,y,d)=>world(-u,y,-d),(u,y,d)=>world(-d,y,u)]
export function segment(a,b){
  const length=Math.hypot(b[0]-a[0],b[1]-a[1])
  const ux=(b[0]-a[0])/length,ud=(b[1]-a[1])/length
  return Object.assign((u,y,d=0)=>world(a[0]+ux*u-ud*d,y,a[1]+ud*u+ux*d),{w:length})
}
const clamp=x=>Math.min(1,Math.max(0,x))
export const round=t=>Math.sqrt(Math.max(0,1-t*t))
export function tex(key,u,v){
  const [x,y,w,h]=rects[key]
  return [(x+.5+clamp(u)*(w-1))/atlas[0],1-(y+.5+(1-clamp(v))*(h-1))/atlas[1]]
}
export function plate(b,key,f,x0,x1,y0,y1,z,shade=1,nx=1,ny=1){
  const at=typeof z==='function'?z:()=>z
  b.grid('photo',nx,ny,(u,v)=>{
    const x=mix(x0,x1,u),y=mix(y0,y1,v)
    return f(x,y,at(x,y,u,v))
  },(u,v)=>tex(key,u,v),shade)
}
