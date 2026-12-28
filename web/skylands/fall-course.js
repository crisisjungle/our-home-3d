// A jet is parametrised by its time of flight, not a constant vertical
// scroll. The mesh, airborne lettering and contact tests share this curve.
import {seaLevel} from './rock-surface.js'
const {sin,cos}=Math
export const jets=[
  [-.484,-.36,.64],[-.372,-.337,.72],[-.35,-.12,.89],[-.134,.185,1],
  [.168,.278,.85],[.31,.428,.75],[.438,.518,.63],
  [-.48,-.29,1.01,.47],[-.316,.013,1.14,.67],[.112,.337,1.07,.52],[.27,.47,.95,.38]
]
export const throwLength=o=>49+o.w*.29
export function jetPath(o,jet,u){
  const [a,b,speed,volume=1]=jet
  const bend=sin(u*.76)*.086+sin(u*1.27)*.033
  const drift=6*sin(a*32)+11*cos(b*14)
  return {x:o.x+u,y:o.y-.047,z:o.z+1.25,u,volume,phase:88+u+volume*17,
    drop:o.y-seaLevel+4,run:throwLength(o)*(speed+bend),slide:u*.36-9+drift}
}
export function sampleJet(q,s,t){
  const {u,phase}=q,s2=s*s
  const p=[q.x+s2*(2*cos(u*.28+s)+q.slide),q.y-q.drop*s2,
    q.z-(q.run+1.6*sin(s*6+u*.17))*s]
  if(t!==undefined){
    p[2]+=.79*s*sin(phase*1.12+s*17-t*2)
    p[0]+=s2*(2.84*sin(phase*.07+s*7+t*.49)+7.3*sin(s*6-.83*t))
  }
  return p
}

export const jetDrift=/*glsl*/`
vec3 driftJet(vec3 p,float phase,float s,float seconds){
  p.z+=.79*s*sin(phase*1.12+s*17.-seconds*2.);
  p.x+=2.84*s*s*sin(phase*.07+s*7.+seconds*.49);
  p.x+=s*s*7.3*sin(s*6.-.83*seconds);
  return p;
}
`
