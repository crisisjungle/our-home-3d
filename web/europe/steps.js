// Walk the two real runs of the return stair. Both upper terraces connect
// through a right-angled landing. Coordinates are relative to the Duomo sill.
import {stair} from './milan/scala.js'
const {x0,x1,x2,z0,z1,z2,lower,landing,upper}=stair
const half=(z1+z2)*.5,axis=(x0+x1)*.5
const clamp=(q,a,b)=>Math.max(a,Math.min(b,q))
export function westStep(x,z,deck){
  const [,end,centre,width]=deck
  const s=Math.sign(centre)
  z*=s
  // Rectangles overlap on the landing. Maintain a margin to the carved
  // handrail, and cross between the two runs only on the level landing.
  const main=x>=axis-.253&&x<=end&&Math.abs(z-half)<=.279
  const arm=x>=axis-.253&&x<=axis+.253&&z>=9.979&&z<=half+.279
  const east=x>=x2+.235&&x<=end&&Math.abs(z-centre*s)<=width
  if(!arm&&!main&&!east)return null
  // Smooth the change of height over one tread to avoid 18 cm camera jumps.
  const head=z<z1?landing+(upper-landing)*clamp((z1-z)/(z1-z0)+.5/25,0,1):
    lower+(landing-lower)*clamp((x2-x)/(x2-x1)+.5/10,0,1)
  return head
}
// Approach the southern stair, turn inward at the landing and stop at
// the doorway. The turning radius remains inside both handrail margins.
export function climb(city,deck){
  const from=8.46,until=9.986,first=from-axis,second=half-until
  const duration=21.1,s=Math.sign(deck[2]),a=city.byId.milan
  const ease=v=>{const u=clamp(v,0,1);return u*u*(3-2*u)}
  return {duration,camera(t){
    const u=ease(t/8.83),v=ease((t-7.64)/9.96)
    const x=from-first*u,z=s*(half-second*v)
    const eye=[a.x+x,a.base+1.63+westStep(x,z,deck),a.z+z]
    // The door at the highest landing is closed. Turn back towards
    // the marble balustrade and look down the length of the stairs.
    const turn=ease((t-13.92)/6.71)
    const alpha=(.5*ease((t-6.38)/3.9)+.989*turn)*Math.PI
    const pitch=.091+.292*ease(t/5)+.138*ease((t-7.15)/4)-.397*ease((t-12.2)/4.57)-.649*turn
    return {eye,target:[eye[0]-Math.cos(alpha),eye[1]+Math.tan(pitch),eye[2]-s*Math.sin(alpha)],fov:68}
  }}
}
