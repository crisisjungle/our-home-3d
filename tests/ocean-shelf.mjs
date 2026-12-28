import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,Vector3} from 'three'
import {oceanWorld} from '../web/ocean/pelagic.js'
import {avatars,forms} from '../web/ocean/bodies.js'
import {instruments} from '../web/ocean/pilot.js'
import {passage} from '../web/ocean/passage.js'
import {crossings,crossingAt} from '../web/ocean/pass-view.js'
import {undercurrent} from '../web/ocean/stream.js'
import {depthAt,extent,fraction,guide,landform,maxDepth,moorings,nearest,seafloor,sectionX,
  sectionZ,stationDepth,transect,transitAt,transitDepth,zoneIndex} from '../web/ocean/shelf.js'

function close(a,b,eps=.0001){
  assert.ok(Math.abs(a-b)<eps,a+' differs from '+b)
}
let prev=-1
for(let i=0;i<=10000;i++){
  const u=i/10000,d=depthAt(u),s=sectionZ(u)
  assert.ok(d>prev)
  prev=d
  close(fraction(d),u)
  close(transitDepth(transitAt(d)),d)
  close(sectionX(s),u)
  close(stationDepth(-transect(d).z),d)
  const g=guide(d)
  assert.ok(seafloor(g.x,g.z)<=-d-.278,'ground above the route at '+d)
}
close(sectionZ(1),extent)
assert.deepEqual([0,199.9,200,999.9,1000,4000,5999.99,6000,8336].map(zoneIndex),[0,0,1,1,2,3,3,4,4])
assert.deepEqual([0,-38,-1287,-4500,-8000,-8970,-11000].map(z=>landform(0,z)),
  ['浅海礁坪','大陆架 · 珊瑚礁','大陆坡','深海平原','海沟内壁','海沟谷底','海沟外壁'])
// Both edges of every field must agree where the fine relief meets sand.
for(const m of moorings){
  assert.equal(nearest(m.point).mark,m)
  assert.equal(zoneIndex(m.leg.depth),m.leg.zone)
  if(!m.ground)continue
  close(seafloor(m.x,m.z),m.y+m.ground(0,0))
  for(const radius of [12.5,m.leg.id>=9?42:20])for(let j=0;j<72;j++){
    const a=2*Math.PI*j/72
    const y=r=>seafloor(m.x+r*Math.sin(a),m.z+r*Math.cos(a))
    close(y(radius-.00001),y(radius+.00001),.003)
  }
}

const scene=new Scene(),camera=new PerspectiveCamera(60,1.68,.006,3000)
const world=oceanWorld(scene),avatar=avatars(scene,world.water)
const pilot=instruments(camera,world,avatar),run=passage(pilot,world)
const roots=world.patches.map(p=>p.root)
assert.equal(new Set(roots).size,23)
// First bend. A swimming eye should pass above the short branches, while
// the observation camera can approach the rock underneath them.
for(const [cx,cz] of [[-2.31,-3.41],[-2.26,-3.35],[-2.4,-3.38]]){
  assert.ok(world.floor(cx,cz)>world.floor(cx,cz,false)+.15,'missing coral clearance')
}
close(world.floor(0,-1.1),world.floor(0,-1.1,false))
for(const item of world.patches){
  const {x,y,z}=item.mark
  assert.ok(world.floor(x,z)+pilot.clearance<y,'insufficient clearance at '+item.mark.leg.title)
  assert.ok(item.root.position.equals(item.mark.point))
  assert.equal(item.root.parent,scene)
}
let checks=0
function measure(start,go,monotone=false,fps=40){
  pilot.init(world.patches[start-1])
  go()
  const p=pilot.position,goal=run.goal.clone()
  const last=p.clone(),axis=new Vector3(),old=new Vector3()
  const n=Math.ceil(run.duration*fps),step=run.duration/n
  let peak=0,gap=1e4,travel=0
  const dir=goal.y>p.y?1:-1
  for(let i=0;i<n;i++){
    if(i===Math.floor(n*.37)){
      run.pause(true)
      const u=run.progress
      assert.equal(run.tick(2.5),false)
      assert.ok(p.equals(last))
      assert.equal(run.progress,u)
      run.pause(false)
    }
    run.tick(step+(i===n-1?1e-7:0))
    pilot.move(step,i*step,true)
    pilot.update(step,1.68,{chase:true})
    const eye=camera.position
    for(const v of [eye,p])assert.ok(v.toArray().every(Number.isFinite))
    gap=Math.min(gap,p.y-world.floor(p.x,p.z)-pilot.clearance)
    assert.ok(eye.y>=world.floor(eye.x,eye.z)-.0001,'camera below ground at '+eye.toArray())
    camera.getWorldDirection(axis)
    if(i)peak=Math.max(peak,old.angleTo(axis)*180/Math.PI)
    old.copy(axis)
    const delta=p.distanceTo(last)
    travel+=delta
    if(monotone){
      assert.ok(dir*(p.y-last.y)>=-.005,'reversed at '+p.y)
      assert.ok(delta<1800*step,'jumped at '+p.y)
    }
    last.copy(p)
    checks++
  }
  assert.equal(run.active,false)
  assert.ok(gap>=-.00001)
  assert.ok(p.distanceTo(goal)<.00001)
  assert.equal(pilot.speed,0)
  return {peak,travel}
}
for(const slow of [true,false]){
  const {peak,travel}=measure(1,()=>run.dive(maxDepth,slow),true)
  assert.ok(peak<6.5,peak+' degrees')
  assert.ok(travel>11900&&travel<17500)
  if(slow)assert.ok(run.duration>118&&run.duration<129)
  else assert.ok(run.duration<=19)
}
const ascent=measure(23,()=>run.dive(3),true)
assert.ok(ascent.peak<7)
for(let i=1;i<23;i++){
  const {peak}=measure(i,()=>run.plot(i+1))
  assert.ok(peak<10,'large camera jerk at '+i+' > '+(i+1)+' = '+peak)
  assert.equal(nearest(pilot.position).mark,moorings[i])
}
for(const d of [0,3.1,5.55,12,17.6,78,85.27,128.6,233.8,823.1,1234.5,3380,4001.9,6932.7,8327,8336]){
  measure(1,()=>run.dive(d))
  close(pilot.depth,d)
}
const p=pilot.position
const [x,,z]=p.toArray()
run.dive(-.16)
run.tick(run.duration)
close(p.x,x)
close(p.z,z)
assert.ok(p.y>0)
run.dive(614.7)
for(let i=0;i<60;i++){
  run.tick(run.duration/60+1e-7)
  close(p.x,x)
  close(p.z,z)
}
close(p.y,-614.7)
assert.ok(world.patches.every((p,i)=>p.root===roots[i]&&p.root.parent===scene))

for(const [i,form] of forms.entries()){
  if(form.id==='whale')continue // Offset eye, splash and re-entry have their own tests in ocean-breach.mjs.
  avatar.choose(i)
  pilot.init(world.patches[0])
  pilot.keys.add('Space')
  pilot.keys.add('ShiftLeft')
  for(let j=0;j<115;j++){
    pilot.move(.02,j*.02,false)
    pilot.update(.02,1.68,{chase:false})
  }
  assert.ok(camera.position.equals(p)&&p.y>world.surface.height(p.x,p.z,2.28),form.name+' failed to reach the sky')
  pilot.keys.delete('Space')
  pilot.keys.add('KeyC')
  for(let j=0;j<380;j++){
    pilot.move(.02,(115+j)*.02,false)
    assert.ok(p.y-world.floor(p.x,p.z)>=form.space-.00001,'seabed strike '+form.name)
  }
  assert.ok(p.y< -2&&p.z< -1,form.name+' stopped at shelf')
  pilot.clear()
  assert.equal(pilot.speed,0)
}
// A held descent follows the shelf under manual control. Look, leave,
// brake or reverse at any time without a timer controlling the ride.
avatar.choose(0)
for(const fps of [24,60]){
  pilot.init(world.patches[0])
  pilot.keys.add('KeyC')
  const dt=1/fps,seen=new Set(),framed=new Set(),last=p.clone(),subject=new Vector3(),direction=new Vector3()
  let slowed=0
  for(let i=0;i<96*fps;i++){
    pilot.move(dt,i*dt,false)
    pilot.update(dt,1.68,{chase:true})
    if(pilot.passing>.56)slowed+=dt
    const d=-p.y
    for(const depth of [41,89,281,601,697,1000,2150,2888,3967,4960,5909,6941,8022])
      if(Math.abs(d-depth)<1.3)seen.add(depth)
    const band=crossingAt(d)
    if(band){
      const aim=subject.fromArray(band[6]).sub(camera.position)
      const distance=aim.length()
      const lens=camera.getWorldDirection(direction)
      if(aim.normalize().dot(lens)>.998&&distance<new Vector3().fromArray(band[7]).distanceTo(new Vector3().fromArray(band[6]))*1.15)
        framed.add(band[3])
    }
    assert.ok(p.y>=world.floor(p.x,p.z)+pilot.clearance-1e-6)
    assert.ok(camera.position.y>=world.floor(camera.position.x,camera.position.z))
    assert.ok(p.distanceTo(last)<dt*680,'instantaneous transfer on the slope')
    if(d===8336)break
    last.copy(p)
  }
  assert.equal(seen.size,13)
  assert.deepEqual(framed,new Set(crossings.map(b=>b[3])),'a subject never came into frame')
  assert.ok(slowed>13,'missed the observation bands')
  assert.ok(p.distanceTo(moorings.at(-1).point)<.01)
  for(let j=0;j<50;j++)pilot.move(dt,97+j*dt,false)
  assert.ok(p.distanceTo(moorings.at(-1).point)<.01,'drifted past the last fish')
  pilot.keys.delete('KeyC')
  pilot.keys.add('Space')
  for(let j=0;j<15;j++)pilot.move(dt,100+j*dt,false)
  assert.ok(p.y> -8335.8&&!pilot.alongShelf)
  pilot.init(world.patches[0])
  pilot.keys.add('KeyC')
  for(let j=0;j<42*fps;j++)pilot.move(dt,j*dt,false)
  assert.ok(pilot.alongShelf)
  pilot.drag(47,32)
  const yaw=pilot.yaw,pitch=pilot.pitch
  for(let j=0;j<fps*.5;j++)pilot.move(dt,42+j*dt,false)
  close(pilot.yaw,yaw);close(pilot.pitch,pitch)
  last.copy(p);pilot.keys.delete('KeyC')
  for(let j=0;j<fps;j++)pilot.move(dt,43+j*dt,false)
  assert.ok(p.distanceTo(last)<1&&!pilot.alongShelf,'sliding after C release')
  pilot.keys.add('KeyC');pilot.keys.add('KeyD')
  for(let j=0;j<fps;j++)pilot.move(dt,44+j*dt,false)
  assert.ok(!pilot.alongShelf,'ignored independent steering')
  pilot.clear()
}
console.log('Held descent: all 13 viewing bands, manual look, brake, steering, trench stop and reversal passed')
// The wake starts on both actual animated fins, not at a fixed pixel
// on the HUD. Its length must not depend on the frame rate.
avatar.choose(0)
function wakeAt(fps,turn,reduce=false){
  const effect=undercurrent(scene,pilot,avatar,reduce)
  const track=effect.root.getObjectByName('舷侧尾涡')
  const position=track.geometry.getAttribute('position')
  const mid=(i,out)=>out.fromBufferAttribute(position,i)
    .add(other.fromBufferAttribute(position,i+1)).multiplyScalar(.5)
  const edge=new Vector3(),other=new Vector3(),knot=new Vector3(),dir=new Vector3(),last=new Vector3()
  pilot.init(world.patches[0])
  const dt=1/fps
  for(let i=0;i<=2*fps;i++){
    const a=turn?.52*Math.sin(3*i*dt):0
    pilot.compose(a-pilot.yaw,-pilot.pitch)
    pilot.velocity.set(-Math.sin(a),0,-Math.cos(a)).multiplyScalar(18)
    pilot.move(dt,i*dt,true)
    pilot.update(dt,1.68,{chase:true})
    avatar.update(i*dt,dt,pilot,true,false,1)
    effect.update(dt,camera,true,false)
    assert.equal(effect.root.visible,!reduce)
    if(reduce)continue
    for(let j=0;j<2;j++){
      const base=j*position.count/2
      avatar.trailingEdge(j,edge)
      assert.ok(mid(base,knot).distanceTo(edge)<.00001,'lost the moving fin')
      if(i<fps*.8)continue
      last.copy(knot)
      for(let n=base+2;n<base+position.count/2;n+=2){
        mid(n,knot)
        const step=dir.subVectors(knot,last).length()
        assert.ok(Number.isFinite(step)&&step<.29,'torn wake')
        last.copy(knot)
      }
    }
  }
  const span=mid(0,knot).distanceTo(mid(position.count/2-2,last))
  effect.root.removeFromParent()
  return span
}
for(const fps of [16,24,30,60,120]){
  const span=wakeAt(fps,false)
  close(span,avatar.form.size*5.6*1.03,.08)
  wakeAt(fps,true)
}
wakeAt(60,false,true)
console.log('10,001 depth and chart samples,',checks,'travel frames, 23 attached references,',forms.length,'playable bodies and 5 wake frame rates passed')
