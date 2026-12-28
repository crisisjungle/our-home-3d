import {mix} from '../../vitus/mesh.js'
import {slot} from './relief.js'

// The steep lower slope of #75003 projects onto the white wall in
// the aerial texture. Re-use the survey triangles (29678–82, 29710–11)
// and the tile fields visible immediately east of the S23 dormer.
// Positive vertical offset is 12 mm. The original mesh stays pickable.
const A=[-562.5,32.68,-233.65],B=[-527.8,33.37,-231.45]
const C=[-562.2,33.62,-234.1],D=[-527.8,33.79,-231.7]
const K=[-562.2,33.76,-234.2]
const E=[-561.8,35.34,-234.95],F=[-528.7,35.33,-232.55]
const G=[-559,37.93,-238.8],H=[-530.75,37.74,-236.45]

function course(b,[a,c,l,r],n,light,upper){
  // Split each strip on the same diagonal as the two surveyed
  // triangles. A bilinear patch would cut through the original slope.
  function point(s,t){
    const low=s+t<=1
    const p=low?a:r,x=low?c:l,y=low?l:c
    return p.map((v,i)=>v+(x[i]-v)*(low?s:1-s)+(y[i]-v)*(low?t:1-t)+(i===1?.012:0))
  }
  const uv=(s,t)=>{
    // Coordinates in the 6016 px original. Preserve the staggered tile
    // joints and the projected direction of the side ridges.
    const x=4080+(upper?mix(299,181,t)+s*329:mix(549,533,t)+s*346)
    const y=540+(upper?mix(151,59,t):mix(249,204,t))
    return [(x*960/6016-54)/787,(y*960/6016-64)/413]
  }
  for(let j=0;j<n;j++){
    const s=j/n,q=(j+1)/n
    const strip=(a,c,d,e)=>{
      const points=[a,c,d,e].map(([u,v])=>point(mix(s,q,u),v))
      const tex=[a,c,d,e].map(([u,v])=>uv(u,v))
      if(a[1]===e[1])points[3]=null
      if(c[1]===d[1]){points[2]=points[3];points[3]=null;tex[2]=tex[3]}
      b.face('smir',...points,light,tex)
    }
    strip([0,0],[1,0],[1,1-q],[0,1-s])
    strip([0,1-s],[1,1-q],[1,1],[0,1])
  }
}

// The five triangles at the front of Bašta follow IPR #75106
// (30521–25). The second roof strip comes from the summer 2026
// orthophoto. Keep the main ridge and leave the chimney out of the UVs.
function bastaRoof(b){
  const pts=[[-526,27.42,-236],[-520.9,29.95,-235.7],[-517.2,27.48,-235.5],
    [-525.95,27.28,-238.85],[-520.95,29.5,-242.95],[-520.5,29.71,-243.35],[-519.95,29.95,-243.8]]
  const samples=[[35,101],[101,137],[168,109],[38,95],[105,49],[109,41],[113,36]]
  for(const ids of [[0,1,3],[4,3,1],[5,4,1],[6,5,1],[1,2,6]]){
    const tex=ids.map(i=>slot('roof',samples[i][0]/195,samples[i][1]/187))
    const corners=ids.map(i=>[pts[i][0],pts[i][1]+.013,pts[i][2]])
    b.face('westParts',...corners,null,1.251,tex)
  }
  b.line('tile',pts[1],pts[6],.064,6,.968)
}

export function westRoof(b){
  bastaRoof(b)
  course(b,[A,B,C,D],14,.877,false)
  b.face('tile',...[K,C,D].map(([x,y,z])=>[x,y+.012,z]),null,.764)
  course(b,[K,D,E,F],14,.959,false)
  course(b,[E,F,G,H],14,1.032,true)
  for(const d of [.051,.158]){
    const p=([x,y,z])=>[x,y-d,z+.118]
    b.line('timber',p(E),p(F),.081,6,.76)
  }
}
