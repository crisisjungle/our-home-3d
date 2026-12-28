import {gardenPave} from './gardenLane.js'
import {lerp} from '../vitus/mesh.js'
import {axes,local} from './skin.js'

// Cut the kerb line into the passage triangulation so the facade, footfall
// and projection use exactly the same vertices. Do not stack a new
// horizontal quad over the road or leave a line through its downstands.
const limits=[
  {f:axes.W5,from:5.236,to:20.124,side:2.514,rise:.129},
  {f:axes.W7,from:-41.378,to:33.557,side:.641,rise:.108}
]
const face=(pts,slab)=>{
  for(let n=1;n<pts.length-1;n++){
    const a=pts[0],c=pts[n],d=pts[n+1]
    const area=(c[0]-a[0])*(d[2]-a[2])-(c[2]-a[2])*(d[0]-a[0])
    if(Math.abs(area)>1e-8)slab([a,c,d])
  }
}
export function pave(tri,slab,skins){
  if(gardenPave(tri,slab,skins))return
  for(const {f,from,to,side,rise}of limits){
    const coords=p=>{
      const [u,v]=local(f,p)
      if(f!==axes.W7||u>2.26)return [u,v]
      const [s,d]=local(axes.H3,p)
      if(s>45||s< -1.4)return [u,v]
      if(s<1.63)return [u,local(axes.H3,p)[1]-.51920]
      const shift=.236+.2832*Math.max(0.,Math.min(1.,(5.3-s)/3.67))
      return [u,Math.min(v,d-shift)]
    }
    const initial=tri.map(coords)
    if(initial.every(([a])=>a<=from)||initial.every(([a])=>a>=to)||
       initial.every(([,v])=>v>side)||initial.every(([,v])=>v< -1.4))continue
    const planes=[([u])=>u-from,([u])=>to-u,([,v])=>side-v,([,v])=>v+1.267]
    const split=planes.map(test=>p=>test(coords(p)))
    const up=([x,y,z])=>{
      const [u,v]=coords([x,y,z])
      const edge=f===axes.W7&&u< -36?Math.max(0,Math.min(1.,(2.72-local(axes.H3,[x,y,z])[0])/2.558)):0
      const t=Math.min(1.,(u-from)*2.831,(to-u)*1.332)
      const h=rise*Math.max(0,t)*Math.max(0.,1.-Math.max(0.,side-v-.22)*.627)
      return [x,y+h*(1.-edge)+.11452*edge,z]
    }
    let p=tri
    for(const fn of split){
      const inside=[],outside=[]
      for(let i=0;i<p.length;i++){
        const a=p[i],b=p[(i+1)%p.length],y=fn(a),h=fn(b)
        if(y>=0)inside.push(a)
        else outside.push(a)
        if((y>=0)!==(h>=0)){
          const c=lerp(a,b,y/(y-h))
          inside.push(c)
          outside.push(c)
        }
      }
      face(outside,slab)
      p=inside
      if(p.length<3)return
    }
    const q=p.map(up)
    face(q,slab)
    for(let i=0;i<p.length;i++){
      const j=(i+1)%p.length
      if(Math.abs(split[2](p[i]))<1e-5&&Math.abs(split[2](p[j]))<1e-5){
        skins.push([q[i],q[j],p[j],p[i]])
      }
    }
    return
  }
  slab(tri)
}
