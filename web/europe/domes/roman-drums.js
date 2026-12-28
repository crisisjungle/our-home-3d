// The drum does not share the dome's lighting or principal point.
// Reproject across cornices, jambs, glass, frames and paired pilasters in
// a single coordinate system. A separate overlay would double each window.
import { PI,tex,frame } from './stonework.js'
import { pilaster } from './sanctuary.js'
const oct=PI/4
const sides=[-1,1]

export function agnesePlate(cx){
  return tex('drumA',0xffffff,(_,j,x,y,z)=>{
    const r=Math.hypot(x-cx,z)
    const f=Math.min(944.439/(y-1.63),468/r)
    return [(470+(z-.2014)*f)/942,(471-(x-cx+.0518)*f)/942]
  })
}

// Mattis' view includes two complete opposite bays and a partial view
// of the remaining six. Keep the partly blue glazing only on the side
// where it occurs. Reuse the clear side's details where they are cropped.
export function nomePlate(cx,rz,rx){
  const scale=rz/rx
  // Pin the sector index on either side of each UV seam. A nearest-
  // sector lookup at the seam would interpolate across both jambs.
  return Array.from({length:8},(_,i)=>{
    const blue=i===6||i===7
    return tex(blue?'drumBlueN':'drumN',0xffffff,(_,j,x,y,z)=>{
      const side=blue?-1:1
      const t=Math.atan2(z/scale,x-cx)-i*oct
      const range=Math.min(blue?457:491,851.031*Math.hypot(x-cx,z)/(y-1.63))
      const u=463+side*range*Math.cos(t)
      const v=319+side*range*Math.sin(t)
      return blue?[u/229,(529-v)/424]:[(u-687)/272,(531-v)/420]
    },1.051)
  })
}

export function drumStrip(b,cx,r,rz,y0,y1,maps){
  const agnese=maps.length===1
  const curve=(a,y)=>[cx+r*Math.cos(a),y,rz*Math.sin(a)]
  for(let i=0;i<8;i++){
    const mat=maps[agnese?0:i]
    const angle=j=>(i+j/16-.5)*oct
    for(let j=0;j<16;j++){
      const a=angle(j),c=angle(j+1)
      for(let k=0;k<16;k++){
        const lo=y0+(y1-y0)*k/16,hi=y0+(y1-y0)*(k+1)/16
        b.surface([curve(a,lo),curve(c,lo),curve(c,hi),curve(a,hi)],mat)
      }
    }
    const a=i*oct,c=Math.cos(a),s=Math.sin(a)
    b.frame(cx+r*c,rz*s,Math.atan2(r*s,rz*c),()=>{
      const w=agnese?2.819:2.407,lo=agnese?24.62:16.36,hi=agnese?30.711:21.687
      const h=hi-lo
      // Open up the pane at the back of the frame. The window details
      // and surrounding masonry share the same photographic projection.
      for(const [d,l,m,t]of [[.131,.056,.055,.119],[.196,.175,.166,.111],[.263,.287,.254,.079]]){
        frame(b,-d,lo-m,0,w+2*l,h+2*m,t,.102,mat)
      }
      for(const side of sides){
        b.box(-.192,(lo+hi)*.5,side*w*.164,.071,h,.059,mat)
        const p=agnese?2.728:2.282
        const shift=r-Math.sqrt(r*r-p*p)
        pilaster(b,-shift-.014,side*p,y0+.289,y1-.332,agnese?.676:.641,mat,mat,5)
      }
      for(let j=1;j<5;j++)b.box(-.209,lo+h*j/5,0,.064,.041,w,mat)
      b.box(-.211,hi+.39,0,.418,.216,w+.877,mat)
      b.box(-.214,hi+.537,0,.48,.132,w+1.021,mat)
      if(agnese){
        b.ring(-.321,hi+.612,0,1.964,.935,.18,.231,mat,20,0,PI)
        b.bead(-.362,hi+1.05,0,.226,mat,8,.33)
      }
    })
  }
}
