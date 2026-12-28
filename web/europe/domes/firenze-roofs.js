// City survey, 27 June 2023. Raw half-metre cells stay out of the runtime.
// Each ring is [x,y,z,...] in centimetres. The two gradients and the
// coarse OFC colour sample belong to the whole plane, including gables.
import * as T from 'three'
import {tex} from './stonework.js'
import {sides} from './urban.js'
import {crest,edgeTiles,terracotta} from './tiling.js'
import planes from './florentine-roofs.json'

const key=([x,,z])=>Math.round(x*100)+','+Math.round(z*100)
const vec=path=>path.map(([x,,z])=>new T.Vector2(x,z))
const court=0x988879
const cache=new Map()
const terrace=tex('terraceDeck',0xd5c2b3,([x,,z])=>[x/1.093,z/2.314],2.51)

function prepare(id){
  if(cache.has(id))return cache.get(id)
  const all=new Map(),nodes=new Map()
  const facets=planes[id].map(([u,v,tone,...raw])=>{
    const gx=u*.001,gz=v*.001,tilted=Math.hypot(gx,gz)>.089
    const cover=tilted?terracotta(gx,gz,tone):terrace
    const rings=raw.map(r=>{
      const points=[]
      for(let i=0;i<r.length;i+=3){
        const p=[r[i]/100,r[i+1]/100,r[i+2]/100],k=key(p)
        if(!nodes.has(k))nodes.set(k,[])
        nodes.get(k).push(p)
        points.push(p)
      }
      return points
    })
    return {gx,gz,rings,cover,tilted,tone}
  })
  // Intersecting planes are fitted independently. Weld a shared hip
  // within the sampling error but retain larger changes in storey height.
  for(const points of nodes.values()){
    points.sort((a,b)=>a[1]-b[1])
    let start=0
    for(let i=1;i<=points.length;i++){
      if(i<points.length&&points[i][1]-points[start][1]<.362)continue
      const y=points.slice(start,i).reduce((s,q)=>s+q[1],0)/(i-start)
      for(let j=start;j<i;j++)points[j][1]=y
      start=i
    }
  }
  const triangles=[]
  for(const face of facets){
    const {rings,gx,gz}=face
    const pts=rings.flat()
    const indexes=T.ShapeUtils.triangulateShape(vec(rings[0]),rings.slice(1).map(vec))
    for(const idx of indexes)triangles.push([idx.map(i=>pts[i]),face.cover])
    for(const ring of rings)for(let i=0;i<ring.length;i++){
      const a=ring[i],c=ring[(i+1)%ring.length]
      const id=[key(a),key(c)].sort().join('|')
      const w=Math.hypot(c[0]-a[0],c[2]-a[2])
      if(w<.007)continue
      const nx=(c[2]-a[2])/w,nz=(a[0]-c[0])/w
      const tilt=nx*gx+nz*gz
      if(!all.has(id))all.set(id,[])
      all.get(id).push({a,c,face,nx,nz,tilt,w})
    }
  }
  const edge=[],fold=[]
  for(const pair of all.values()){
    if(pair.length===1)edge.push(pair[0])
    else fold.push(pair)
  }
  const data={edge,fold,triangles}
  cache.set(id,data)
  return data
}

function internal(b,low,high,far){
  const {a,c,tilt}=low
  const l=high.c,r=high.a
  const diff=Math.max(Math.abs(a[1]-l[1]),Math.abs(c[1]-r[1]))
  if(diff>.001){
    // Step between roof levels. Corners can coincide at just one end.
    if(Math.abs(a[1]-l[1])>.001)b.surface([a,c,l],0xbba289)
    if(Math.abs(c[1]-r[1])>.001)b.surface([l,c,r],0xcead8b)
    if(!far&&low.w>.54&&diff>.34){
      const top=a[1]+c[1]>l[1]+r[1]?[a,c]:[l,r]
      b.beam(...top,.112,0x805238)
    }
  }
  if(far||diff>.625||low.w<.368)return
  const p=[a[0],Math.max(a[1],l[1]),a[2]]
  const q=[c[0],Math.max(c[1],r[1]),c[2]]
  if(tilt<-.065&&high.tilt<-.065)crest(b,p,q,.124)
  else if(tilt>.077&&high.tilt>.077)b.beam(p,q,.116,0x735847,.079)
}

function eaves(b,edge,m,far,isLoggia,attached,site){
  const {a,c,nx,nz,w,face,tilt}=edge
  const [x,y,z]=a,[u,h,v]=c
  const low=isLoggia?13.474:-.314
  // Keep Bigallo's open arcade behind its two public arches.
  b.surface([[x+.005*nx,low,z+.005*nz],[u+.005*nx,low,v+.005*nz],
    [u+.005*nx,h,v+.005*nz],[x+.005*nx,y,z+.005*nz]],m)
  if(far||w<.228||Math.min(z,v)<-86.3||Math.min(x,u)<-85.3)return
  const x0=(x+u)*.5,z0=(z+v)*.5
  if(attached(site,x0-nx*.43,z0-nz*.43))return
  const d=isLoggia?.88:site.id===477257661?.059:.571
  const p=([x,y,z],a=0)=>[x-d*nx,y+.037+a,z-d*nz]
  const l=p(a),r=p(c)
  b.surface([a,c,r,l],face.cover)
  b.surface([l,r,p(c,-.15),p(a,-.15)],0x7c4d39)
  b.surface([p(a,-.15),p(c,-.15),[u,h-.117,v],[x,y-.117,z]],0x68513e)
  if(Math.abs(h-y)<w*.242&&face.tilted&&tilt>.136){
    b.beam(p(a,-.018),p(c,-.018),.101,0x725146,.084)
    // Restrict the modelled course to fronts visible across the piazzas.
    if(w>.8&&(Math.abs(z0)<67||x0>154))b.close(()=>edgeTiles(b,l,r,[nx,nz],face.cover),2)
  }
}

// Return the true top surface under an observed roof accessory.
export function roofSurface(site,x,z){
  const {triangles}=prepare(site.id)
  for(const [[a,c,d]]of triangles){
    const u=x-a[0],v=z-a[2],ax=c[0]-a[0],az=c[2]-a[2],bx=d[0]-a[0],bz=d[2]-a[2]
    const det=ax*bz-bx*az
    if(Math.abs(det)<1e-8)continue
    const l=(u*bz-v*bx)/det,r=(v*ax-u*az)/det
    if(l>=-.00001&&r>=-.00001&&l+r<1.00001)return a[1]+l*(c[1]-a[1])+r*(d[1]-a[1])
  }
  return null
}

export function measuredRoof(b,site,m,far,attached){
  const {edge,fold,triangles}=prepare(site.id)
  for(const [face,material]of triangles)b.surface(face,material)
  for(const [a,c]of fold)internal(b,a,c,far)
  for(const row of edge)eaves(b,row,m,far,site.id===166821304,attached,site)
  for(const ring of site.holes){
    if(site.id===166821304)continue
    for(const f of T.ShapeUtils.triangulateShape(ring.map(([x,z])=>new T.Vector2(x,z)),[])){
      b.surface(f.map(k=>[ring[k][0],.067,ring[k][1]]),court)
    }
  }
}

// Façade textures stay in their orthorectified image coordinates. Keep
// the stone thresholds and shop entrances anchored to the pavement while
// moving the upper storeys and cornices onto the measured eave line.
export function fitFront(b,old,now){
  const lift=old>14&&now>10?3.724:.791
  const factor=(now-lift)/(old-lift)
  if(Math.abs(factor-1)<.0002)return b
  return b.elevation([[lift,lift],[old,now]])
}
export function measuredFronts(b,site,ring,draw){
  sides(b,ring,(w,a,c)=>{
    const samples=[]
    for(let k=0;k<19;k++){
      const t=(k+.5)/19
      const y=roofSurface(site,a[0]*(1-t)+t*c[0]+.065*b.c,a[1]*(1-t)+t*c[1]+.065*b.s)
      if(y!==null)samples.push(y)
    }
    const h=samples.length?samples.sort((a,c)=>a-c)[Math.floor(samples.length*.12)]:site.h
    draw(fitFront(b,site.h,h-.075),w,a,c)
  })
}
