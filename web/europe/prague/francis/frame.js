// IPR 80666. The origin bisects the measured southern eave. +u runs
// towards Křižovnická, +d towards the two mosaics on Křižovnické nám.
import {frame} from '../vitus/mesh.js'
const eave=frame([187.95,19.15],[205.05,23.70])
export const xyz=(u,y,d=0)=>eave(u+.5*eave.w,y,d)
export const plan=(u,d=0)=>eave.plan(u+.5*eave.w,d)
export function offsets(x,z){
  const dx=x-196.5,dz=z-21.425
  return [dx*eave.dx+dz*eave.dz,-dx*eave.dz+dz*eave.dx]
}
export const shade=(v=1,glass=0,lamp=.6)=>[v,glass,lamp]

import {cuts,atlas} from './images.js'
export const unit=x=>Math.min(1,Math.max(0,x))
export const smooth=x=>unit(x)**2*(3-2*unit(x))
export function uv(name,s,t){
  const [x,y,w,h]=cuts[name]
  return [(x+.5+s*(w-1))/atlas[0],1-(y+.5+t*(h-1))/atlas[1]]
}
export const patch=(name,flipped=false)=>(s,t)=>uv(name,flipped?1-s:s,1-t)
