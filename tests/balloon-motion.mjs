// Frame continuity and space conversion use the same instance and vertex
// buffers that the exterior and roof cameras draw.
import assert from 'node:assert/strict'
import {Group,PerspectiveCamera,Vector3} from 'three'
import {bouquet} from '../web/airship/bouquet.js'
import {perBundle,tie,radius} from '../web/airship/lift.js'
import {driftCapacity} from '../web/airship/balloon-drift.js'

const Y=new Vector3(0,1,0),hull=new Group()
const f={external:true,balloons:18,x:51,z:-90,alt:42,yaw:.61,speed:0,v:0,turn:0}
const m=f.motion={pitch:0,roll:0,heave:0,windX:3.67,windZ:1.3,gust:.51,showCanopy:true}
const canopy=bouquet({overIceland:{value:false},sun:{value:new Vector3(.65,.65,-.45).normalize()}})
hull.add(canopy.group)
const {physics,group}=canopy,[lines,cluster,free]=group.children
const [loose,tails]=free.children
const xyz=(buffer,i)=>new Vector3().fromBufferAttribute(buffer,i)
const framePoint=(obj,v)=>v.applyMatrix4(obj.matrixWorld).applyAxisAngle(Y,f.yaw).add(new Vector3(f.x,f.alt,f.z))
const centre=(obj,i)=>framePoint(obj,xyz(obj.geometry.attributes.offset,i))
const close=(a,b,eps=5e-5)=>assert.ok(a.distanceTo(b)<eps,'端点偏差 '+a.distanceTo(b))
function step(frames,dt=1/60){
  for(let i=0;i<frames;i++){
    if(!m.frozen){
      f.yaw+=dt*f.turn*.77
      f.z+=dt*f.speed*Math.cos(f.yaw);f.x+=dt*f.speed*Math.sin(f.yaw)
      f.alt+=dt*f.v
    }
    hull.rotation.set(m.pitch,0,m.roll);hull.position.y=m.heave
    canopy.tick(dt,f)
  }
  hull.updateMatrixWorld(true)
}
function checkTies(){
  const pos=lines.geometry.attributes.position,{offset,stem}=cluster.geometry.attributes
  let n=0
  for(const c of physics.columns){
    if(!c.levels[0].scale)continue
    assert.equal(pos.getY(n),0)
    for(let i=0;i<7;i++,n+=2){
      if(i)close(xyz(pos,n),xyz(pos,n-1))
      assert.ok(xyz(pos,n+1).applyQuaternion(group.quaternion).y>=.219)
    }
    for(const s of c.levels){
      if(!s.scale)break
      const b=s.below
      if(b){
        close(xyz(pos,n),xyz(offset,b.index).addScaledVector(xyz(stem,b.index),1.12*b.size))
        n+=2
      }
      close(xyz(pos,n-1),xyz(offset,s.index).addScaledVector(xyz(stem,s.index),-tie*s.size))
    }
  }
  assert.equal(n,lines.geometry.drawRange.count)
}
function checkDrift(){
  const pos=tails.geometry.attributes.position
  let n=0
  assert.equal(loose.geometry.instanceCount,physics.drifting.length)
  for(const [i,a] of physics.drifting.entries()){
    close(centre(loose,i),a.p)
    close(framePoint(tails,xyz(pos,n)),a.p.clone().addScaledVector(a.up,-a.radius*tie))
    let length=0
    for(let j=0;j<a.n;j++,n+=2){
      if(j)close(xyz(pos,n),xyz(pos,n-1))
      length+=xyz(pos,n).distanceTo(xyz(pos,n+1))
    }
    if(a.long||a.age>.62)assert.ok(Math.abs(length-a.length)<.0001)
  }
  assert.equal(n,tails.geometry.drawRange.count)
}

step(90)
const start=group.quaternion.clone()
f.speed=63;f.turn=1;m.ax=34;m.az=59
step(1)
assert.ok(start.angleTo(group.quaternion)<.012,'加速首帧不应瞬间倾倒')
m.pitch=.128;m.roll=-.21
step(84)
const lean=Y.clone().applyQuaternion(group.quaternion)
assert.ok(lean.z<-.16&&lean.x<-.14)
checkTies()
f.turn=-1;m.ax=-32;m.az=0;m.pitch=.036;m.roll=.19;m.heave=.29
step(87)
assert.ok(Y.clone().applyQuaternion(group.quaternion).x>.13)
checkTies()

// Snapshots before and immediately after a cut must agree in world space,
// including the height and velocity of a banking, moving chimney.
const old=Array.from({length:cluster.geometry.instanceCount},(_,i)=>centre(cluster,i))
f.balloons-=2
step(1,0)
assert.equal(physics.drifting.length,2*perBundle)
assert.equal(physics.loose.length,2*perBundle)
assert.ok(physics.drifting.some(a=>a.long)&&physics.drifting.some(a=>!a.long))
const front=new Vector3(0,0,1).applyAxisAngle(Y,f.yaw)
for(const a of physics.drifting){
  close(a.p,old[a.s.index])
  assert.ok(a.v.dot(front)>f.speed*.66)
}
checkDrift()
step(29)
checkDrift()

// A new heading can rotate the rendering frame, never the released objects.
const world=physics.drifting.map(a=>a.p.clone())
f.yaw+=1.14;f.alt-=8;f.x+=16
m.roll=-.21;m.pitch=-.13;m.heave=-.18
step(1,0)
for(const [i,p] of world.entries())close(centre(loose,i),p)
checkDrift()
const q=group.quaternion.clone()
m.frozen=true
step(47)
assert.ok(q.angleTo(group.quaternion)<1e-6)
for(const [i,p] of world.entries())close(centre(loose,i),p)
m.frozen=false

// Hidden cabin rigs still advance their simulation, without touching the
// instance buffers until the roof viewer is visible.
f.external=m.showCanopy=false
const rev=cluster.geometry.attributes.offset.version
f.balloons+=2;f.speed=f.turn=0;m.pitch=m.roll=m.ax=0
step(154)
assert.equal(cluster.geometry.attributes.offset.version,rev)
assert.equal(physics.loose.length,0)
assert.equal(physics.drifting.length,2*perBundle)
assert.ok(physics.slots.slice(0,physics.total).every(s=>s.scale===1))
m.showCanopy=true
step(1)
checkTies();checkDrift()
assert.ok(cluster.geometry.attributes.offset.version>rev)
// The pilot can look up at a departing balloon without the attached rack
// being drawn into the windscreen. The periscope is still on layer zero.
f.external=f.cockpit=true;m.showCanopy=false
const hidden=cluster.geometry.attributes.offset.version
step(17)
assert.equal(cluster.geometry.attributes.offset.version,hidden)
assert.ok(!cluster.layers.isEnabled(4)&&!lines.layers.isEnabled(4))
assert.ok(cluster.layers.isEnabled(0)&&lines.layers.isEnabled(0))
checkDrift()
f.cockpit=false;m.showCanopy=true
step(1)
assert.ok(cluster.layers.isEnabled(4)&&lines.layers.isEnabled(4))
checkTies()
canopy.reset()
assert.equal(physics.drifting.length,0)
assert.equal(physics.total,0)
assert.ok(!free.visible)

// Hovering releases must rise and separate even when the hull holds still.
// Individual age, slipstream and crosswind give varied departures and fades.
step(68)
f.balloons-=2
step(1,0)
const launch=physics.drifting.map(a=>a.p.clone())
step(300)
const tracks=physics.drifting.map((a,i)=>a.p.clone().sub(launch[i]))
assert.equal(tracks.length,2*perBundle)
assert.ok(tracks.every(d=>d.y>7))
assert.ok(Math.max(...tracks.map(d=>d.y))-Math.min(...tracks.map(d=>d.y))>10)
assert.ok(Math.max(...tracks.map(d=>d.z))-Math.min(...tracks.map(d=>d.z))>12)
checkDrift()
step(250)
assert.ok(physics.drifting.some(a=>a.opacity<.72)&&physics.drifting.some(a=>a.opacity>.98))
step(360)
assert.equal(physics.drifting.length,0)
assert.ok(!free.visible)
console.log('悬挂惯性、绳结、剪绳连续性、世界坐标漂移、尾绳、悬停、屋顶镜与渐隐通过')

// Force enough successive full-bouquet releases to exceed the free pool.
// Draw ranges must remain bounded and all attached strings must recover.
canopy.reset();f.balloons=30;f.external=true;m.slack=1
step(1)
checkTies()
const outer=physics.columns.find(c=>c.levels[0].y>9).levels[0].index
const rackHeight=cluster.geometry.attributes.offset.getY(outer)
const throatHeight=cluster.geometry.attributes.offset.getY(0)
m.slack=0;step(1)
const takeup=cluster.geometry.attributes.offset.getY(0)-throatHeight
assert.ok(takeup>.4&&takeup<.9)
assert.ok(cluster.geometry.attributes.offset.getY(outer)>rackHeight+1.45)
checkTies()
for(let i=0;i<4;i++){
  f.balloons=6;step(2,.065)
  assert.ok(physics.drifting.length<=driftCapacity)
  assert.ok(tails.geometry.drawRange.count<=tails.geometry.attributes.position.count)
  assert.ok(loose.geometry.instanceCount<=loose.geometry.attributes.offset.count)
  f.balloons=30;step(52,.065)
  checkTies()
}
// A roof shot can follow an exterior draw in the same frame. All
// attributes must follow the sorted centres without mutating physics order.
const camera=new PerspectiveCamera(),points=cluster.geometry.attributes
const rows=physics.slots.slice(0,physics.total)
const lookup=new Map(rows.map(s=>[Math.fround(s.px)+','+Math.fround(s.py)+','+Math.fround(s.pz),s]))
assert.ok(cluster.material.transparent)
const radiusAt=h=>{
  const p=points.position
  let best=Infinity,r
  for(let i=0;i<p.count;i++){
    const delta=Math.abs(p.getY(i)-h)
    if(delta<best){r=Math.hypot(p.getX(i),p.getZ(i));best=delta}
  }
  return r
}
assert.ok(radiusAt(-.65)<radiusAt(.7)*.83,'下部要向扎口收窄')
assert.ok(radiusAt(-1.22)<.08)
for(const eye of [[18,35,-3],[-20,3,9],[18,35,-3]]){
  camera.position.set(...eye)
  const local=cluster.worldToLocal(camera.position.clone())
  canopy.sort(camera,120)
  const far=cluster.geometry.drawRange.count
  const nearest=xyz(points.offset,rows.length-1).distanceTo(local)
  canopy.sort(camera,30*nearest/(camera.projectionMatrix.elements[5]*radius))
  const mid=cluster.geometry.drawRange.count
  assert.ok(cluster.geometry.drawRange.start>0&&mid>far)
  canopy.sort(camera,2400)
  assert.ok(cluster.geometry.drawRange.count>mid)
  assert.equal(cluster.geometry.drawRange.start,0)
  let last=Infinity
  for(let i=0;i<rows.length;i++){
    const centre=xyz(points.offset,i),s=lookup.get(centre.toArray().join(','))
    const d=centre.distanceToSquared(local)
    assert.ok(d<=last+1e-5)
    last=d
    close(xyz(points.stem,i),new Vector3(s.ux,s.uy,s.uz))
    close(xyz(points.dye,i),new Vector3(s.color.r,s.color.g,s.color.b))
    assert.ok(Number.isFinite(points.penumbra.getW(i)))
    assert.equal(physics.slots[i],rows[i])
  }
}
step(1)
checkTies()
console.log('屋外与屋顶镜交替排序、颜色、扎口和受光数据通过')
canopy.dispose()
console.log('连续大批剪绳与回充缓冲上限通过')
