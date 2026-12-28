// The shoulder of the upper fall seen through the notch in #32, #68,
// #106 and from behind in #145. The first sill runs NE, the lower lip
// ESE. The submerged bed and the parts behind the spray are inferred.
// All distances are in local metres and durations in seconds.
import {MathUtils} from 'three'
import {chuteRim} from './south-chute.js'

const {smoothstep:s,lerp,clamp}=MathUtils
const bell=(x,r)=>Math.exp(-(x*x)/(r*r))
export const stepped=n=>s(n,4.46,5.32)*(1.-s(n,7.29,8.16))
export const outletRim=n=>3.98+.211*(n-6.09)+.073*Math.cos(4.58*n)+.032*Math.sin(12.29*n)
export const outletHead=(n,stage)=>18.48+(stage===2?.53:stage===1?.238:0)
  +.099*Math.cos(3.07*n-.48)+.041*Math.sin(8.9*n)
const lip=n=>2.34+.17*(n-6.14)+.081*Math.cos(5.4*n)
const offset=(n,e)=>1.01*(1.-s(e,lip(n)-.42,outletRim(n)+.03))+.063*Math.cos(1.51*e+1.43*n)
export function bend(n,e){
  return n-offset(n,e)*(1.-s(e,outletRim(n)-.15,outletRim(n)))
}
export function profile(n,x,stage){
  const crest=19.62+(stage===2?.25:stage===0?-.066:.032)+.046*Math.sin(n*4.92)
  const t=(x-lip(n))/(outletRim(n)-lip(n))
  // Ballistic drop into a short hydraulic jump followed by the roll
  // into the big pool. The first impact is upstream of the second lip.
  const u=clamp(t/.765,0,1)
  const hit=.173*bell(t-.82,.11)*(1-s(t,.85,1))
  return lerp(crest,outletHead(n,stage),u*u)+hit-.082*s(t,.68,.77)*(1-s(t,.79,.94))
}
export function upperPoint(n,e,u,stage){
  const mix=stepped(n)*s(u,.01,.45)
  const lane=bend(n,e)
  return [lane,profile(n,e,stage),mix]
}

// Carve the old half-metre triangles behind the new two-step bank. The
// same triangles feed flight, the rock contacts and underwater refraction.
// Preserve the previous sample only for deterministic debris placement.
export function gradeOutlet(tile,lattice){
  const {step,nx:w,heights:a}=tile
  const west=0,north=9,nx=1+7/step,ny=1+6/step
  const prior=new Float32Array(nx*ny)
  for(let j=0;j<ny;j++){
    const n=north-j*step,start=(west-tile.e+(tile.n-n)*w)/step
    prior.set(a.subarray(start,start+nx),j*nx)
    for(let i=1;i<nx-1;i++){
      const e=west+i*step,center=5.04+1.16*s(e,1.92,3.76)
      const lane=n+6.14-center
      const side=1.-s(Math.abs(n-center),.99,1.72)
      const cap=18.82-1.08*s(e,1.91,3.46)-7.72*s(e,3.24,4.51)
      const cut=s(e,.52,1.89)*(1-s(e,4.54,6.11))*side
      const k=start+i
      a[k]=lerp(a[k],Math.min(cap-.12*bell(lane-6.14,.64),a[k]),cut)
    }
  }
  const old=lattice(west,north,nx,ny,step,prior)
  return (e,n)=>old.contains(e,n)?old.sample(e,n):undefined
}

// Connect the inner sill to the river floor and the wetted undercut. The
// dip is steeper than the upstream surface. It is not a second water sheet.
export function outletBed(patch,soil,joints){
  patch(109,94,(u,v)=>{
    const lane=4.69+3.24*v
    const head=outletRim(lane)
    const f=Math.min(1,u/.795),foot=s(u,.795,1)
    const axis=lerp(.47,head-.109,f)
    const n=bend(lane,axis)
    const [gap,tone]=joints(axis*2.29+.41*n+foot*1.31,2.52*n-.69*axis+foot*6.3)
    const joint=1.-s(gap,.014,.176)
    const relief=.117*(tone-.5)-.091*joint+.034*Math.cos(n*7.21+4.26*axis+foot*3.68)
    const rim=1.-s(lane,5.05,5.52)+s(lane,6.91,7.33)
    const e=axis+relief*(.09+foot*.47)-foot*(.49+.12*Math.cos(n*3.7))
    const nominal=19.18-1.08*s(axis,lip(lane)-.39,head-.43)
    const support=nominal-.47*foot-7.67*foot*foot+.29*rim+relief
    const coverage=s(Math.min(v,1-v),.0,.19)*s(u,.0,.13)
    const x=e-.97*(1.-coverage)
    const bottom=soil(x,n)-.15
    const y=lerp(Math.min(bottom,support-.13),support,coverage)
    return [x,n,y,y-nominal-.22,.06+.43*rim+.15*tone]
  })
}


// Follow the already modelled eastern face of the island around the
// recess below the two channels. The exposed foot is set farther back
// than the crest in the SW slot.
export function upperLip(n,e){
  const turn=s(n,1.24,1.62)*(1.-s(n,2.47,2.88))
  const x=e+.39*bell(n+2.34,.67)+.78*bell(n+8.71,.92)
    +.38*bell(n+7.45,.51)+.17*bell(n+9.87,.49)
  const roll=.242*bell(n+1.397,.508)+.162*bell(n+1.764,.416)
    +.203*bell(n+.934,.234)+.19*bell(n+.367,.208)
  const north=3.927+.39*(n-1.97)-.222*bell(n-1.697,.162)
  return chuteRim(n,lerp(x-roll,north,turn))
}
