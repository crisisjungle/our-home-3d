import {LatheGeometry,Vector2} from 'three'
import {tie} from './lift.js'

// Units are multiples of the inflated radius. Keep the crown and rolled
// lip at the exact contact points used by the tension solver and winch.
const profile=[
  [0,-tie],[.105,-tie],[.114,-1.29],[.054,-1.221],[.056,-1.188],
  [.11,-1.136],[.225,-1.064],[.412,-.885],[.633,-.651],[.808,-.408],
  [.931,-.155],[.993,.092],[1,.25],[.965,.471],[.85,.7],
  [.667,.887],[.441,1.025],[.228,1.095],[0,1.12]
]
export function envelope(segments=20){
  const geometry=new LatheGeometry(profile.map(([r,h])=>new Vector2(r,h)),segments)
  // All copies of the poles meet at the same point in a lathe. Give them
  // identical normals so a glancing reflection does not split into a star.
  const n=geometry.attributes.normal
  for(let i=0;i<n.count;i+=profile.length){
    n.setXYZ(i,0,-1,0)
    n.setXYZ(i+profile.length-1,0,1,0)
  }
  return geometry
}

// Three levels share the same surface and normals. At small projected
// diameters the rolled lip occupies less than one pixel.
export function envelopeIndices(model,segments){
  const stride=profile.length,indices=Array.from(model.index.array),full=indices.length
  function append(sides,rings){
    const start=indices.length
    for(let i=0;i<sides;i++){
      const left=Math.round(i*segments/sides)*stride,right=Math.round((i+1)*segments/sides)*stride
      for(let j=1;j<rings.length;j++){
        const a=rings[j-1],b=rings[j]
        if(a!==0)indices.push(left+a,right+a,left+b)
        if(b!==stride-1)indices.push(right+a,right+b,left+b)
      }
    }
    return indices.length-start
  }
  const coarse=append(Math.ceil(segments/2),[0,2,4,6,8,9,11,13,14,15,16,18])
  const far=append(8,[0,6,9,12,14,16,18])
  return {indices,full,coarse,far}
}
