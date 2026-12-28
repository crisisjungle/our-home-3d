import {bend} from '../apse.js'
import {frame,stone} from './frame.js'
import {statue} from './apostle.js'

// In plan x is measured east from the inscription and d north from
// the south wall. The five western lobes and the central turn follow
// the reprojections in station.json. The return closes at the diagonal.
const section=[
 [-.39,-.007],[-.335,.235],[-.30,.338],[-.26,.397],[-.186,.433],[-.154,.437],
 [-.196,.651],[-.19,.748],[-.153,.823],[-.11,.894],[-.063,.939],
 [0,.981],[.044,1.015],[.1,1.02],[.136,.992],[.156,.927],[.172,1.033],
 [.219,1.145],[.264,1.225],[.324,1.296],[.401,1.328],[.472,1.336],[.54,1.31],
 [.555,1.397],[.599,1.442],[.663,1.456],[.721,1.437],[.781,1.424],[.831,1.388],
 [.868,1.346],[.903,1.279],[.941,1.359],[.992,1.414],[1.051,1.417],[1.111,1.39],
 [1.16,1.323],[1.182,1.243],[1.249,1.254],[1.336,1.213],[1.414,1.149],
 [1.452,1.041],[1.47,.939],[1.551,.945],[1.629,.894],[1.666,.81],[1.676,.763]
]
const profile=[
 [0,1.254,.34],[.17,1.254,.78],[.19,1.254,1.1],[.204,1.205,.79],
 [.22,1.165,.58],[.271,1.158,.62],[.306,1.164,.77],[.347,1.222,.66],
 [.367,1.243,.79],[.407,1.247,1.03],[.456,1.235,1.09],[.52,1.181,1.33],
 [.577,1.115,.91],[.601,1.081,1.12],[.667,1.034,.74],[.736,1.02,.64],
 [.817,1.063,.73],[.843,1.116,.69],[.895,1.117,.94],[.948,1.095,1.08],
 [.984,1.018,1.27],[1.038,.99,.62],[1.079,1.025,.87],[1.122,1.037,1.13],
 [1.181,.99,.96],[1.228,.974,.78],[1.244,1,.8],[2.17,1,.94],
 [8.16,1,.99],[19.6,1,.96],[21.71,1,.92],[21.92,1.109,.72],
 [22.03,1.145,1.17],[22.22,1.107,.74],[22.85,1.23,.86],[22.99,1.225,1.16],
 [23.13,1.27,.69],[23.25,1.284,1.02],[23.58,1.283,.73],[23.61,1.27,.33]
]
export const arcAngle=.739896981
export const tablet=frame(bend,19.2,Math.PI+arcAngle)

export function respond(k){
  const ctr=bend-statue.x
  let span=0
  const rows=section.map(([x,d],i)=>{
    if(i)span+=Math.hypot(x-section[i-1][0],d-section[i-1][1])
    const shade=.72+.32*Math.min(1,d/1.38)
    return [x-ctr,d,span,shade]
  })
  k.grid('respond',section.length-1,profile.length-1,(u,v)=>{
    const [x,d,s,g]=rows[Math.round((1-u)*(rows.length-1))]
    const [y,r,j]=profile[Math.round(v*(profile.length-1))]
    const wall=1-1/(1+Math.exp((y-8)*.79))
    const low=Math.exp(-((y-2.07)**2)*.72)
    const lit=Math.exp(-((d-1.28)**2)*4.2)*low
    const gain=.067+.16*lit+.815*wall
    return [bend+x*r,y,19.2-d*r,s/17.55+.286,y/17.55,g*j*gain]
  },0xc0aaa0)
  // Narrow copper-coloured light spill to the west of the turn, as seen
  // behind the 2025 front view. It falls off before the upper stonework.
  k.grid('ashlar',8,38,(u,v)=>{
    const x=134.59+1.914*u,y=v*15.78
    const spot=Math.exp(-((x-135.484)**2*5.9+(y-3.295)**2*1.12))
    const gain=.106+2.16*spot+.861*Math.max(0,(v-.4)/.6)
    return [x,y,19.189,(x-126.6)/12.75,y/17.55,gain]
  },0xccbcae)
  // Antonio Mondragone lies left of the shaft when viewed from the
  // ambulatory. His inscription follows the diagonal, not the south wall.
  const a=stone(k,tablet)
  a.block(-3.267,-1.79,2.037,3.565,-.018,.024,0xa1998f,'stone')
  a.relief('dragon',-2.5285,1.461,2.049,1.502,.027,1.27)
}

// The diagonal wall cuts into the base. A full circle also blocks the
// narrow, photographed passage to the east of the sculpture.
const footprint=section.map(([u,d])=>[bend+(u+statue.x-bend)*1.254,19.2-d*1.254])
export function turnBlocks(x,z){
  if(z<16.96||x<135||x>138.25)return false
  let inside=false
  for(let i=0;i<footprint.length;i++){
    const [a,b]=footprint[i],[c,d]=footprint[(i+1)%footprint.length]
    const dx=c-a,dz=d-b,q=Math.max(0,Math.min(1,((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz)))
    if((x-a-q*dx)**2+(z-b-q*dz)**2<.336**2)return true
    if((b>z)!==(d>z)&&x<a+dx*(z-b)/dz)inside=!inside
  }
  return inside
}
