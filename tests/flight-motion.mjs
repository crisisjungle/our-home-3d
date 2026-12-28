import assert from 'node:assert/strict'
import R from '@dimforge/rapier3d-compat'
import {Group,PerspectiveCamera,Scene,Vector3} from 'three'
import {suspension} from '../web/airship/motion.js'
import {sail,draft,datum,trim} from '../web/airship/pilot.js'
import {waveField,gridSize} from '../web/airship/waves.js'
import {waterWake} from '../web/airship/wake.js'
import {sailboats} from '../web/airship/sailboats.js'
import {slipstream} from '../web/airship/slipstream.js'
import {flightDeck} from '../web/airship/flightdeck.js'
import {thrust} from '../web/airship/rush.js'

await R.init()
const start=()=>({active:true,x:0,z:0,alt:12,yaw:0,turn:0,speed:0,v:0,balloons:18})
const ocean=()=>-245
const close=(a,b,tol=1e-5)=>assert.ok(Math.abs(a-b)<tol,a+' ≠ '+b)
const fixed=[15,30,60,120]
// The first push is brief. Holding Shift must not retrigger it each frame,
// and releasing throttle must bring the angle back without a second push.
for(const fps of fixed){
  const drive=thrust(),dt=1/fps
  let peak=0,late=0,tail
  for(let i=0;i<fps;i++){
    assert.equal(drive.update(dt,0,true,82).hit,0)
  }
  for(let i=0;i<fps*3;i++){
    const {power,hit}=drive.update(dt,35+47*(1-Math.exp(-1.65*i*dt)),true,82)
    peak=Math.max(peak,hit)
    if(i>=fps*2){assert.equal(hit,0);late=power}
  }
  assert.ok(peak>.9&&late>.99)
  for(let i=0;i<fps*2;i++)tail=drive.update(dt,0,false,82)
  assert.ok(tail.power<.001&&tail.hit===0)
}
{
  const helm=flightDeck(),cam=new PerspectiveCamera(65,1.6,.2,2000),pilot=start(),rig=suspension()
  const m=rig.update(0,pilot),forward=new Vector3()
  const look=velocity=>{
    m.vertical=velocity
    for(let j=0;j<100;j++)helm.pose(cam,pilot,1/60)
    return cam.getWorldDirection(forward).y
  }
  const trim=look(0),down=look(-31),up=look(33)
  assert.ok(down<trim-.08&&up>trim+.08&&down>-.25&&up<.04)
  helm.look(290,-140);look(0)
  assert.ok(Math.abs(forward.x)>.5)
  helm.center(true);helm.pose(cam,pilot,0)
  close(cam.getWorldDirection(forward).y,trim)
  close(forward.x,0)
  helm.dispose();rig.dispose()
}
{
  const lines=slipstream(),light=new Vector3(1,0,0)
  assert.equal(lines.mesh.children.length,0,'舷侧风线不应附带屋檐尾迹')
  const uniforms=lines.mesh.material.uniforms
  const test={...start(),external:true}
  for(const [speed,vertical,windX] of [[82,0,5],[-37,1,-9],[0,-31,2],[0,33,-2]]){
    const dir=new Vector3(-windX,vertical,speed-1)
    test.speed=speed
    test.motion={airSpeed:dir.length(),windZ:1,windX,vertical,surge:1,time:1,waterGap:77,cloud:0}
    const phase=uniforms.motion.value.x
    lines.update(.05,test,light)
    assert.ok(lines.mesh.visible)
    close(uniforms.motion.value.x-phase,dir.length()*.05)
    close(uniforms.air.value.determinant(),1)
    close(new Vector3(0,0,1).applyMatrix3(uniforms.air.value).dot(dir.normalize()),1)
  }
  test.motion.frozen=true;lines.update(.01,test,light)
  assert.ok(!lines.mesh.visible)
  lines.dispose()
}
for(const fps of fixed){
  const launch=suspension(true),cruise=suspension(),f=start()
  let slack=1,peak=0
  for(let i=0;i<3*fps;i++){
    const a=launch.update(1/fps,f),b=cruise.update(1/fps,f)
    assert.ok(a.slack<=slack&&b.slack===0)
    slack=a.slack
    peak=Math.max(peak,a.heave-b.heave)
  }
  assert.ok(peak>.05&&peak<.16&&slack===0)
  close(launch.state.heave,cruise.state.heave,.002)
  launch.dispose();cruise.dispose()
}
const arrivals=[]
for(const fps of fixed){
  const f=start(),sim=suspension(),dt=1/fps
  let waves,hit=0,maxBank=0,pitch=0,cloud=0,peak=0
  const m=sim.update(0,f,{water:-245})
  const step=(i,drive,turn)=>{
    const t=i/fps,cloudAt=()=>t>=1&&t<1.7?1:0
    sail(f,'cliffs',ocean,dt,turn,drive,true)
    sim.update(dt,f,{water:-245,waves,cloudAt})
    if(m.splash){
      hit++;arrivals.push(t)
      assert.ok(m.wet>=0&&m.splash>.72&&m.impact>=m.splash&&m.spray>=m.splash)
      waves??=waveField(f.x,f.z)
    }
    waves?.tick(dt,f)
    maxBank=Math.max(maxBank,Math.abs(m.roll))
    pitch=Math.max(pitch,Math.abs(m.pitch));cloud=Math.max(m.cloud,cloud)
    peak=Math.max(peak,m.heave)
    assert.ok(f.alt>=-245+draft&&Math.abs(m.roll)<=.328&&Math.abs(m.pitch)<=.198)
    assert.ok(m.heave>=-.52&&m.heave<=.64&&Number.isFinite(m.airSpeed+m.follow+m.wet))
  }
  for(let i=1;i<=19*fps;i++){
    const t=i/fps
    if(i===3*fps)f.balloons=6
    step(i,Number(t<=4||t>14),Number(t>1.5&&t<3))
    if(t===3){
      assert.ok(m.roll<-.12&&m.releaseAge===0&&f.v<0&&f.v>=-10*dt)
      assert.ok(f.speed>75)
    }
    if(t===4)assert.ok(m.release>.55&&f.alt>5)
  }
  assert.equal(hit,1)
  assert.ok(peak>.2&&pitch>.07&&maxBank>.2&&cloud>.93)
  assert.ok(f.speed>36&&f.speed<62&&m.spray>.26&&m.wet>.07)
  close(f.alt,trim('cliffs',6))
  const pose=[m.time,m.pitch,m.roll,m.heave]
  for(let i=0;i<100;i++)sim.update(dt,f,{water:-245,waves,frozen:true})
  assert.deepEqual([m.time,m.pitch,m.roll,m.heave],pose)
  f.balloons=18
  for(let i=19*fps;i<=25*fps;i++)step(i,1,0)
  assert.ok(m.wet<.0001&&m.spray<.02&&f.speed>78)
  sim.dispose()
}
assert.ok(Math.max(...arrivals)-Math.min(...arrivals)<.16)
console.log('四档刷新率下的转弯、穿云、剪绳、入水、悬停和复飞通过，接触时间',arrivals.map(t=>t.toFixed(2)))

for(const fps of fixed){
  const f=start(),sim=suspension(),dt=1/fps
  let hits=0
  for(let i=0;i<4*fps;i++){
    sail(f,'cliffs',(_,z)=>z>116?250:-245,dt,0,1,true)
    const m=sim.update(dt,f)
    if(m.impact>.8&&m.impact>=(f.previous||0))hits++
    f.previous=m.impact
  }
  assert.equal(hits,1)
  assert.ok(f.z<=98.01&&f.z>96.3&&f.speed===0)
  sim.dispose()
}

// A crest on one side of a stationary craft must exert a righting moment.
function floatOn(slope){
  const f={...start(),balloons:6,alt:-245+draft},sim=suspension()
  for(let i=0;i<200;i++)sim.update(1/60,f,{water:-245,waves:{sample:x=>slope*x}})
  const roll=f.motion.roll;sim.dispose()
  return roll
}
assert.ok(floatOn(.12)-floatOn(-.12)>.048)
console.log('岸壁撞停、单次反冲和左右浮筒差动浮力通过')

// Free propagation, transport of the window across the same world samples,
// and damping, with no extra pressure once the hull has left.
const f={...start(),motion:{wet:0,splash:0}},w=waveField(0,0)
w.disturb(0,0,3,-.6,.34)
for(let i=0;i<45;i++)w.tick(1/45,f)
assert.ok(Math.abs(w.sample(8,0))>.055&&Math.abs(w.sample(22,0))<.001)
const original=w.sample(8,0)
Object.assign(f,{x:15,z:-12,yaw:Math.PI*.5})
w.tick(0,f)
close(w.sample(8,0),original)
close(w.sample(8.01,.01),original,.008)
for(let i=0;i<300;i++)w.tick(1/45,f)
const data=new Float32Array(4*gridSize*gridSize)
w.output(data)
assert.ok(data.every(v=>Math.abs(v)<.017))
Object.assign(f,{x:310,z:382})
w.tick(0,f);w.output(data);assert.ok(data.every(v=>v===0))

// Skyland and Iceland use their own world coordinates. The local district
// renders in a moving frame. All three need to sample the same wave phase.
for(const id of ['sea','cliffs','coast','alpine','iceland']){
  const world={},rig={group:new Group()}
  const local=['coast','alpine'].includes(id),ice=id==='iceland'
  const base=ice?25:local?18:0,water=-datum(id)-base
  const f={...start(),alt:water+draft,motion:{wet:.8,splash:1,waterGap:draft}}
  if(local)world.group=new Group()
  else {world.scene=new Scene();world.craft=new Vector3()}
  const host=world.scene||world.group
  const wake=waterWake(world,rig,base,f)
  assert.equal(host.children.length,1);assert.equal(rig.group.children.length,1)
  for(let i=0;i<225;i++){
    f.yaw+=.013;f.speed=48
    f.x+=Math.sin(f.yaw)*.8;f.z+=Math.cos(f.yaw)*.8
    world.craft?.set(f.x-(ice?18:0),f.alt+base,f.z-(ice?44:0))
    wake.update(1/60,f)
    f.motion.splash=0
    const {position:p,material:{uniforms:u}}=host.children[0]
    close(p.x-wake.field.x,ice?-18:0);close(p.z-wake.field.z,ice?-44:0)
    close(p.y,water+base)
    close(u.center.value.x,f.x);close(u.gridCenter.value.y,wake.field.z)
    assert.ok(wake.count>0&&wake.count<=1320)
  }
  wake.field.output(data)
  assert.ok(data.every(Number.isFinite))
  assert.ok(data.some((n,i)=>!(i%4)&&n>.05))
  f.motion.frozen=true
  const t=wake.field.time
  wake.update(.1,f);assert.equal(wake.field.time,t)
  f.motion.frozen=false;f.motion.wet=0
  for(let i=0;i<368;i++)wake.update(1/60,f)
  assert.equal(wake.count,0);assert.ok(wake.age>=6)
  wake.dispose();assert.equal(host.children.length,0);assert.equal(rig.group.children.length,0)
}
console.log('五水域波场原点、转弯尾浪、喷溅上限、吸收边界和资源回收通过')

for(const alpine of [true,false]){
  let closest=Infinity,heel=0
  const f={...start(),motion:{waterGap:draft},speed:21,yaw:-Math.PI*.5}
  const track=sailboats((i,x,y,z,a,k,c,p,r)=>{
    closest=Math.min(closest,Math.hypot(x-f.x,z-f.z))
    heel=Math.max(heel,Math.abs(r),Math.abs(p))
  },()=>0,alpine)
  const field={sample:(x,z)=>.28*Math.sin(.73*x+.53*z)}
  for(let j=0;j<230;j++){
    f.x-=f.speed/60
    track(j/60,1/60,f,field)
  }
  assert.ok(closest>=11.69&&heel>.09)
}
console.log('帆船避让与浪涌摇摆通过')
