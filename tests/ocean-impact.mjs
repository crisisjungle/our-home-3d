import assert from 'node:assert/strict'
import {Scene,PerspectiveCamera} from 'three'
import {amphibian} from '../web/ocean/splash.js'
import {horizon,waveHeight} from '../web/ocean/horizon.js'

const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,`${a} differs from ${b}`)
// The first sheet begins when the rounded hull reaches the surface, not
// when the pilot passes zero. Reversing the stroke can never queue a movie.
for(const fps of [24,60,120]){
  const events=[],dt=1/fps
  const sea={surface:{height:()=>0,impact:e=>events.push(e)}}
  const craft={index:0,form:{id:'sub'}},pilot={position:{x:7,y:1.6,z:0},velocity:{x:0,y:-1.5,z:-3}}
  const gear=amphibian(sea,craft,pilot)
  gear.track(0,0)
  assert.ok(!gear.wet&&gear.flying)
  for(let i=1;i<=2*fps;i++){
    const t=i*dt
    pilot.position.y=1.6-1.5*t
    pilot.position.z=-3*t
    gear.track(t,dt)
    if(i===fps)assert.ok(gear.wet&&pilot.position.y>0)
  }
  const high=gear.stroke
  assert.ok(high>5&&high<10&&!gear.flying)
  gear.track(2,0)
  close(high,gear.stroke)
  pilot.velocity.y=1.5
  for(let i=1;i<=2.4*fps;i++){
    const t=2+i*dt
    pilot.position.y=-1.4+1.5*(t-2)
    pilot.position.z=-3*t
    gear.track(t,dt)
  }
  assert.ok(!gear.wet&&gear.flying)
  assert.deepEqual(events.map(e=>e.kind),['entry','breach'])
  for(const e of events){close(e.z,-3*e.time);close(e.x,7);assert.ok(e.speed>1.5)}
  assert.ok(Math.abs(events[0].time-(1.6-.316)/1.5)<dt+.04)
  craft.index=1;craft.form={id:'clown',size:.13}
  pilot.position.y=-.5
  gear.track(5,dt)
  assert.equal(events.length,2,'changing species created a breaking wave')
}
const x=54.25,z=-8970.375
const strike={x,z,radius:1.24,speed:14,vx:7,vz:0,kind:'entry',roll:-1}
const scene=new Scene(),camera=new PerspectiveCamera(64,1.78,.012,3000)
camera.position.set(x,.03,z)
const preference={matches:false},original=globalThis.matchMedia
globalThis.matchMedia=()=>preference
const sea=horizon(scene)
if(original)globalThis.matchMedia=original
else delete globalThis.matchMedia
const surface=scene.getObjectByName('海水折射与波光')
const root=surface.parent,u=surface.material.uniforms
const cells=root.children.filter(c=>c.geometry?.isInstancedBufferGeometry)
const sheets=root.children.filter(c=>c.name==='破水浪冠')
const count=()=>u.collisionCount.value
const active=()=>cells.find(c=>c.visible)
const displaced=(a,b,t)=>sea.height(x+a,z+b,t)-waveHeight(x+a,z+b,t)

sea.update(0,camera,0)
assert.equal(count(),0)
assert.equal(cells.length,sheets.length)
assert.ok(cells.length>1)
for(const event of [{speed:.1},{radius:0},{vx:Infinity},{z:NaN},{kind:'unknown'}]){
  sea.impact({...strike,...event})
}
sea.update(.01,camera,.01)
assert.equal(count(),0)
close(displaced(0,0,.01),0)

// One contact can be reported at several physics substeps. The same
// fractional hit must give the same displacement at every render rate.
function simulate(fps,event=strike){
  sea.clearImpacts()
  sea.update(1,camera,0)
  for(let i=0;i<8;i++)sea.impact({...event,time:1.006})
  for(let n=1;n<=fps/2;n++)sea.update(1+n/fps,camera,1/fps)
  assert.equal(count(),1)
  assert.equal(cells.filter(c=>c.visible).length,1)
  const cell=active(),uniforms=cell.material.uniforms
  close(uniforms.age.value,.494)
  close(u.gap.value,camera.position.y-sea.height(x,z,1.5))
  close(u.collision.value[0].x,0)
  close(u.collision.value[0].y,0)
  return Array.from({length:72},(_,i)=>displaced((i-36)/8,.61,1.5))
}
const profile=simulate(24)
assert.ok(Math.max(...profile)>.1)
assert.ok(Math.min(...profile)<-.05)
for(const fps of [30,60,120]){
  simulate(fps).forEach((v,i)=>close(v,profile[i]))
}

// Pausing the game freezes the wake even when the camera or clock moves.
// Keep the centre in world space and send small eye-relative offsets to GL.
camera.position.set(x-1.12,-1,z+.076)
sea.update(33,camera,0)
close(u.collision.value[0].x,1.12)
close(u.collision.value[0].y,-.076)
profile.forEach((h,i)=>close(displaced((i-36)/8,.61,33),h))
sea.update(30,camera)
assert.equal(count(),0)
assert.ok([...cells,...sheets].every(c=>!c.visible))

function burst(event){
  sea.clearImpacts()
  sea.update(2,camera,0)
  sea.impact(event)
  sea.update(2.05,camera)
  const {geometry,material}=active(),{birth,flight,grain}=geometry.attributes
  const n=geometry.instanceCount
  let side=0,above=0,below=0,delay=0
  for(let i=0;i<n;i++){
    const vy=flight.getY(i),air=flight.getW(i)<2
    assert.ok(air?vy>0:vy<0)
    assert.ok(grain.getX(i)>0&&grain.getY(i)>0)
    assert.ok(birth.getW(i)>=0&&Number.isFinite(birth.getY(i)))
    if(air){
      side+=Math.sign(birth.getZ(i))*vy
      above+=vy
      delay+=vy*birth.getW(i)
    }else below-=vy
  }
  assert.ok(above>0&&below>0)
  return {side,n,above,below,delay:delay/above,peak:material.uniforms.launch.value}
}
const landing=burst(strike),other=burst({...strike,roll:1})
const takeoff=burst({...strike,kind:'breach'})
assert.ok(landing.side>0&&other.side<0)
assert.ok(landing.delay>takeoff.delay+.06)
assert.ok(landing.below>takeoff.below)
const small=burst({...strike,radius:.095,speed:2.5,vx:1.2})
assert.ok(small.n<landing.n&&small.peak<landing.peak*.35)
preference.matches=true
const quiet=burst(strike)
assert.ok(quiet.peak<landing.peak*.5&&quiet.n<landing.n)
preference.matches=false

// Repeated crossings share a fixed pool. The last wake can expire far
// below the horizon and must not reappear when the player surfaces.
const resources=new Set()
root.traverse(o=>{
  if(o.geometry)resources.add(o.geometry)
  if(o.material)resources.add(o.material)
})
resources.add(u.wind.value)
for(let i=0;i<64;i++){
  sea.impact({...strike,x:x+3*(i%9),kind:i%2?'entry':'breach'})
  sea.update(2.1+i*.05,camera,.05)
  assert.ok(count()<=cells.length)
}
assert.equal(count(),cells.length)
for(const mesh of [...cells,...sheets]){
  assert.ok(resources.has(mesh.geometry)&&resources.has(mesh.material))
}
camera.position.y=-8336
sea.update(21,camera)
assert.equal(root.visible,false)
assert.equal(count(),0)
camera.position.y=160
sea.update(22,camera,1)
assert.equal(root.visible,true)
assert.equal(surface.visible,true)
assert.ok(cells.every(c=>c.geometry.instanceCount===0))
close(displaced(0,0,22),0)
sea.impact(strike)
sea.update(22.1,camera,.1)
assert.equal(count(),1)
sea.clearImpacts()
assert.equal(count(),0)
assert.ok([...cells,...sheets].every(c=>!c.visible))
for(const resource of resources)resource.addEventListener('dispose',()=>resources.delete(resource))
sea.dispose()
assert.equal(resources.size,0)
assert.equal(scene.children.length,0)
console.log('Waterline impacts passed at 24, 30, 60 and 120 fps. Checked roll, buoyancy, scale, pause, rewind, culling and disposal.')
