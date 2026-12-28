import {MathUtils} from 'three'
import cheek from './spill-face.json'

const {smoothstep}=MathUtils
export const spillStart=-4.67,spillEnd=-1.16
// Keep lowerOffset in falls-water.js in step with this lip.
export const spillSetback=n=>2.39*smoothstep(-n,1.3,4.5)
  +3.54*smoothstep(n,-4.12,-1.24)*(1-smoothstep(n,-.91,.58))
export const spillOffset=n=>-1.49*(1-smoothstep(n,-3.87,-.14))-spillSetback(n)

// A heightfield alone misses the undercut. Bound the rendered crown
// (including grass and edge scatter) from the same downstream stations.
const front=cheek.top.map((_,i)=>60+.01*Math.max(...cheek.cm.map(row=>row[i])))
export function spillFloor(e,n){
  if(n< -7.94||n> -1.65||e<59.21||e>66.9)return 0
  const i=MathUtils.clamp(Math.round(8*(n+7.2)),0,42)
  const outer=smoothstep(-n,4.21,4.79)
  if(e<front[i]-3.22||e>front[i]+.56+.91*outer)return 0
  // Towards the walking trail the older outcrop stands higher. Only
  // its loose lower stones extend beyond the surveyed crown.
  const height=.36+.01*cheek.top[Math.max(0,i-1)]+.62*smoothstep(-n,6.74,7.33)
  return height-2.28*smoothstep(e-front[i],.69,1.38)
}

// Two centimetric samples of the same edge can land on different
// depths of the upright turf. Leave space for the measured brow above
// the trough, but retain the strip supporting the actual wet approach.
function spillBank(e,n,h){
  if(e<=46||e>=62||n< -13.5||n>=-4.32)return h
  const top=9.53-.077*(e-48)-.37*smoothstep(e,50,53.46)
    -.61*smoothstep(e,55.88,58.89)-.24*smoothstep(e,58.12,61.84)
  const limit=top+.096*Math.cos(e*3.27+n*1.31)+.059*Math.sin(e*.87-3.52*n)
    +.26*smoothstep(-n,7.5,9.54)
  const toe=9.59-.043*(e-46)-1.35*smoothstep(e,57.16,58.86)
  const inland=1-smoothstep(-n,7.88,12.26)
  const water=5.24+1.59*(1-smoothstep(e,46.52,55.81))
  const shore=smoothstep(-n,4.38,5.92)*(1-smoothstep(-n,5.92,7.71))
  const edge=smoothstep(e,46.7,49.32)*(1-smoothstep(e,59.12,61.84))
  const cover=edge*inland*smoothstep(-n,4.32,5.32)
  const prior=h+cover*Math.min(0,Math.max(limit,toe-.12*(1-shore))-h)
  const turn=8.71-.069*(e-49.25)-.23*smoothstep(e,53.21,56.21)+.39*smoothstep(-n,8.41,10.)
  const clear=smoothstep(-n,water+.13,water+1.13)*(1-smoothstep(-n,8.94,11.97))
  const cut=clear*smoothstep(e,46.88,49.49)*(1-smoothstep(e,57.17,59.07))
  return prior+cut*Math.min(0,turn-prior)
}

// Local correction on the lower, southern spillway. Keep the original
// acceptance heights for the scatter sequence used by both banks.
export function gradeSpill(falls,lattice){
  const west=46,north=4,step=falls.step,size=1+24/step,rows=1+18/step
  const prior=new Float32Array(size*rows)
  for(let j=0;j<rows;j++){
    const n=north-j*step
    const start=(west-falls.e+(falls.n-n)*falls.nx)/step
    prior.set(falls.heights.subarray(start,start+size),j*size)
    if(n< -4.32)for(let i=1;i<size-1;i++){
      const k=start+i
      falls.heights[k]=spillBank(west+i*step,n,falls.heights[k])
    }
    if(n< -11)continue
    // Sight lines through the first rapid meet the high south bank
    // before reaching the water. Lower the scarp only as far as the
    // dry edge of the walking path. The smaller steps are rock meshes.
    const shoulder=smoothstep(-n,.11,.73)*(1-smoothstep(-n,6.39,8.37))
    if(!shoulder)continue
    const lip=59.58-.43*n+spillOffset(n)
    for(let i=1;i<size-1;i++){
      const e=west+i*step
      if(e<=55)continue
      const inner=smoothstep(e,55.01,56.82)*(1-smoothstep(e,66.32,68.45))
      if(!inner)continue
      const east=smoothstep(e,60.41,62.12)
      const bank=5.33+.56*Math.max(0,-n-2.22)+.21*(1-east)
      const slab=8.24-3.82*smoothstep(e,lip-.34,61.38)
        -(.19+.21*east)*smoothstep(n,-4.49,-2.15)*smoothstep(e,56.36,58.78)
      const edge=.089*Math.sin(e*3.2+n*1.14)+.071*Math.cos(n*3.23-e*1.43)
      // The front overhangs an undercut toe, visible in views 83 and
      // 84. Keep the coarse terrain behind the stereo surface there.
      const shift=1.12*smoothstep(-n,3.56,5.79)
      const cliff=smoothstep(e-shift,61.52,63.14)*smoothstep(-n,1.93,2.97)*(1-smoothstep(-n,4.28,7.21))
      const groove=.64*smoothstep(n,-1.81,-1.27)*(1-smoothstep(n,-.46,-.12))
        *smoothstep(e,55.04,55.48)*(1-smoothstep(e,57.09,58.72))
      const cap=Math.max(bank,slab)+edge-2.43*cliff
      const k=start+i
      // Retain the bank up to the last wet lane on the uppermost step.
      const turn=smoothstep(-n,4.58,5.08)*(1-smoothstep(e,57.4,58.1))
      falls.heights[k]+=shoulder*inner*(1-turn)*Math.min(0,cap-falls.heights[k])-groove
      // The dry grass at the bottom of the cut was occluding the dark
      // recess in both downstream photographs. The new tilted bank spans
      // the undercut. Retain the walking track and the lip of the rapid.
      const exposed=smoothstep(e,61.72,63.28)*(1-smoothstep(e,66.4,69.44))
      const seat=smoothstep(-n,1.8,2.88)*(1-smoothstep(-n,4.19,6.87))
      const toe=2.16+.83*smoothstep(e,64.28,67.3)+.68*edge
      falls.heights[k]+=exposed*seat*Math.min(0,toe-falls.heights[k])
      // The last 0.6 m of the old raster still crossed the lower joint
      // beneath the small moss shelf, between the two framing blocks.
      const slot=smoothstep(e,61.19,62.05)*smoothstep(-n,2.08,2.77)
      const foot=slot*(1-smoothstep(-n,3.66,4.32))
      falls.heights[k]+=foot*Math.min(0,2.13+.29*edge-falls.heights[k])
      // Carry the turf back from the tilted crown. Stop short of the
      // actual trail, the submerged toe and the shallow stream to the west.
      const s=(e-63-n-3)*Math.SQRT1_2,r=(e-63+n+3)*Math.SQRT1_2
      const radius=.31*smoothstep(s,1.31,3.36)+.69*smoothstep(s,3.47,5.44)
      const land=radius-r+.47*smoothstep(s,5.21,6.58)
      const join=smoothstep(land,.77,2.12)*smoothstep(s,.31,1.86)
      const margin=n+9.91-.255*(e-65.05)
      const patch=join*smoothstep(margin,.98,2.21)*(1-smoothstep(e,67.4,69.91))
      const shoulderTop=6.77+.86*smoothstep(s,.56,3.16)+.38*smoothstep(s,3.89,5.46)
      const back=shoulderTop-.96*(1-smoothstep(land,.28,1.12))+.16*Math.min(2,land)+.49*edge
      falls.heights[k]+=patch*Math.max(0,back-falls.heights[k])
    }
  }
  const old=lattice(west,north,size,rows,step,prior)
  return (e,n)=>old.contains(e,n)?old.sample(e,n):undefined
}
