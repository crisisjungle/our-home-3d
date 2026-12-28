// Two separate registers on the returns facing the bronze doors.
// Transverse contours run from the back seam around to the same seam.
// Each grid starts at the crown and ends under the lower bust.
import data from './niches.json' with {type:'json'}
import atlas from './west-carvings.json' with {type:'json'}
import {CAND, CARVE, DECOR, marble, trim, shade, lintel} from './stone.js'

const figures=Object.fromEntries(Object.entries(data).map(([name,g])=>
  [name,{...g,bytes:Uint8Array.from(atob(g.data),q=>q.charCodeAt(0))}]))
function sculpture(b,sign){
  const key=sign>0?'nicheS':'nicheN'
  const {bytes,top,bottom,m,n,origin,step}=figures[key]
  const [x,y,w,h]=atlas.figures[key], [W,H]=atlas.size
  const first=b.uv.length
  const ring=[],uv=[]
  const stride=[8,4,1][b.level]
  for(let i=0;i<=m;i+=stride){
    const row=[]
    for(let j=0;j<n;j+=stride){
      const col=sign>0?j:n-j
      const k=2*(i*n+(col%n))
      const u=origin[0]+bytes[k]*step[0],d=origin[1]+bytes[k+1]*step[1]
      row.push([sign*u,top+(bottom-top)*i/m,d])
      uv.push((x+.5+i*(w-1)/m)/W,1-(y+.5+col*(h-1)/n)/H,DECOR)
    }
    ring.push(row)
  }
  // At the rear, duplicate the meridian so mipmaps cannot smear the
  // photographed front across the join.
  const a=[],out=[]
  for(let j=0;j<ring.length;j++){
    const row=ring[j],at=j*row.length*3
    a.push([...row,row[0]])
    out.push(...uv.slice(at,at+row.length*3),uv[at],1-(y+.5+(sign>0?h-1:0))/H,DECOR)
  }
  b.skin(a,0xffffff,DECOR,false)
  for(let i=0;i<out.length;i++)b.uv[first+i]=out[i]
  for(const f of [0,a.length-1]){
    const row=a[f]
    for(let i=1;i<row.length-2;i++)
      b.face(row[0],row[i],row[i+1],null,marble,CARVE)
  }
}

export function returnNiche(b,s){
  sculpture(b,s)
  // Stone bordering the upper panel follows the outline at the left
  // and right of the relief on the 2016 side elevation.
  b.box(s*5.084,7.638,2.385,.214,5.809,1.292,marble,CAND)
  for(const z of [1.817,3.022]){
    b.box(s*4.955,7.749,z,.119,5.981,.178,lintel,CAND)
    b.box(s*4.919,7.758,z,.101,6.003,.147,trim,CAND)
    for(const j of [-1,1])b.pin(s*4.886,4.779,z+.087*j,5.925,.032,.028,marble,7)
  }
  b.box(s*4.941,4.917,2.418,.18,.115,1.088,lintel,CAND)
  b.box(s*4.962,5.101,2.421,.12,.239,1.009,marble,CAND)
  b.box(s*4.938,5.241,2.371,.171,.104,.472,marble,CAND)
  b.box(s*4.965,6.519,2.371,.167,.442,.18,shade,CAND)
  // Two side arches spring from the same moulding as the front three.
  b.at(0,0,2.641,-s*Math.PI/2,t=>{
    const arch=(u,r)=>Array.from({length:b.level===2?27:11},(_,k,q)=>{
      const v=k*Math.PI/(b.level===2?26:10)
      return [u+r*Math.cos(v),3.834+r*Math.sin(v)*.956]
    })
    for(const u of [-.45,.45]){
      t.band(arch(u,.397),-4.964,.052,.16,marble)
      t.band(arch(u,.433),-4.831,.026,.092,trim)
    }
    for(const u of [-.901,0,.901])t.box(u,3.821,-4.908,.113,.129,.212,lintel,CAND)
  })
}
