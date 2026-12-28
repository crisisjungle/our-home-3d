import {MathUtils} from 'three'

// Scarp behind the old crossing. The 2021 orthomosaic constrains its
// curved toe. Crest heights are estimates from the opening in view 135,
// not survey elevations. Blend the back into the undisturbed hillside.
const anchors=[
  [-46.2,-.75,22.27],[-42.5,.31,22.66],[-39,1.13,23.42],[-36.7,1.78,24.03],
  [-34.1,2.42,24.38],[-32.3,3.25,24.47],[-30.9,3.97,24.29],[-28.8,4.59,24.15],
  [-26.4,4.86,23.96],[-23.6,5.03,23.67],[-21.4,5.26,23.12],[-18.7,5.62,21.87]
]
const {lerp,smoothstep}=MathUtils

function profile(e){
  let i=1
  while(i<anchors.length-1&&anchors[i][0]<e)i++
  const [a,n,y]=anchors[i-1],[b,m,z]=anchors[i]
  const u=(e-a)/(b-a)
  return [lerp(n,m,u),lerp(y,z,u)]
}

export function bankFloor(e,n){
  if(e< -46.6||e> -18.3||n< -3.1||n>15.8)return 0
  const [toe,crest]=profile(e)
  const d=n-toe
  if(d< -2.39||d>10.1)return 0
  const cap=lerp(crest+.57,23.51,smoothstep(d,2.28,10.1))
  return lerp(20.97,cap,smoothstep(d,-2.38,.25))
}

export function bridgeBank(patch,ground,joints){
  patch(169,46,(s,v)=>{
    const e=lerp(-46.2,-18.7,s)+.066*Math.cos(51.*v+12.1*s)
    const [toe,crest]=profile(e)
    const t=Math.min(1,v/.61),back=Math.max(0,(v-.61)/.39)
    const [split,light]=joints(.79*e+.26*t,2.41*t+.08*e)
    const [line,tone]=joints(e*2.38,6.74*t+.31*e)
    const fissure=.22*(1-smoothstep(split,.02,.19))+.093*(1-smoothstep(line,.0,.12))
    const relief=.29*(light-.5)+.17*(tone-.5)-fissure
    const fan=1.38+.47*Math.cos(e*1.26)+.23*Math.sin(2.87*e)
    const n=toe+1.24*t-fan*(1-t)**2+relief+.124*Math.cos(2.51*e)+8.42*back
    const high=crest+.122*Math.sin(2.96*e)+.061*Math.sin(6.32*e+2.1*v)
    const bed=ground(e,n)
    const front=lerp(19.53,high,t)+relief+.063*Math.cos(29.2*t+1.65*e)
    const edge=smoothstep(s,.0,.35)*(1-smoothstep(s,.809,1))*smoothstep(v,0,.072)
    const top=lerp(front,bed-.16,smoothstep(back,.0,1))
    const y=lerp(bed-.16,top,edge)
    const mass=.38*(tone-.49)+.21*Math.cos(.93*e+3.41*t)+.22*Math.cos(1.78*e)
    const turf=smoothstep(v+.3*mass,.50,.722)
    const cover=1-edge*(1-turf)*smoothstep(dry(e,v,mass),.0,.19)
    return [e,n,y,96+y-19.82,cover]
  })
}

function dry(e,v,mass){
  return .35+mass*.17-(1-smoothstep(v,.08,.32))*(.21+.24*Math.cos(e))
}
