import * as T from 'three'
import {random} from '../outside-art.js'

// Interlocking weathered blocks along the convex breaks of the DEM. Closed
// bases sink into the exact collision surface, with no free hanging sheets.
// The new faces project at most 1.18 m vertically above the parent surface.
export function ledges(ground,material){
  const h=ground.elevation,layout=ground.stoneLayout??h,rnd=random(40579),xyz=[],norm=[],cover=[]
  let lower=0
  const u=new T.Vector3(),v=new T.Vector3(),normal=new T.Vector3(),sun=new T.Vector3()
  function tri(a,b,c){
    u.set(b[0]-a[0],b[1]-a[1],b[2]-a[2])
    v.set(c[0]-a[0],c[1]-a[1],c[2]-a[2])
    normal.crossVectors(u,v).normalize().lerp(sun,.21).normalize()
    xyz.push(...a,...b,...c)
    if(lower)for(let i=0;i<3;i++)cover.push(lower,0)
    for(let i=0;i<3;i++)norm.push(normal.x,normal.y,normal.z)
  }
  function join(ring,lower){
    for(let i=0;i<ring.length;i++){
      const j=(i+1)%ring.length
      tri(ring[i],lower[i],lower[j])
      tri(ring[i],lower[j],ring[j])
    }
  }
  for(let row=810;row<2100;row+=4)for(let col=-146;col<620;col+=4){
    const e=col+3.9*rnd(),n=row+3.9*rnd(),z=layout(e,n)
    if(z<115||z>460)continue
    const x=(layout(e+4,n)-layout(e-4,n))/8,y=(layout(e,n+4)-layout(e,n-4))/8
    const gradient=Math.hypot(x,y)
    if(gradient<.72||gradient>3.3)continue
    const de=x/gradient,dn=y/gradient
    const convexity=2*z-layout(e-5*de,n-5*dn)-layout(e+5*de,n+5*dn)
    if(convexity<.72||rnd()>.42*Math.min(1,.09+convexity*.208))continue
    // Consume the same random numbers, and only keep the blocks on an
    // actual convex lip. All contacts follow the corrected triangles.
    const baseZ=h(e,n)
    const lipHeight=2*baseZ-h(e-5*de,n-5*dn)-h(e+5*de,n+5*dn)
    sun.set(x,1,-y).normalize()
    const cant=.13*(rnd()-.5),level=baseZ-.17+.31*rnd()
    let left=-1.25-1.95*rnd()
    const count=2+Math.floor(rnd()*3)
    for(let j=0;j<count;j++){
      const w=1.01+1.86*rnd(),reach=.75+.88*rnd()
      const mid=left+w*.5
      const base=level+mid*cant+.37*(rnd()-.5)
      left+=w-.09
      const edge=[],crown=[],foot=[]
      let tallest=0
      // A truncated hexagon with a narrow, irregular shoulder at the lip.
      for(const [a,b] of [[-.51,-.39],[-.32,-.66],[.33,-.68],[.52,-.41],[.47,.61],[-.48,.68]]){
        const du=w*a,dv=reach*(b+.16*rnd()-.08)
        function position(inset,up){
          const x=e+(mid+du*inset)*dn+(dv*inset+up)*de
          const y=n-(mid+du*inset)*de+(dv*inset+up)*dn
          return [-x,h(x,y),y]
        }
        const p=position(1,0),q=position(.77,.035),r=position(.93,.08)
        const y=base+du*cant+.1*dv+.12*(rnd()-.5)
        const lip=Math.min(461.8,p[1]+1.02,q[1]+.95,y)
        tallest=Math.max(tallest,lip-p[1])
        p[1]=lip-.14-.10*rnd()
        q[1]=lip+.055
        r[1]=Math.min(r[1]-.44,lip-1.51-.91*rnd())
        edge.push(p);crown.push(q);foot.push(r)
      }
      if(tallest<.47||lipHeight<.72)continue
      join(crown,edge);join(edge,foot)
      for(let i=1;i<5;i++){
        tri(crown[0],crown[i],crown[i+1])
        tri(foot[0],foot[i+1],foot[i])
      }
    }
  }
  const upperCount=xyz.length/3
  // Short outcrops follow the photographed contact instead of isolated
  // stones dotted over a slope. Pull the cracks inward all the way down
  // to the ground, sharing the direction and dip across a small group.
  for(let n=427;n<1032;n+=2.08)for(let e=106;e<515;e+=2.08){
    const x=e+2.04*rnd(),y=n+2.04*rnd(),prob=ground.scarp(x,y)
    if(prob<.24||rnd()>prob*1.08)continue
    const a=(h(x+1,y)-h(x-1,y))*.5,b=(h(x,y+1)-h(x,y-1))*.5
    const mag=Math.hypot(a,b)
    if(mag<.33)continue
    const de=a/mag,dn=b/mag
    sun.set(a,1,-b).normalize()
    const lean=.19*(rnd()-.5),cant=.23*(rnd()-.5)
    const columns=2+Math.floor(rnd()*3)
    const thick=(.89+1.03*rnd())*(1.12-.26*Math.min(1,mag))
    const depth=.21+.74*prob
    let left=-columns*.416
    for(let col=0;col<columns;col++){
      const w=.38+1.1*rnd()**1.49
      const d=thick*(.94+.32*rnd()),rise=depth*(.46+.47*rnd())
      const foot=-.43*d-.39*rnd()
      const brow=.69+.16*rnd()
      const weather=.28*(rnd()-.5)
      const points=[]
      lower=Math.round(171+84*rnd())
      const bevel=.046+.18*rnd()
      for(let i=0;i<4;i++){
        const u=[0,bevel,.74+.16*rnd(),1][i]
        const radii=[0,.092+.067*rnd(),brow+.038*rnd(),1]
        const top=rise*(.80+.19*rnd())
        for(let j=0;j<4;j++){
          const along=radii[j]
          const across=left+u*w
          const dv=foot+along*d+across*cant+weather*u
          const du=across+lean*dv
          const s=x+dn*du+de*dv,t=y-de*du+dn*dv
          const level=h(s,t)
          const seam=i===0||i===3,cut=j===0||j===3
          const lift=seam||cut?-.26-.33*rnd():top*(j===2?1.:.35+.46*rnd())
          points.push([-s,level+lift,t])
        }
      }
      for(let i=0;i<3;i++)for(let j=0;j<3;j++){
        const k=i*4+j
        tri(points[k],points[k+4],points[k+5])
        tri(points[k],points[k+5],points[k+1])
      }
      left+=w-.066
    }
  }
  const geo=new T.BufferGeometry()
  const coverage=new Uint8Array(2*xyz.length/3)
  coverage.set(cover,2*upperCount)
  geo.setAttribute('uv',new T.BufferAttribute(coverage,2,true))
  geo.setAttribute('position',new T.Float32BufferAttribute(xyz,3))
  geo.setAttribute('normal',new T.Float32BufferAttribute(norm,3))
  const mesh=new T.Mesh(geo,material)
  mesh.name='陡坎 · 岩沿'
  return mesh
}
