// The projective crop of the Duomo terrace contains seven cover-tile
// channels and four overlaps. The pitch follows the Canonici photograph.
// Each slope measures V along its plane rather than in plan projection.
import {PI,tex} from './stonework.js'

export const barrelPitch=.346,lap=.356
const span=barrelPitch*7,run=lap*4
export function terracotta(gx,gz,tone=154,offset=0){
  const pitch=Math.hypot(gx,gz)
  const a=pitch>.001?gx/pitch:0,c=pitch>.001?gz/pitch:1
  const stretch=Math.sqrt(1+pitch*pitch)
  return tex('tileF',0xf0f3ff,
    ([x,,z])=>[(c*x-a*z)/span+offset,(a*x+c*z)*stretch/run],
    1.055*Math.pow(tone/154,1.43))
}

// The ridge covers are semicircular. Cut a single strip down the middle
// cover tile, repeating it along the measured length of the hip.
export function crest(b,p,q,r=.116,gain=1.14){
  const [x,y,z]=p,u=q[0]-x,v=q[1]-y,w=q[2]-z
  const d=Math.hypot(u,w),s=Math.hypot(d,v)
  if(d<.108)return
  const mat=tex('tileF',0xfff4eb,null,gain)
  const a=w/d,c=-u/d
  let prev
  for(let i=0;i<=5;i++){
    const alpha=i*PI/5
    const dx=r*Math.cos(alpha),h=r*Math.sin(alpha)+.012
    const row=[p,q].map(([l,k,t])=>[l+a*dx,k+h,t+c*dx])
    const l=.514+.052*Math.cos(alpha)
    const m=.514+.052*Math.cos((i-1)*PI/5)
    if(prev)b.surface([prev[0],prev[1],row[1],row[0]],mat,[[m,0],[m,s/run],[l,s/run],[l,0]])
    prev=row
  }
}

// Weathered downward-facing channels visible under the projecting eave.
// Most buildings show the first course only. On the cathedral terrace
// the observer stands beside the channels and can inspect the full run.
export function edgeTiles(b,p,q,normal,top,depth=.171,slope=.298){
  const [a,c]=normal
  const dx=q[0]-p[0],dz=q[2]-p[2],d=Math.hypot(dx,dz)
  if(d<.29)return
  const pitch=top.uv(q)[0]-top.uv(p)[0]
  if(Math.abs(pitch)*span<.82*d)return
  const f=top.uv(p)[0]
  const u0=7*f-.645,u1=u0+7*pitch
  const e=.076
  for(let i=Math.ceil(Math.min(u0,u1));i<=Math.max(u0,u1);i++){
    const t=(i-u0)/(u1-u0)
    const x=p[0]+t*dx,z=p[2]+t*dz,y=p[1]+t*(q[1]-p[1])
    const ring=(horizontal,vertical,out)=>[
      x+horizontal*dx/d+a*out,y+vertical+out*slope,z+horizontal*dz/d+c*out,
    ]
    let front
    for(let j=0;j<=4;j++){
      const u=e*Math.cos(j*PI/4),v=e*Math.sin(j*PI/4)
      const pt=ring(u,v,0)
      if(front){
        const v0=e*Math.cos((j-1)*PI/4),v1=e*Math.sin((j-1)*PI/4)
        b.surface([front,pt,ring(u,v,depth),ring(v0,v1,depth)],top)
        b.surface([front,pt,ring(0,.004,-.01)],0x593629)
      }
      front=pt
    }
  }
}
