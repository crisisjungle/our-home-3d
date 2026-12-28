// Ray tests against both complete Palazzo Reale LODs, including the
// backing wall in volumes.js. Use --json for the photo-check input.
import assert from 'node:assert/strict'
import * as T from 'three'
import {Batch,region} from '../../../web/europe/galleria/stone.js'
import {fabric} from '../../../web/europe/galleria/volumes.js'
import {palace} from '../../../web/europe/galleria/palace.js'
import {court} from '../../../web/europe/galleria/royalCourt.js'
import {navigation} from '../../../web/europe/galleria/navigation.js'

const frame=(a,b)=>new Batch().frame(a,b)
const f=frame(court[0],court[1]),m=f.w*.5
const local=(x,y,z)=>f.pt(x+m,y,z)
const left=frame([59.62,64.42],court[0]),right=frame(court[1],court[2])
const material=new T.MeshBasicMaterial({side:T.DoubleSide})
const ray=new T.Raycaster()
const near=(a,b,t=.002)=>assert.ok(Math.abs(a-b)<t,'Measured '+a+' expected '+b)
const marks={}

// Recover centres of upper shutters from the actual atlas UVs on the
// mesh, rather than recomputing their heights from the expected profile.
function upperWindows(g){
  const {position,uv}=g.attributes,all=[]
  const tri=new T.Triangle(),sample=new T.Vector3(),weight=new T.Vector3()
  for(const [patch,row] of [['palaceA',172],['palaceB',168],['palacePort',208]]){
    const [x,y,w,h]=region(patch)
    sample.set(x+w*.5,y+h*(1-row/576),0)
    for(let j=0;j<g.index.count;j+=3){
      const ids=[g.index.getX(j),g.index.getX(j+1),g.index.getX(j+2)]
      if(ids.some(i=>uv.getX(i)<x-1e-6||uv.getX(i)>x+w+1e-6))continue
      for(let k=0;k<3;k++)[tri.a,tri.b,tri.c][k].set(uv.getX(ids[k]),uv.getY(ids[k]),0)
      if(!tri.getBarycoord(sample,weight)||Math.min(...weight.toArray())<-.00001)continue
      const p=new T.Vector3()
      for(let k=0;k<3;k++)p.addScaledVector(new T.Vector3().fromBufferAttribute(position,ids[k]),weight.getComponent(k))
      const d=(p.z-f.z)*f.ax-(p.x-f.x)*f.az
      if(p.y>12&&d>=0&&d<1&&!all.some(a=>p.distanceTo(a)<.03))all.push(p)
    }
  }
  assert.equal(all.length,13)
  return all.sort((a,b)=>b.x-a.x).map(p=>p.toArray())
}

for(const detail of [false,true]){
  const a=new Batch(detail),p=new Batch()
  fabric(a,['palace'])
  palace(a,p)
  const wall=new T.Mesh(a.output(),material),ground=new T.Mesh(p.output(),material)
  const windows=upperWindows(wall.geometry)
  if(!detail)marks.windows=windows
  else assert.deepEqual(windows,marks.windows)
  const grid=navigation()
  grid.record(wall.geometry,false)
  grid.record(ground.geometry,true)
  let casts=0
  function hit(mesh,origin,direction){
    casts++
    ray.set(new T.Vector3(...origin),new T.Vector3(...direction))
    const h=ray.intersectObject(mesh,false)[0]
    assert.ok(h,'Uncovered point '+origin)
    return h
  }
  const front=(frame,x,y)=>6-hit(wall,frame.pt(x,y,6),[frame.az,0,-frame.ax]).distance
  for(const k of [-1,0,1]){
    assert.ok(front(f,m+.244+k,1.7)<-3.2,'Recess blocked by a DBT wall')
  }
  assert.ok(front(f,m+.244,5.53)>.92)
  for(const k of [-1,1])assert.ok(front(f,m+.244+k*1.735,1.7)>.92)
  for(const [axis,n] of [[left,3.5],[right,1.5]]){
    const x=axis.w*n/5
    near(front(axis,x,1.76),0)
    near(front(axis,axis.w*.5,1.76),.132)
    near(front(axis,x,6.27),.132)
  }
  const [x,,z]=local(.244,0,-3.475)
  assert.equal(grid.approach(x,z),null,'Back closure lost')
  const down=(u,v)=>hit(wall,local(u,45,v),[0,-1,0]).point.y
  const parapet=down(-m+2.1,.263),attic=down(3.8,.362)
  near(parapet,23.878)
  near(attic,26.40924)
  near(down(-10.36,.315),parapet)
  near(down(m-1.87,.315),parapet)
  // The palette is derived from the gallery atlas. No UV should escape it.
  for(const g of [ground.geometry,wall.geometry]){
    for(const attr of Object.values(g.attributes))assert.ok(attr.array.every(Number.isFinite))
    const {uv,surface}=g.attributes
    for(let j=0;j<surface.count;j++){
      if(surface.getX(j)<32)continue
      assert.ok([uv.getX(j),uv.getY(j)].every(k=>k>=0&&k<=1))
    }
  }
  const high=(u,v)=>hit(ground,local(u,6,v),[0,-1,0]).point.y
  const trace=(u,v)=>assert.ok(high(u,v)>.112,'Missing stone '+u+','+v)
  for(const sign of [-1,1]){
    for(const x of [.65,5.85,9.22]){
      for(const z of [4.9,11.588,22.04,35.67,39.52])trace(x*sign,z)
    }
    const c=sign*(sign===-1?25.6:23.91)
    for(const end of [-1,1]){
      for(const s of [-1,1]){
        trace(c+s*5.68,22.96+end*2.745)
        near(high(c+s*2.41,22.96+end*1.046),.108)
      }
    }
    trace(c,22.96)
  }
  for(const z of [9.6,18.68,27.75,36.45])trace(3.245,z)
  for(const u of [-8,-4,-2,0,2,4,8])near(high(u,14),.108)
  // Sample a straight line in each direction to catch seams, overlapping
  // faces and missing patches under the new inlays.
  for(let i=0;i<160;i++){
    for(const [u,v] of [[-34.08+i*.431,13.776],[2.757,1.86+i*.259]]){
      const h=high(u,v),[x,,z]=local(u,h,v)
      assert.ok(h>=.1079&&h<=.1261)
      assert.ok(Math.abs(grid.approach(x,z)-h)<.021,'Grid mismatch at '+[u,v])
    }
  }
  if(detail){
    marks.parapet=parapet
    marks.attic=attic
    marks.wing=right.pt(right.w*.3,.108,0)
    marks.corners=court.slice(0,2)
    marks.triangles=ground.geometry.index.count/3
    marks.casts=casts
  }
}
if(process.argv.includes('--json'))console.log(JSON.stringify(marks))
else console.log('Palazzo Reale ·',marks.casts*2,'rays, 2 LODs,',marks.triangles,'court triangles')

