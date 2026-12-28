import {highRespond,uplights} from './canopies.js'
import {profile} from '../bases.js'
import config from './returns.json'
import atlas from './rosario.json'

const {X,Z,fit:[scale,datum,taper,height,recess]}=config
const start=-Math.PI*.5, sweep=.739896981-start
const footY=99/79.7*height
const clamp=t=>Math.max(0,Math.min(t,1))
function surface(u,y,size,top,s){
  const a=start+sweep*u
  const crest=Math.abs(Math.sin(Math.PI*u*6))
  const multiplier=1-(1-top)*.038*(1-crest)**2-top*recess*(1-Math.pow(crest,.57))
  const r=scale*(1-taper*u**1.8)*size/datum*multiplier
  return [X-Math.cos(a)*r,y,s*(Z+Math.sin(a)*r)]
}
// The true edge is scalloped. Stop the head before the leading torus,
// including its two ends at the intersections of the wall planes.
export function eastTurnBlocks(x,z){
  if(x<X-2.214||Math.abs(Math.abs(z)-Z)>2.214)return false
  const dx=X-x,dz=Math.abs(z)-Z
  const u=clamp((Math.atan2(dz,dx)-start)/sweep)
  return dx*dx+dz*dz<(scale*(1-taper*u**1.8)*142/datum+.291)**2
}
export function easternBends(k){
  uplights(k)
  const uv=(id,u,v)=>{
    const [w,h,x,y]=atlas[id]
    return [x+w*u,y+h*v]
  }
  for(const s of [-1,1]){
    // Plate XXVI's leading rolls are wide and nearly flat on top. The
    // six lobes emerge at the neck rather than cutting through the base.
    k.grid('rosario',120,profile.length-1,(u,v)=>{
      const [z,size,g]=profile[Math.round(v*(profile.length-1))]
      const y=z/79.7*height
      const top=clamp((z-84)/15)
      const pos=surface(u,y,size+top*(107-size)*Math.max(0,(z-97)/2),top,s)
      return [...pos,...uv('eastFoot',.05+.95*u,.063+.922*y/footY),.847+.167*g]
    })
    k.grid('rosario',120,9,(u,v)=>{
      const y=footY+(6.676-footY)*v
      return [...surface(u,y,107,1,s),...uv('eastShaft',u,v),1.]
    })
    highRespond(k,s,surface)
    if(s===1){
      const p=surface(.576,2.141,107,1,s)
      k.box('stone',p[0]-.027,p[1],p[2],.411,.089,.052,0xd1bca2,1.589)
    }
  }
}
