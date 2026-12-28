// The Týn interior and its entrance share the metre-based carving routines.
// Their photographs and UV dictionaries remain local to this church.
import {Carving,assemble,tex,PI} from '../domes/stonework.js'
import {regions,photos} from './photos.js'

export const signs=[-1,1]
export const mix=(a,b,t)=>a+(b-a)*t
const clamp=t=>Math.max(0,Math.min(1,t))
export const pale=0xf2ead9, stone=0xb7a487, joint=0x8f7e67
export const iron=0x302c2a, oak=0x633d26, dark=0x382619
export const gilding=0xc69650
export const finish=(b,name,bounds=null)=>assemble(b,photos,name,bounds)

const square=[[0,0],[1,0],[1,1],[0,1]]
export class Workshop extends Carving{
  surface(points,m,uv,shade=1){
    if(typeof m==='string')m=tex(m)
    const region=regions[m.map]
    if(!region)return super.surface(points,m,uv,shade)
    const [atlas,x,y,w,h,W,H]=region
    const coords=points.map((p,i)=>{
      const [u,v]=m.uv?m.uv(p,i):(uv||square)[i]
      return [(x+clamp(u)*w)/W,(y+clamp(v)*h)/H]
    })
    super.surface(points,{...m,map:atlas,uv:null},coords,shade)
  }
  // Vertex positions can follow a vault. UVs stay in photograph space.
  grid(u,v,at,m,uv=null,gain=1){
    let prev
    for(let j=0;j<=v;j++){
      const row=Array.from({length:u+1},(_,i)=>{
        const s=i/u,t=j/v,p=at(s,t)
        return [p,uv?uv(s,t,p):[s,t]]
      })
      if(j)for(let i=1;i<=u;i++){
        const four=[prev[i-1],prev[i],row[i],row[i-1]]
        this.surface(four.map(r=>r[0]),m,four.map(r=>r[1]),gain)
      }
      prev=row
    }
  }
  // Frame a wall so that the outside face points to the left of its line.
  line([x,z],[a,c],run){
    const l=Math.hypot(a-x,c-z)
    this.frame((a+x)/2,(z+c)/2,Math.atan2(x-a,c-z),()=>run(l))
  }
  rail(n,at,width,m,depth=width,axis){
    let a=at(0)
    for(let i=1;i<=n;i++){
      const c=at(i/n)
      this.beam(a,c,width,m,depth,axis)
      a=c
    }
  }
}

// Physical opening with an elliptic or pointed head, a reveal and a spandrel.
// h is the springing, r the clear half-width and rise the crown above h.
export function archPoint(t,r,rise,point=0){
  const theta=point?Math.acos(point/(1+point)):PI/2
  const a=(1-Math.abs(2*t-1))*theta
  return [Math.sign(2*t-1)*r*((1+point)*Math.cos(a)-point),rise*Math.sin(a)/Math.sin(theta)]
}

export function head(b,x,end,y,z,r,rise,top,m,point=0,shade=1){
  const at=t=>archPoint(t,r,rise,point)
  const row=(t,h)=>{const [u,v]=at(t);return [h,y+v,z+u]}
  b.grid(28,1,(t,v)=>row(t,mix(x,end,v)),m,null,.73*shade)
  for(const d of [x,end]){
    b.grid(28,1,(t,v)=>{
      const [a,h,u]=row(t,d)
      return [a,mix(h,top,v),u]
    },m,null,shade)
  }
}

export function archivolt(b,x,y,z,r,rise,t,d,m,point=0){
  const mid=(u,v,h)=>{
    const [q,w]=archPoint(u,r+t*v,rise+t*v,point)
    return [x-d*h,y+w,z+q]
  }
  b.grid(30,1,(u,v)=>mid(u,v,1),m)
  for(const i of [0,1])b.grid(30,1,(u,v)=>mid(u,i,v),m,null,i?.91:.72)
}

export function interval(b,x0,x1,y0,y1,z0,z1,m){
  if(Math.min(x1-x0,y1-y0,z1-z0)<.0005)return
  b.box((x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0,m)
}
