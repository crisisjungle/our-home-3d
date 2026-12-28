import {mix} from '../vitus/mesh.js'
import {xyz,offsets,shade} from './frame.js'

// Five nested steps visible in F43 (bridge tower) and F127 (square).
// First nosing between (191.628,24.216) and (200.268,26.515).
// The 2023 mesh rises from ~7.25 to 8.18 m. The local walking surface
// is at 7.847 m, so preserve the rise rather than sinking the steps.
export const landing=8.766
const axis=.48,back=-1.38
const treads=Array.from({length:5},(_,i)=>({
  width:4.47-i*.388, d:3.95-i*.55,y:landing-(4-i)*.1838,
}))
export function stepHeight(x,z){
  if(x<191.55||x>202||z<18.9||z>26.6)return null
  const [u,d]=offsets(x,z)
  if(d<-.97||d<-.43&&Math.abs(u-.27)>1.13)return null
  for(let i=4;i>=0;i--){
    const tread=treads[i]
    if(d<=tread.d&&Math.abs(u-axis)<=tread.width)return tread.y
  }
  return null
}

// Joint positions read on F161. Each riser carries its own entire
// elevation. The top courses meet with a shallow recessed mortar seam.
const joints=[
  [0,.185,.313,.496,.665,.814,1],
  [0,.313,.614,1],
  [0,.34,.651,1],
  [0,.46,.56,1],
  [0,.49,.54,1],
]
function tile(b,a,z,p,q,y,i){
  const lower=y-.022
  const brightness=.989+.023*Math.sin(i*27)
  const v=shade(brightness,0,.39)
  b.grid('steps',1,1,(s,t)=>xyz(mix(a,z,s),y,mix(q,p,t)),
    (s,t)=>[(mix(a,z,s)+i*.156)*.695,mix(p,q,t)*1.16],v)
  for(const x of [a,z]){
    b.grid('steps',1,1,(s,t)=>xyz(x,mix(lower,y,t),mix(p,q,s)),
      (s,t)=>[mix(p,q,s)*1.62,t*.084],shade(.72,0,.34))
  }
}
export function steps(b){
  for(let i=0;i<treads.length;i++){
    const {width:w,d,y}=treads[i]
    const first=axis-w,last=axis+w
    const lo=i?treads[i-1].y-.007:7.57
    const end=i<4?treads[i+1].d-.005:d
    b.prism('steps',xyz,first+.006,last-.006,lo,y-.003,back,d-.0038,shade(.716,0,.285),[1.32,.81])
    b.grid('risers',6,1,(u,v)=>xyz(mix(first,last,u),mix(lo,y,v),d-.003),
      (u,v)=>[.002+.996*u,1-(i*44+6.5+31*(1-v))/220],shade(.955,0,.274))
    // Continuous bevel wraps the thin transition between the tread
    // and the photographic riser, including both ends of the step.
    const lip=[[d-.018,y-.002],[d-.005,y+.0006],[d+.006,y-.0065],
      [d+.006,y-.017],[d-.003,y-.027]]
    b.grid('steps',8,lip.length-1,(u,v,k,j)=>xyz(mix(first,last,u),lip[j][1],lip[j][0]),
      (u,v)=>[mix(first,last,u)*.671,v*.072],shade(1.12,0,.343))
    const cells=i<4?1:3
    for(let row=0;row<cells;row++){
      const cuts=i<4?joints[i]:[[0,.215,.486,.76,1],[0,.25,.55,.81,1],joints[i]][row]
      const span=j=>mix(first,last,cuts[j])
      for(let j=0;j<cuts.length-1;j++){
        const lower=i<4?end:mix(back,d,row/cells)
        const upper=i<4?d:mix(back,d,(row+1)/cells)
        tile(b,span(j)+.003,span(j+1)-.003,lower+.003,upper-.003,y,13*(i+row)+j)
      }
    }
    if(i<4){
      const next=treads[i+1].width
      for(const sign of [-1,1]){
        const a=axis+sign*w,z=axis+sign*next
        const count=Math.ceil((end-back)/1.45)
        for(let j=0;j<count;j++){
          const d0=mix(back,end,j/count),d1=mix(back,end,(j+1)/count)
          tile(b,Math.min(a,z)+.003,Math.max(a,z)-.003,d0+.003,d1-.003,y,j)
        }
      }
    }
  }
  b.prism('mat',xyz,-.381,.956,landing,landing+.017,-.57,.201,shade(.88,0,.32))
  // In F161 and the oblique F125 the two rails follow the SIDE
  // flights. Both returns end in the ashlar, above the stone plinth.
  for(const [a,z,h,k] of [[-2.37,-4.184,9.386,8.589],[3.2,4.877,9.385,8.641]]){
    const v=(z-a)*.031,r=(k-h)*.031
    b.rail('iron',[xyz(a,h,-1.225),xyz(a,h,-1.069),xyz(a+v*.335,h+r*.335,-1.035),
      xyz(z-v*.335,k-r*.335,-1.035),xyz(z,k,-1.069),xyz(z,k,-1.225)],.018,7,.748)
    for(const [x,y] of [[a,h],[z,k]]){
      b.line('iron',xyz(x,y,-1.203),xyz(x,y,-1.172),.047,9,.812)
    }
  }
  return treads.map(({y,d,width})=>[d,y,width])
}
