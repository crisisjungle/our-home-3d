// Georeferenced street fronts by the Italian squares. Keep clockwise outer
// rings in XZ, so each facade runs from left to right in its local frame.
import * as THREE from 'three'
import { tex, cream } from './stonework.js'
import blocks from './blocks.json'

function sign(points){
  let area=0
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    area+=points[j][0]*points[i][1]-points[j][1]*points[i][0]
  }
  return Math.sign(area)
}
function normalise(raw,hole=false){
  const ring=sign(raw)===(hole?-1:1)?raw.slice().reverse():raw.slice()
  // Remove redundant collinear survey nodes so a measured wall remains one run.
  for(let i=ring.length-1;i>=0&&ring.length>3;i--){
    const [x,z]=ring[i]
    const a=ring[(i+ring.length-1)%ring.length],b=ring[(i+1)%ring.length]
    const dx=b[0]-a[0],dz=b[1]-a[1]
    if(Math.abs((x-a[0])*dz-(z-a[1])*dx)<.154*Math.hypot(dx,dz))ring.splice(i,1)
  }
  return ring
}
export function block(city,id){
  const f=blocks[city][id]
  return {...f,outer:normalise(f.outer),holes:f.holes.map(h=>normalise(h,true))}
}

export function front(b,[x,z],[u,v],draw){
  const dx=u-x,dz=v-z
  const w=Math.hypot(dx,dz),angle=Math.atan2(-dx,dz)
  if(w<.019)return
  b.frame((x+u)/2,(z+v)/2,angle,()=>draw(w,[x,z],[u,v],angle))
}
export function sides(b,ring,draw){
  for(let i=0;i<ring.length;i++)front(b,ring[i],ring[(i+1)%ring.length],draw)
}
export function run(w,n,fn,margin=.07){
  const step=(w-2*margin)/n
  for(let i=0;i<n;i++)fn((i+.5-n/2)*step,step,i)
}
export function cornice(b,w,y,d,h,m=cream){
  b.box(-.447*d,y,0,d,h,w+.031,m)
}
function triangulate(ring,holes,draw){
  const v=path=>path.map(([x,z])=>new THREE.Vector2(x,z))
  const points=ring.concat(...holes)
  for(const f of THREE.ShapeUtils.triangulateShape(v(ring),holes.map(v)))draw(...f.map(i=>points[i]))
}
const distance=(a,c)=>(a[0]-c[0])**2+(a[1]-c[1])**2
const midpoint=(a,c)=>[(a[0]+c[0])*.5,(a[1]+c[1])*.5]
function split(a,c,d,draw,limit){
  const ab=distance(a,c),bc=distance(c,d),ca=distance(d,a),longest=Math.max(ab,bc,ca)
  if(longest<limit){draw(a,c,d);return}
  if(longest===bc)[a,c,d]=[c,d,a]
  else if(longest===ca)[a,c,d]=[d,a,c]
  const p=midpoint(a,c)
  split(a,p,d,draw,limit);split(p,c,d,draw,limit)
}
// The same roof continues across diagonals from the map triangulator.
// Interpolate distances to each eave separately, then intersect the pitches
// inside the triangle. This preserves a ridge and one tile direction all
// along each run, including the return toward an interior courtyard.
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2]
function cutSlope(polygon,side){
  const out=[]
  let last=polygon.at(-1),a=dot(last,side)
  for(const p of polygon){
    const d=dot(p,side)
    if((a<0&&d>0)||(a>0&&d<0)){
      const t=a/(a-d)
      out.push(last.map((x,i)=>x+t*(p[i]-x)))
    }
    if(d<=0)out.push(p)
    last=p
    a=d
  }
  return out
}
function roofPlanes(b,segments,h,finish,slope,maxRise){
  const cache=new WeakMap()
  const distances=point=>{
    if(cache.has(point))return cache.get(point)
    const [x,z]=point
    const rises=segments.map(([u,v,dx,dz,dist])=>{
      const tx=x-u,tz=z-v,t=Math.max(0,Math.min(1,(tx*dx+tz*dz)/dist))
      return slope*Math.hypot(tx-dx*t,tz-dz*t)
    })
    rises.push(maxRise)
    const profile={rises,low:Math.min(...rises)}
    cache.set(point,profile)
    return profile
  }
  const axes=segments.map(([,,dx,dz,sq])=>[dx/Math.sqrt(sq),dz/Math.sqrt(sq)])
  axes.push([1,0])
  return (...tri)=>{
    const [a,c,d]=tri.map(distances)
    const bound=Math.max(a.low,c.low,d.low)
    const fields=[]
    for(let i=0;i<axes.length;i++){
      if(a.rises[i]>bound&&c.rises[i]>bound&&d.rises[i]>bound)continue
      fields.push({i,q:[a.rises[i],c.rises[i],d.rises[i]]})
    }
    const x=tri.map(p=>p[0]),z=tri.map(p=>p[1])
    for(const {i,q}of fields){
      let polygon=[[1,0,0],[0,1,0],[0,0,1]]
      for(const {i:j,q:r}of fields){
        if(i===j)continue
        const side=[q[0]-r[0],q[1]-r[1],q[2]-r[2]]
        const lo=Math.min(...side),hi=Math.max(...side)
        // On a shared endpoint the two segment fields can coincide.
        // Give an exact tie to just one to avoid coplanar triangles.
        if(lo>=0&&(hi>0||i>j)){polygon=[];break}
        if(hi>0)polygon=cutSlope(polygon,side)
        if(polygon.length<3)break
      }
      if(polygon.length<3)continue
      const [u,v]=axes[i],gain=i<segments.length?Math.hypot(1,slope):1
      const pts=polygon.map(p=>[dot(p,x),h+dot(p,q),dot(p,z)])
      b.surface(pts,finish,pts.map(([a,,c])=>[
        (u*a+v*c)/(13*.35),(v*a-u*c)*gain/(11*.352)]))
    }
  }
}
// Survey outlines include interior courtyards. Sample distance to the nearest
// eave to approximate the pitched roof and valleys of each irregular block.
// Slope limits, chimneys and terraces are fitted separately from photographs.
export function envelope(b,site,h,m,far,{map='navetile',color=0xe0cab9,slope=.304,maxRise=2.85,size=3.14,eave=.26}={}){
  const {outer,holes}=site
  const stop=site.roof?.base??h
  const segments=[]
  for(const ring of [outer,...holes]){
    sides(b,ring,(w,p,q)=>{
      b.wall(.006,-.592,0,w+.026,stop+.595,m)
      // A measured multi-level roof starts at its lowest deck. The edge
      // runs along its own panels, often metres above this wall datum.
      if(!far&&!site.roof)cornice(b,w,stop-.067,eave,.134,0x786650)
      segments.push([p[0],p[1],q[0]-p[0],q[1]-p[1],w*w])
    })
    if(ring!==outer)triangulate(ring,[],(...tri)=>b.surface(tri.map(([x,z])=>[x,.075,z]),0x969184))
  }
  if(site.roof)return site.roof.emit(b,far,m)
  const finish=tex(map,color,null,map==='agneseTile'?2.196:1)
  const tile=far||!slope?null:roofPlanes(b,segments,h,finish,slope,maxRise)
  const step=map==='agneseTile'?[1/(13*.35),1/(11*.352)]:[.243,.34]
  triangulate(outer,holes,(a,c,d)=>{
    if(!tile)b.surface([a,c,d].map(([x,z])=>[x,h,z]),finish,[a,c,d].map(([x,z])=>[x*step[0],z*step[1]]))
    else split(a,c,d,tile,size*size)
  })
}
// Re-project a whole elevation, including relief on projecting panels,
// using a single set of registered image coordinates.
export function project(name,w,y,h,colour=0xffffff,offset=0){
  return tex(name,colour,([,q,z])=>[.5+(z-offset)/w,(q-y)/h])
}
