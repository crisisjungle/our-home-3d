// Flight dynamics and geometry tests, independent of the renderer.
import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {suspension} from '../web/airship/motion.js'
import {waveField} from '../web/airship/waves.js'
import {contacts,contactSpray,limit} from '../web/code-world/contact.js'
import {footfalls} from '../web/code-world/footsteps.js'
import {canopyMap} from '../web/skylands/rock-surface.js'
import {buildMesas,spillways} from '../web/skylands/rock-mesas.js'
import {sail,datum,draft} from '../web/airship/pilot.js'
import {guide} from '../web/airship/guide.js'
import {jets,jetPath,sampleJet} from '../web/skylands/fall-course.js'
const map=canopyMap()
buildMesas(map)
const f0=()=>({x:0,z:0,alt:0,setting:0,balloons:18,yaw:0,v:0,turn:0,speed:0,motion:{wet:0}})
for(const hz of [15,24,30,60,120]){
  const f=f0(),route=guide(f)
  assert.ok(route.begin('crossing')&&route.crossing)
  let hit=0,skim=0,t=0
  for(let n=1;route.active&&n<=hz*66;n++){
    const input=route.drive();t=n/hz
    if(input.level!=null){f.level=input.level;f.setting=f.balloons}
    const msg=sail(f,'cliffs',map.heightAt,1/hz,input.steer,input.drive,false)
    assert.ok(!msg||f.speed>0,'Stuck at '+hz+' Hz / '+t+' s')
    if(contacts(f.x,f.alt,f.z,t).length)hit+=1/hz
    if(f.alt<=draft-datum('cliffs')+.02){skim+=1/hz;f.motion.wet=.78}
  }
  assert.ok(!route.active&&!route.crossing&&t>46&&t<60)
  assert.ok(hit>3&&hit<6&&skim>8&&skim<15)
  assert.ok(f.alt>-140,'The flight should climb clear of the sea')
  console.log(hz+' Hz',t.toFixed(2)+' s',hit.toFixed(2)+' s in spray',skim.toFixed(2)+' s skimming')
}

// Follow the actual, continuously damped floats, including the time when
// the hull has left the water but spray is still returning to the surface.
await R.init()
{
  const craft={...f0(),active:true},route=guide(craft),body=suspension(true)
  const sim=contactSpray(),dt=1/30,world={id:'cliffs',outside:{}}
  route.begin('crossing')
  let firstDry=0,after=0
  try{
    for(let n=0;n<54*30;n++){
      const a=route.active?route.drive():{steer:0,drive:0}
      if(a.level!=null){craft.level=a.level;craft.setting=craft.balloons}
      sail(craft,'cliffs',map.heightAt,dt,a.steer,a.drive,false)
      const field=world.outside.wake?.field
      const m=body.update(dt,craft,{water:-245,waves:field})
      if(m.splash&&!field)world.outside.wake={field:waveField(craft.x,craft.z)}
      world.outside.wake?.field.tick(dt,craft)
      sim.update(dt,craft,world)
      if(n>46*30&&m.waterGap>4){
        if(!firstDry)firstDry=sim.state.count
        if(m.waterGap>45)after=Math.max(after,sim.state.count)
      }
    }
    console.log('Departing the water',firstDry,'airborne letters, residual wetness',sim.state.wet,'remaining',sim.state.count)
    assert.ok(firstDry>0&&after===0&&sim.state.count===0&&sim.state.wet<1e-6)
  }finally{body.dispose()}
}

// Test at all four actual cascades and above their lips. The position
// tracks a parcel of water falling under gravity, including lateral drift.
for(const fall of spillways){
  const q=jetPath(fall,jets[3],0)
  const [x,y,z]=sampleJet(q,.61,9)
  assert.ok(contacts(x,y-5.8,z,9).length)
  assert.equal(contacts(x,fall.y+1,z,9).length,0)
  assert.equal(contacts(x+2*fall.w+300,y,z,9).length,0)
}
const f={...f0(),active:true,x:114,z:447,speed:16,motion:{time:0,windX:1,windZ:0,vertical:0}}
const atlas={id:'cliffs',outside:{}},touches=[]
const spray=contactSpray((...v)=>touches.push(v))
function advance(n){
  for(let i=0;i<n;i++){
    f.motion.time+=1/60
    spray.update(1/60,f,atlas)
  }
}
advance(90)
assert.ok(spray.state.impact>0&&spray.state.count>50&&spray.state.count<=limit)
assert.ok(touches.length&&touches.every(v=>v.every(Number.isFinite)))
assert.ok(spray.particles.some(p=>p.kind===2)&&spray.particles.some(p=>p.kind===3))
assert.ok(spray.particles.every(p=>[p.x,p.y,p.z,p.vx,p.vy,p.vz].every(Number.isFinite)))
f.motion.frozen=true
const held=structuredClone(spray.particles)
advance(20)
assert.deepEqual(spray.particles,held)
f.motion.frozen=false;f.x=-900
advance(1)
assert.equal(spray.state.count,0,'Teleport must not stretch the old wake across the map')
atlas.outside.cloudAt=()=>.8
for(let n=0;n<55;n++){f.z+=.38;advance(1)}
assert.ok(spray.state.cloud>.6&&spray.particles.some(p=>p.kind===0))
advance(160)
assert.equal(spray.state.count,0,'The wake should disperse after we stop')
Object.assign(f.motion,{waterGap:.55,splash:.87,wet:.68})
advance(1)
assert.ok(spray.particles.some(p=>p.kind===1&&p.vy>0))
assert.ok(spray.particles.some(p=>p.x<f.x)&&spray.particles.some(p=>p.x>f.x))

const feet=footfalls(),root={x:0,y:0,z:0}
assert.equal(feet.walk(root,{},0),false)
assert.equal(feet.walk(root,{},.22),false)
root.x=.51
assert.ok(feet.walk(root,{},.44))
const stamp=feet.marks[0].w
assert.equal(feet.walk(root,{},2),false)
assert.equal(feet.marks[0].w,stamp,'No new pulse from a blocked step')
root.z=8
assert.equal(feet.walk(root,{},2.1),false)
const hike={e:-10,n:20,floor:8}
feet.walk(root,{hike,external:true},2.2)
hike.n+=.5
assert.ok(feet.walk(root,{hike,external:true},2.45))
assert.equal(feet.marks[0].y,8)
assert.ok(Math.abs(feet.marks[0].x-10)<.1)
assert.equal(feet.walk(root,{external:true},2.5),false)
console.log('Contact, return, dissipation, stopping, terrain and walking checks passed')
