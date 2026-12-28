// The north passage seen to the west in Case's two 2016 photographs.
// Local X is outward across the walk, Z is east. The stonework of the
// hidden return and the lengths above and below the frame are inferred.
import {marble,lintel,trim,CARVE,HALF,PLATE} from './stone.js'
import {photographed} from './nave-roof.js'

export const g54Label=[50.46,33.457,-19.222]
export function tablet(b){
  b.at(...g54Label,HALF,v=>{
    v.box(0,0,-.011,.256,.192,.02,lintel,CARVE)
    v.face([-.124,-.093,0],[.124,-.093,0],[.124,.093,0],[-.124,.093,0],
      0xffffff,PLATE,[[0,0],[1,0],[1,1],[0,1]])
    photographed(v,'date',[[-.118,-.112,-.016],[.126,-.112,-.016],
      [.126,-.464,-.016],[-.118,-.464,-.016]],0xf6eee7)
  })
}

// East arrises of the base below the octagon. The flanking rolls turn
// into a narrow fillet where the stone meets the flying arch. The plaque
// is in front of the flat central face, clear of both fillets.
const ribs=[
  [-.719,.409],[-.678,.58],[-.61,.627],[-.475,.627],[-.41,.694],[-.296,.69],
  [-.26,.718,0],[-.166,.843,.066],[.137,.843,.442],[.236,.751,.57],
  [.281,.753,.623],[.36,.835,.701],[.482,.835,.843],[.542,.756,.918],
  [.561,.536,.953],[.608,.476,1],[.614,.317],[.613,.226]]
const sections=[
  [30.169,30.88],[30.88,32.01,'ashlarHi'],[32.01,32.98,'ashlarLo'],
  [32.98,33.713,'ashlar54'],[33.713,34.89,'ashlarHi'],[34.89,35.441,'ashlarLo'],[35.441,36.928,'ashlarHi']]
function base(b,signed){
  const outline=ribs.concat(ribs.slice().reverse().map(([u,x])=>[u,-x]))
  const n=outline.length
  const pt=(i,y)=>[outline[i%n][0],y,outline[i%n][1]]
  for(const [lo,hi,name] of sections){
    // There is one inscription. Other bays only use the unmarked blocks.
    const block=name==='ashlar54'&&!signed?'ashlarLo':name
    for(let j=0;j<n;j++){
      const l=outline[j][2],r=outline[(j+1)%n][2]
      const a=pt(j,lo),c=pt(j+1,lo),d=pt(j+1,hi),e=pt(j,hi)
      if(block&&l!=null&&r!=null&&b.level)
        photographed(b,block,[e,d,c,a],0xf6eee7,l,r)
      else b.face(a,c,d,e,j%4===1?trim:marble,CARVE)
      if(hi===36.928)b.face(e,d,[0,hi,0],null,lintel,CARVE)
      if(lo===30.169)b.face(c,a,[0,lo,0],null,lintel,CARVE)
    }
  }
  if(b.level===2){
    // Joint courses around the opposite face of the shaft.
    for(const h of [31.14,31.579,32.023,32.451,32.974,33.382,33.711,34.139,34.68,35.188]){
      for(let j=ribs.length;j<n;j++){
        const [x,,z]=pt(j,h),[u,,w]=pt(j+1,h)
        b.face([x,h-.008,z-.002],[u,h-.008,w-.002],[u,h,w-.002],[x,h,z-.002],0xb2a495,CARVE)
      }
    }
  }
}
export function jamb(b,{id,x,z}){
  const signed=id===82
  b.repeat('北廊柱基'+(signed?' G54':''),x,0,z,HALF,v=>base(v,signed))
  if(signed&&b.level)tablet(b)
}
