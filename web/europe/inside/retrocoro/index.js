// Plan V, ten registered piers. Preserve the established seats on the
// inside and the clear space at the axis of the ambulatory. The remaining
// four of the nine bays are integrated into the organ galleries.
import {cutter,crown,ivory,cream,shade} from './work.js'
import {frieze} from './frieze.js'
import {grilles} from './grille.js'

const origin=130.89,radius=9.51
const station=radius*Math.PI/2
const spans=[
  [3,station+origin-130.457,5.434,7.968],
  [4,7.938,5.143,7.692],
  [5,0,5.726,8.232],
  [6,-7.938,5.143,7.692],
  [7,-station-origin+130.457,5.434,7.968]
]
export function retroBlocks(x,z){
  // The iron gate is recessed by the axis. Use the moulding at the
  // nearest outer edge, with a short run back to the stalls at 140.55.
  if(x<126.4||x>141.3)return false
  const a=Math.abs(z)
  if(x>139.8&&a<1.15)return x<140.596
  return Math.hypot(Math.max(x-origin,0),a)<radius+.579
}
export function transverse(mid){
  return (u,h,d)=>{
    const s=mid-u,q=Math.abs(s)
    const a=Math.min(q,station)/radius
    return [origin+(radius+d)*Math.cos(a)-Math.max(q-station,0),
      h,Math.sign(s)*(radius+d)*Math.sin(a)]
  }
}

function casing(t,span,w){
  const {run,slab,surface}=t
  // Close the screen on its rear edge. The dark return behind each
  // grille remains visible through the real spaces between its bars.
  slab(0,.003,span,5.038,-.214,-.339,shade)
  surface('stone',23,1,(u,v)=>[(.5-u)*span,.003+5.034*v,-.339,.571],cream)
  for(const side of [-1,1]){
    slab(side*(w+span)*.25,.029,(span-w)*.5+.072,4.953,.03,-.244,cream)
  }
  run(0,span,[[2.883,-.255,.45],[2.883,.175,.54],[2.914,.218,.79],
    [2.932,.264],[2.976,.251],[3.01,.29],[3.059,.314],[3.09,.287],
    [3.133,.302],[3.159,.097,.69],[3.17,-.254,.57]],crown)
  run(0,span,[[4.816,-.243,.46],[4.816,.146,.66],[4.841,.219,.94],
    [4.889,.328],[4.932,.34],[4.984,.392],[5.053,.399],[5.086,.403,.94],
    [5.086,-.353,.81]],ivory)
  // Narrow contact shadows in the projecting ledges.
  for(const h of [2.947,4.984]){
    slab(0,h,span,h+.019,h>4?.398:.273,.192,cream)
  }
}

export function retrocoro(k){
  for(const [id,mid,width,span]of spans){
    const place=transverse(mid)
    const t=cutter(k,place,id===5?2.841:id===4||id===6?2.606:2.785)
    casing(t,span,width)
    grilles(t,width/5.426,span,id===5)
    frieze(t,id,width,3.087,4.948,.102)
  }
}
