import {MathUtils} from 'three'
import profile from '../../scripts/iceland/reconstruction/tooth-profile.json'
import tip from './moss-rim.json'
import {random} from '../outside-art.js'

const {lerp,clamp,smoothstep}=MathUtils
const layers=profile.stations
const dz=layers[1][0]-layers[0][0]
function brow(n){
  const t=clamp((n-tip.n)/tip.dn,0,tip.west.length-1.001)
  const i=Math.floor(t)
  return lerp(tip.west[i],tip.west[i+1],t-i)
}

// Smooth scatter in the local surface coordinates. Repeating a single
// row of cracks along the cap produced tall straight ribs in raking light.
function pillows(n,t){
  const x=Math.floor(n),z=Math.floor(t)
  const rand=(i,j)=>{
    let h=Math.imul(i-7,138117)^Math.imul(j+63,291857)
    h=Math.imul(h^(h>>>13),194293413)
    return (h>>>9)/8388608-.5
  }
  const a=smoothstep(n-x,0,1),b=smoothstep(t-z,0,1)
  return lerp(lerp(rand(x,z),rand(x+1,z),a),lerp(rand(x,z+1),rand(x+1,z+1),a),b)
}

function hummock(n,t){
  const m=n+.075*pillows(4.65*n,5.53*t)
  return .092*pillows(m*5.79-.73*t,t*5.18+.91*m)
      +.044*pillows(m*11.8+1.81*t,t*13.14-2.68*m)
      +.014*pillows(m*26.6-9.2*t,t*29.4+11.44*m)
}

// At each height the frontal edge was measured from downstream and
// its protrusion constrained by photos looking north and south.
// The camera sees a different line on the rock at every height.
function section(u,h){
  const k=clamp((h-layers[0][0])/dz,0,layers.length-1.00001),j=Math.floor(k)
  const v=(layers[0].length-4)*clamp(u,0,.99999),i=3+Math.floor(v)
  const read=col=>lerp(layers[j][col],layers[j+1][col],k-j)
  const n=lerp(read(1),read(2),u)
  return [lerp(read(i),read(i+1),v%1),n]
}

export function mossShoulder(xyz,weather,indices,height,joints,chart){
  const rng=random(958164)
  const rows=241,cap=40,span=rows+cap+4,side=19,width=80,cols=width+side*2
  const start=xyz.length/3
  Object.assign(chart,{start,cols,span,i0:8,i1:cols-8,j0:48,j1:rows})
  const sections=[]
  for(let i=0;i<=cols;i++){
    const t=(i-side)/width,u=clamp(t,0,1)
    const edge=Math.abs(t-u)*width/side
    const lip=19.204+.066*Math.sin(u*5.52)+.03*Math.sin(u*14.23+.7)
        -.059*Math.exp(-(((u-.51)/.053)**2))-.27*edge
        +.031*Math.sin(23.91*u)+.014*Math.cos(57.41*u)
    const slice={north:section(u,lip)[1],face:[],shelf:[]}
    const sweep=(u-.5)*2.07+.181*(2*u-1)**7+.037*(2*u-1)**13+(t<0?-1:1)*2.47*edge
    if(t>.02&&t<.99)sections.push(slice)
    let crown=0,crest=0
    for(let j=0;j<span;j++){
      const up=Math.min(1,j/rows),top=clamp((j-rows)/cap,0,1)
      const h=lerp(9.28,lip,up),[depth,station]=section(u,h)
      const curve=(t<0?-1:1)*.165*Math.sin(edge*2.82)
      const a=station+curve-.06*top+.011*top*Math.sin(16.8*top+14.1*u)
      const [r,base]=joints(a*2.73+h*.41,h*1.87-a*.15)
      const [f,seed]=joints(a*8.41+.39*h,h*6.71-.18*a)
      const gap=1-smoothstep(r,.009,.12)
      const slit=1-smoothstep(f,.015,.115)
      const cave=1-smoothstep(h,12.1,14.81)
      const furrow=.033*Math.cos(a*17.1+.77*h)+.025*Math.sin(9.13*a-h*.87)
      const cleft=.081*(base-.51)+.041*(seed-.45)-.05*gap-.024*slit+.013*(rng()-.5)
      const coal=.21*Math.cos(h*3.84-.31*a)+.31*Math.sin(h*1.28+a*2.22)+.11*gap
      const fringe=smoothstep(h,17.5,18.92)
      const growth=hummock(a,h-19.2)*smoothstep(h,12.51,15.89)
      let n=a+.004*(rng()-.5)+.007*Math.cos(a*3.17+h*4.41)
      let e=depth+cleft*(1-.81*fringe)+furrow+.86*growth-.73*cave+coal*cave
      e-=edge*(e+.49)
      let y=h+(.014*(rng()-.5)+.019*(seed-.5))*(1-.79*fringe)+.26*fringe*growth
      let arc=y-19.21
      if(j===rows){crown=e;crest=y}
      if(j>rows){
        // The back of the moss has a re-entrant notch. Keep the
        // spacing uniform at the front so the narrow trickles can
        // follow the same ledge without a kink in the velocity.
        const back=brow(n)
        e=lerp(crown,Math.min(back-.57,crown-.36),top)+.006*Math.sin(Math.PI*top)*(rng()-.5)
        const d=crown-e
        const wrap=crest-19.21
        arc=wrap+d
        const cushion=hummock(n,arc)
        const damp=.019*Math.cos(6.91*e-3.59*n)-.009*Math.sin(16.12*n+3.71*e)
        const fold=smoothstep(d,.0,.28)
        const jitter=(cushion-hummock(n,wrap)*(1-fold))*(.26+fold)
        const lobe=.119*Math.cos(3.12*e-2.76*n)+.05*Math.cos(7.41*e+6.47*n)
        const dome=19.443+.57*lobe+damp-.28*edge-.17*smoothstep(-n,9.19,9.64)
        const crownY=lerp(crest,dome,smoothstep(d,0,.53))+jitter
        y=crownY-.52*smoothstep(back-e,-.169,.39)
        if(j>rows+cap)y=lerp(y,Math.min(y-.17,height(e,n)-.27),(j-rows-cap)/3)
      }
      // The measured sections end at u=0. Ruffle the unobserved wet
      // return around the south slot. Keep every frontal section fixed.
      if(t<0&&h>18.7){
        const lip=smoothstep(edge,.0,.28)*smoothstep(h,18.7,19.09)
        const bite=.062*Math.sin(8.54*e+3.79*a)+.047*Math.cos(15.1*e-2.6*a)
        const notch=.051*(base-.51)-.02*slit+.42*hummock(e,n+.77*h)
        y+=lip*(bite+notch)
        n+=lip*(notch-.24*bite)
      }
      if(i===0||i===cols||!j)y=Math.min(y,height(e,n)-.15)
      const wet=Math.max(0,(h-10.84)*.53)
      const shade=(.92-.27*cave)*(.99-.29*gap-.13*slit)
      xyz.push(-e,y,n)
      // A continuous coordinate across the lip lets the small moss fibres
      // turn the corner without projecting a vertical strip onto the shelf.
      weather.push(shade,.5+sweep/7.6,arc-18,wet+32)
      if(j<=rows)slice.face.push([e,n,y])
      if(j>=rows&&j<=rows+cap)slice.shelf.push([e,n,y])
      if(i<cols&&j<span-1){
        const v=start+i*span+j,w=v+span
        indices.push(v,w,v+1,v+1,w,w+1)
      }
    }
  }
  return sections
}

