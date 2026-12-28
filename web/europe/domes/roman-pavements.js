// Paving observed in the church itself. See scripts/europe/domes/marble.py
// for control points, floor intersections and the grille homography.
import { PI, TAU, tex } from './stonework.js'
import { annulus, pair, slab } from './sanctuary.js'
import stations from '../../../scripts/europe/domes/roman_stations.json'

const radii=stations.find(s=>s.key==='loretoin_0').floorRadii
const grey=0x565956,light=0xbebbb1

export function loretoWheel(b,cx){
  // The two broad concentric rims are continuous across the centre aisle.
  // The eight arms repeat the measured door-side tapered frame, with a
  // second roundel visible on the far side towards the sanctuary.
  const [outer,border,inner,core]=radii
  for(const [r,t,m] of [[outer,border,grey],[border,inner,light],
    [inner,core,0x595952],[core,0,0xb9b6ab]])annulus(b,cx,0,.001,r,t,m,96)
  for(let i=0;i<8;i++)b.frame(cx,0,i*PI/4,()=>{
    function frame(x,d,y,w,x1,d1,y1,w1,m){
      const ring=(x,d,y,w)=>[[x,.001,-d],[x,.001,d],[y,.001,w],[y,.001,-w]]
      const a=ring(x,d,y,w),bdr=ring(x1,d1,y1,w1)
      for(let j=0;j<4;j++){
        const k=(j+1)%4
        b.surface([a[j],a[k],bdr[k],bdr[j]],m)
      }
    }
    // The narrow white field between the two outlines is exposed marble,
    // so stone joints remain visible where the radial bands cross a slab.
    frame(1.665,.439,4.718,1.538,1.756,.369,4.625,1.409,grey)
    frame(1.963,.318,4.452,1.212,2.083,.235,4.331,1.068,0x615f58)
    const x=3.791
    for(const [r,t,m]of [[.651,.564,grey],[.564,.339,light],[.339,.264,grey],[.264,0,0xd3cabc]]){
      annulus(b,x,0,.0022,r,t,m,56)
    }
  })
  // The first two cross strips span the octagon to the inner stone
  // border, then the field runs into the parallel-sided opening. Lay
  // them flush with the circular stones so the far sightline from the
  // door never encounters two coincident layers in the depth buffer.
  const lane=tex('laneL',0xffffff,([x,,z])=>[.5+z/7.332,(x-14.718)/6.948])
  const edge=(x,w)=>[[x,.0034,-w],[x,.0034,w]]
  const first=edge(14.718,3.666),turn=edge(16.139,2.245),last=edge(21.666,2.245)
  b.surface([...first,...turn.slice().reverse()],lane)
  b.surface([...turn,...last.reverse()],lane)
}

// In Nicholas Gemini's view the ironwork fills the frame. The blue-grey
// inscription is cropped on three sides. Only the uninterrupted legible
// arc is projected. Never mirror or complete the missing letters.
function grille(b,cx){
  const radius=.862
  function photo([x,,z]){
    const u=z/radius,v=(cx-x)/radius
    const d=1-.02727365*u-.23862452*v
    return [(.34117707*u-.14508841*v+.50016)/d,1-(.00416225*u+.28739688*v+.44157091)/d]
  }
  const iron=tex('grate',0xfff9f0,photo,1.178)
  const pt=(a,r)=>[cx+radius*r*Math.cos(a),.014,radius*r*Math.sin(a)]
  const cuts=[0,.194,.38,.56,.69,.809,.929,1.026,1.089,1.151,1.207,1.272,1.339,1.407,1.475,1.51,1.525,1.544,1.566,1.599]
  for(let i=0;i<144;i++){
    const a=(i-72)*TAU/144,t=a+TAU/144
    const inscription=a>=-1.299&&t<=1.264
    for(let j=1;j<cuts.length;j++){
      const r=cuts[j-1],s=cuts[j]
      if(r>=1.207&&!inscription)break
      const q=[pt(a,r),pt(t,r),pt(t,s),pt(a,s)]
      if(!r)q.shift()
      // Clip at the real photograph edge. The unlettered backing ring
      // shows wherever even a single corner falls outside the picture.
      if(q.some(p=>photo(p).some(u=>u<.003||u>.997)))break
      b.surface(q,iron)
    }
  }
  for(const [r,t,m]of [[1.675,1.64,0x555044],[1.64,1.616,0xc49d62],
    [1.616,1.187,0x747e88],[1.187,1.158,0xac875a],[1.158,1.004,0xc4bba8],[1.004,.966,0x624f3d]]){
    annulus(b,cx,0,.012,r*radius,t*radius,m,144)
  }
}

const porphyry=['rossoA','rossoA1','rossoA2','rossoA3']
function aislePanel(b,x,index){
  // Left and right veins are two separate slabs visible in the photo.
  // Keep their meeting line, also in the secondary fields under the pews.
  for(const side of pair){
    const k=(index+(side<0?0:1))%4
    slab(b,x,.477*side,.005,2.576,.949,tex(porphyry[k],0xf6ead9))
    slab(b,x+.161*side,0,.007,.021,1.911,0xb48d52)
  }
  slab(b,x,0,.006,.353,1.91,0x514a42)
  const map=tex('medallionA',0xfff5e8,([a,,z])=>[.508+z*.663,.507+(a-x)*.713])
  annulus(b,x,0,.008,.639,0,map,56)
  annulus(b,x,0,.009,.665,.607,0x554c42,56)
}

export function agneseFloor(b,cx){
  slab(b,cx,0,-.019,32,33,0x736859)
  // From the oblique view by Chabe01. A pale passage separates the
  // dark breccia beneath the benches and the grey-green perimeter.
  const far=[['neroA','neroA1'],['neroA2','neroA3']]
  for(const s of pair)for(const t of pair){
    b.frame(cx,0,Math.atan2(t,s)-PI/4,()=>{
      for(let j=0;j<5;j++){
        const x=1.256+(j+.5)*1.691
        slab(b,x,3.468,-.009,1.679,4.171,tex(far[0][j%2],0xfff4e3,null,1.4))
        slab(b,x,6.411,-.009,1.679,1.144,tex('biancoA',0xfff7ea))
        slab(b,x,7.936,-.009,1.679,1.152,tex(far[1][j%2],0xfff4e3,null,1.25))
        slab(b,x,9.112,-.009,1.679,.974,tex('biancoA',0xfff7ea))
      }
      for(const [z,w,m]of [[5.546,.037,0xcbae82],[5.695,.252,0x575353],
        [7.137,.307,0x59544f],[7.31,.049,0x332e2c],[8.573,.061,0x393431]]){
        slab(b,5.486,z,-.005,8.445,w,m)
      }
    })
  }
  // The outward-facing ports and the central aisle have matching stone
  // borders. Their hidden continuations are estimated from the visible bay.
  for(const a of [0,PI/2])b.frame(cx,0,a,()=>{
    for(const s of pair){
      for(const [z,w,m]of [[1.091,.231,0x4e4948],[.968,.026,0x9f8055],
        [1.187,.027,0xa5875c],[1.313,.211,0xb9ac9b],[1.442,.047,0x463e36]]){
        slab(b,0,s*z,.004+(a===0?.0007:0),18.857,w,m)
      }
      b.frame(0,0,s<0?PI:0,()=>{
        for(let i=0;i<3;i++){
          const x=2.707+i*2.581
          if(a===0&&s>0&&i===2)slab(b,x,0,.006,2.58,1.91,tex('aisleA'))
          else aislePanel(b,x,(i+(a===0?0:2)+(s===1?0:1))%4)
        }
      })
    }
  })
  grille(b,cx)
}
