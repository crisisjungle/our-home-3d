import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera,Vector3} from 'three'
import {oceanWorld} from '../web/ocean/pelagic.js'
import {forms,avatars} from '../web/ocean/bodies.js'
import {instruments} from '../web/ocean/pilot.js'
import {finPoint} from '../web/ocean/pod.js'

const scene=new Scene(),camera=new PerspectiveCamera(59,1.78,.01,3000)
const world=oceanWorld(scene),avatar=avatars(scene,world.water)
const hit=world.surface.impact,events=[]
world.surface.impact=e=>{events.push(e);hit(e)}
assert.deepEqual(forms.map(f=>f.id),['sub','clown','butterfly','queen','turtle','ray','whale','puffer','sohal'])
assert.equal(new Set(forms.map(f=>f.speed)).size,forms.length)
avatar.choose(6)
const whale=avatar.bodies[6].children[0]
const tip=new Vector3(),bend={x:0,y:0,z:0}
function inFrame(pilot){
  const s=pilot.breach
  bend.x=s.stroke;bend.y=s.curl;bend.z=s.flare
  whale.updateWorldMatrix(true,false)
  for(const [x,y,z] of [[7.77,.29,0],[-8.23,.21,3],[-8.23,.21,-3],[-2.14,-2.02,4.98],[-2.14,-2.02,-4.98]]){
    finPoint(tip,x,y,z,s.strokeTime,bend).applyMatrix4(whale.matrixWorld).project(camera)
    assert.ok(Math.abs(tip.x)<1&&Math.abs(tip.y)<1&&tip.z<1,'lost a tip '+tip.toArray())
  }
}

function exercise({fps=30,patch=0,aspect=16/9,chase=true,reduce=false,
  fast=false,turn=0,brake=false,depth,yaw=0,z}={}){
  const pilot=instruments(camera,world,avatar,reduce)
  pilot.init(world.patches[patch])
  if(depth!=null)pilot.position.y=-depth
  if(z!=null)pilot.position.z=z
  if(yaw)pilot.compose(yaw)
  const p=pilot.position,dt=1/fps,phase=new Set()
  let time=0,peak=-Infinity,bank=0,fall=false,plume=false,under=false,drips=false
  events.length=0
  function step(){
    pilot.move(dt,time,false)
    time+=dt
    pilot.update(dt,aspect,{chase})
    avatar.update(time,dt,pilot,chase,false,1)
    world.surface.update(time,camera,dt)
    assert.ok(avatar.bodies[6].visible&&avatar.root.position.equals(p))
    assert.ok(p.y>=world.floor(p.x,p.z)+pilot.clearance-.001,'belly below reef')
    assert.ok(camera.position.y>world.floor(camera.position.x,camera.position.z))
    assert.ok(Number.isFinite(camera.fov)&&camera.fov<120&&camera.near>.001)
    if(chase&&p.y>2.7&&!turn&&!yaw)inFrame(pilot)
  }
  pilot.keys.add('Space')
  if(fast){pilot.keys.add('ShiftLeft');pilot.keys.add('KeyW')}
  if(turn)pilot.keys.add(turn<0?'KeyA':'KeyD')
  for(let i=0;i<fps*8;i++){
    if(brake&&i===Math.round(fps*.77)){
      pilot.keys.delete('Space')
      pilot.keys.add('KeyC')
    }
    step()
    const s=pilot.breach
    phase.add(s.phase)
    peak=Math.max(peak,p.y)
    bank=Math.max(bank,Math.abs(s.bank))
    fall||=s.phase==='air'&&s.pitch<-.45&&pilot.velocity.y<-4
    const water=scene.getObjectByName('胸鳍和尾叶沥下的水珠')
    drips||=!!water?.visible&&water.geometry.instanceCount>100
    if(events[1]){
      const age=time-events[1].time
      if(age>.47&&age<.67&&camera.position.y>.76)plume=true
      if(age>1&&camera.position.y<-.25)under=true
    }
  }
  assert.deepEqual(events.map(e=>e.kind),['breach','entry'])
  assert.ok(events[1].time>events[0].time+1.15&&events.every(e=>e.speed>5&&e.radius>=1))
  assert.ok(phase.has('lunge')&&phase.has('air')&&phase.has('return'))
  assert.ok(peak>4&&bank>(reduce?.23:.68)&&fall&&drips)
  assert.ok(!chase||plume)
  assert.ok(under&&pilot.breach.phase==='swim')
  if(chase&&!turn&&!fast&&!yaw)assert.ok(camera.position.y<0,'lost the swimmer behind the surface')
  assert.equal(scene.getObjectByName('胸鳍和尾叶沥下的水珠').visible,false)
  return {pilot,step,peak,entry:events[1].time,x:p.x}
}

const ordinary=exercise()
assert.ok(ordinary.peak>7&&ordinary.peak<8.4)
for(const fps of [15,60,120]){
  const r=exercise({fps,aspect:fps===60?.51:1.72})
  assert.ok(Math.abs(r.peak-ordinary.peak)<.16&&Math.abs(r.entry-ordinary.entry)<.08)
}
assert.ok(exercise({fast:true}).peak>ordinary.peak+1.64)
assert.ok(exercise({brake:true,chase:false}).entry<ordinary.entry-.35)
assert.ok(exercise({turn:-1}).x<-5&&exercise({turn:1}).x>5)
exercise({patch:7,reduce:true})
exercise({yaw:Math.PI})
exercise({depth:.51,z:16,yaw:Math.PI})
const {pilot,step}=exercise({depth:.26})
pilot.keys.clear();step()
pilot.keys.add('Space')
for(let i=0;i<45;i++)step()
assert.equal(pilot.breach.phase,'air')
assert.deepEqual(events.map(e=>e.kind),['breach','entry','breach'])
pilot.clear()
avatar.choose(0)
assert.ok(!pilot.breach.manual&&!avatar.bodies[6].visible)
assert.ok(!scene.getObjectByName('胸鳍和尾叶沥下的水珠').visible)
console.log('Whale launch, roll, re-entry, held keys, two cameras, coast avoidance and role reset passed')
