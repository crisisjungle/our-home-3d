import {mix} from '../vitus/mesh.js'
import parts from './parts.json'

// The lower street details all come from the same 2020 exposure.
// Use the centres of the outer texels, leaving the gutters untouched.
export function part(name,u,v){
  const [x,y,r,t]=parts[name]
  return [mix(x,r,u),mix(t,y,v)]
}
export function piece(b,name,point,brightness=1,n=1,m=1){
  b.grid('pieces',n,m,point,(u,v)=>part(name,u,v),brightness)
}
export function sheet(b,name,f,left,right,bottom,top,depth,shade){
  if(right>left&&top>bottom)
    piece(b,name,(u,v)=>f(mix(left,right,u),mix(bottom,top,v),depth),shade)
}
