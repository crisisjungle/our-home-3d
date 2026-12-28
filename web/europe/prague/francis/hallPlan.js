// The front threshold is (0,0,0). +X faces the high altar. +Z is the
// right-hand side on entry. Coordinates in metres. See fig. 1 in Sýkora
// and the five-photo adjustment in francis_inside_match.py.
import {frame} from '../vitus/mesh.js'
export const crossing=13.495,axis=-.034
export const capital=8.182,spring=10.236
export const xRise=6.541,zRise=6.187
export const shoe=2.799,arch=5.224
export const rail=21.883,altar=29.95
export const tile=.799,firstDiamond=7.306
export const banks=[
  // X limits, seats, aisle edge, outside edge. I4/I6 and I16 show
  // different spacings before the communion rail. Use the closer I6.
  [5.73,11.51,7,1.218,3.571],
  [17.94,21.34,4,1.214,3.313],
]
export const piers=[1,-1].flatMap(s=>[-1,1].map(t=>({
  x:crossing+s*5.411,z:axis+t*4.739,s,t,
})))
// The four half-cylinders over the arms meet an oval on diagonal piers.
// Heights of the side wall windows are independent from those in the drum.
export const nave=3.593,chapel=3.43,dx=6.884,dz=5.872
export const walls={front:1.91,back:32.055,side:10.731}
export const arm=(s,t)=>{
  if(s){
    const x=s>0?walls.back:walls.front
    return frame([x,axis-s*nave],[x,axis+s*nave])
  }
  const z=axis+t*walls.side
  return frame([crossing+t*chapel,z],[crossing-t*chapel,z])
}
export function diagonal({s,t}){
  const a=[crossing+s*dx,axis+t*nave],b=[crossing+s*chapel,axis+t*dz]
  return s*t>0?frame(a,b):frame(b,a)
}
export const arms=[
  {s:1,t:0,reach:dx,span:nave,depth:walls.back-crossing-dx,rise:5.135,key:'choirSky'},
  {s:0,t:1,reach:dz,span:chapel,depth:walls.side-dz,rise:zRise,key:'rightVault'},
  {s:-1,t:0,reach:dx,span:nave,depth:crossing-walls.front-dx,rise:xRise,key:'entranceVault'},
  {s:0,t:-1,reach:dz,span:chapel,depth:walls.side-dz,rise:zRise,key:'leftVault'},
]
export const datum=(x,h,z)=>[x,h,z]
export function ground(x,z){
  if(x>rail-.04)return x>28.16?.461:x>24.88?.318:.167
  return 0
}
export function canWalk(x,z){
  if(!(x>.49&&x<rail-.37))return false
  const a=Math.abs(z-axis),q=Math.abs(x-crossing)
  if(x<walls.front+.32)return a<.802
  if(x<walls.front+.526&&a>nave-.989)return false
  if(q>dx-.305){
    if(a>nave-.553)return false
  }else if(a>dz-.293){
    if(q>chapel-.555||a>8.976)return false
  }else if((q-chapel)/(dx-chapel)+(a-nave)/(dz-nave)>.694)return false
  for(const [u,v,,i,o] of banks){
    if(x>u-.176&&x<v+.169&&Math.abs(z)>i-.189&&Math.abs(z)<o+.183)return false
  }
  // Foot of the pulpit steps and its projecting carved basket.
  if(x>18.718&&x<21.62&&z< -2.581)return false
  if(Math.hypot(x-18.837,z+3.534)<1.018)return false
  if(z>7.136&&Math.abs(x-crossing)<1.025)return false
  return true
}
