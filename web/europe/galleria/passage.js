// San Raffaele occupies the same map and grade as the Via. Do not
// classify the walk as a roof landing or swap in the cathedral interior.
import {axis,aisle,bay,end,rear} from './hall-stone.js'
import {pewRows,benchesX} from './fittings.js'
import parcel from './via.json' with {type:'json'}

const [[x0,z0],[x1,z1]]=parcel.front
const ox=(x0+x1)*.5,oz=(z0+z1)*.5,width=Math.hypot(x1-x0,z1-z0)
const ex=(x1-x0)/width,ez=(z1-z0)/width
export const hallPoint=(x,d)=>[ox+x*ex+d*ez,oz+x*ez-d*ex]
export function hallApproach(u,v){
  const a=u-ox,b=v-oz
  if(a< -3.4||a>29||b< -13||b>9)return
  const x=a*ex+b*ez,d=a*ez-b*ex,r=Math.abs(x)
  if(d< -1.28||d>rear+.19||r>5.644)return
  if(d<=.243){
    if(r>.607)return d>-.197?null:undefined
    return d<-.875?0:d<-.601?.146:d<-.327?.292:.438
  }
  if(d<2.29){
    if(r>.606&&r<2.116||d<.963&&r>.606||d<1.66&&r>3.32)return null
  }
  if(d>=end-.987){
    if(r>(d<21.124?1.863:2.316)||d>23.82)return null
    if(d>=20.953&&d<22.429){
      if(r<1.198&&d>=21.135||r>1.119&&r<2.023&&d<21.931)return null
    }
    return .438+Math.max(0,Math.min(5,1+Math.floor((d-19.252)/.29)))*.162
  }
  if(r>5.279)return null
  const j=Math.max(0,Math.min(5,Math.round((d-axis(0))/bay)))
  if(Math.hypot(r-aisle,d-axis(j))<.536)return null
  if(Math.abs(d-axis(j))<.56&&r>5.093)return null
  if(d>pewRows[0]-.297&&d<pewRows.at(-1)+1.16){
    for(const [l,h]of benchesX)if(r>=l-.204&&r<=h+.204)return null
  }
  if(x< -3.53&&d>18.613)return null
  if(r>4.876&&Math.abs(d-axis(2)-bay*.5)<1.613)return null
  if(r>4.697&&Math.abs(d-axis(3)-bay*.5)<1.374)return null
  if(x>4.869&&Math.abs(d-axis(0)-bay*.5)<1.08)return null
  return .438
}
