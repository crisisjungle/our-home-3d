// Milan apse, metres from the west door. X runs east. Positive Z
// points south. The original photographic plates use the inner line
// through the two plinths. Keep that frame for the lower cabinets.
// The upper openings have their own station on the thicker upper wall.
// Vallardi, Tav. V, Comune di Milano UN_VOL_58553 and photographs 9/47.
// See scripts/europe/ambulatory/apsePiers.py for residuals and limits.
import opening from './opening.json' with {type:'json'}

export const plinth={x:144.724,z:13.6825,angle:.739896981}
export const inclined={x:144.475,z:14.264,angle:.7757}
const delta=inclined.angle-plinth.angle
const cx=plinth.x-opening.z*Math.sin(plinth.angle)
const cz=plinth.z-opening.z*Math.cos(plinth.angle)
const c=Math.cos(delta),s=Math.sin(delta)
export function register(side,[x,y,z],vector=false){
  const u=vector?x:x-cx
  const d=vector?z:z-side*cz
  return [(vector?0:inclined.x)+c*u+side*s*d,y,
    (vector?0:side*inclined.z)-side*s*u+c*d]
}
export function registerStone(side,part){
  part.rotation.y=side*delta
  part.position.fromArray(register(side,[0,0,0]))
  return part
}
export function glassStation(side,shot){
  const p={...shot,eye:register(side,shot.eye),target:register(side,shot.target)}
  if(shot.up)p.up=register(side,shot.up,true)
  return p
}
// Retain the reachable eye for the visitor just behind the choir loft.
// The photograph has its own calibrated eye, not a walking position.
export function visitorStation(shot,i){
  const registered=registerStation(shot,i)
  if(i===241)registered.eye=shot.eye
  return registered
}
export function registerStation(shot,i){
  const side=((i>=240&&i<=249)||(i>=272&&i<=279))?-1:((i>=250&&i<=259)||(i>=264&&i<=271))?1:0
  return side?glassStation(side,shot):shot
}
