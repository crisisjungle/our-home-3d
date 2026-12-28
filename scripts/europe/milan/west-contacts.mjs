// Shared by both levels of sculpture on the western front.
import assert from 'node:assert/strict'
import {Vector3,Ray,Box3} from 'three'

const ray=new Ray(),hit=new Vector3()
function cuts(a,b){
  const [u,v,w]=b.points
  for(let i=0;i<3;i++){
    const p=a.points[i],q=a.points[(i+1)%3]
    ray.origin.copy(p)
    ray.direction.subVectors(q,p).normalize()
    if(ray.intersectTriangle(u,v,w,false,hit)&&p.distanceToSquared(hit)<=p.distanceToSquared(q)+1e-10)
      return true
  }
  return false
}
export function connected(a,b){
  if(!a.bounds.intersectsBox(b.bounds))return false
  const list=b.faces.filter(f=>f.box.intersectsBox(a.bounds))
  for(const f of a.faces){
    if(!f.box.intersectsBox(b.bounds))continue
    for(const g of list)if(f.box.intersectsBox(g.box)&&(cuts(f,g)||cuts(g,f)))return true
  }
  return false
}

export function volumeOf(b,level,name){
  const faces=[],bounds=new Box3(),edges=new Map()
  const xyz=[]
  for(let i=0;i<b.p.length;i+=3){
    const p=new Vector3().fromArray(b.p,i)
    bounds.expandByPoint(p)
    xyz.push(p)
  }
  const key=p=>p.toArray().map(q=>Math.round(q*1e6)).join('/')
  let volume=0
  for(let i=0;i<b.i.length;i+=3){
    const points=[xyz[b.i[i]],xyz[b.i[i+1]],xyz[b.i[i+2]]]
    const [a,c,d]=points
    volume+=a.dot(new Vector3().crossVectors(c,d))/6
    faces.push({points,box:new Box3().setFromPoints(points)})
    if(!level)continue
    for(let j=0;j<3;j++){
      const m=key(points[j]),n=key(points[(j+1)%3])
      assert(m!==n,'Collapsed edge '+name)
      const id=m<n?m+':'+n:n+':'+m
      const status=edges.get(id)||[0,0]
      status[0]++
      status[1]+=m<n?1:-1
      edges.set(id,status)
    }
  }
  if(level){
    assert(volume>0,'Inverted '+name)
    for(const [count,directed] of edges.values())assert(count===2&&directed===0,'Open edge '+name)
  }
  return {name,bounds,faces}
}

