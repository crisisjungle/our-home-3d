import assert from 'node:assert/strict'
import * as T from 'three'
import {cloudWake} from '../web/skylands/cloud-wake.js'
import {createClouds} from '../web/skylands/clouds.js'
import {localClouds} from '../web/skylands/local-clouds.js'
import {guide} from '../web/airship/guide.js'
import {sail} from '../web/airship/pilot.js'

const craft=()=>({active:true,x:0,z:0,alt:0,yaw:0,v:0,turn:0,speed:0,balloons:18,motion:{}})
const noop=()=>{}
// In a uniform fog isolate the pressure field from the weather animation.
// At the same physical time a moving rig clears a corridor and compresses
// its shoulders. Changing heading must leave that corridor in the world.
for(const fps of [15,30,60,120]){
  const wake=cloudWake(()=>.71),f=craft(),dt=1/fps
  wake.tick(0,f,noop)
  for(let i=0;i<2*fps;i++){
    f.z+=35*dt
    wake.tick(dt,f,noop)
  }
  assert.ok(wake.mistAt(0,13,48)<.1)
  assert.ok(wake.mistAt(13,13,48)>.82)
  assert.equal(wake.mistAt(64,13,48),.71)
  f.yaw=Math.PI/2
  for(let i=0;i<.4*fps;i++){
    f.x+=35*dt
    wake.tick(dt,f,noop)
  }
  assert.ok(wake.mistAt(0,13,48)<.28)
  f.motion.frozen=true
  for(let i=0;i<3*fps;i++)wake.tick(dt,f,()=>assert.fail('悬停时仍在卷起碎雾'))
  assert.equal(wake.mistAt(0,13,48),.71)
  assert.equal(wake.uniforms.wakeLive.value,false)
  wake.dispose()
}

for(const variant of ['sea','cliffs']){
  const world=new T.Scene(),seconds={value:0},f=craft()
  const weather=createClouds(world,{variant,seconds,craft:new T.Vector3(),sunDir:new T.Vector3(0,1,0),lightMix:new T.Vector3(1,0,0)})
  const mist=world.getObjectByName('穿云卷起的碎雾')
  const {wakeFlow,wakeLive}=mist.material.uniforms
  const texture=wakeFlow.value
  let disposed=false
  texture.addEventListener('dispose',()=>{disposed=true})
  assert.equal(weather.coverageAt(0,4,0),0)
  const route=guide(f),dt=1/30
  route.begin(variant)
  let immersion=0,spread=0,count=0
  for(let j=1;j<=420;j++){
    const input=route.drive()
    sail(f,variant,()=>variant==='sea'?-405:-245,dt,input.steer,input.drive,false)
    seconds.value+=dt
    weather.tick(dt,f)
    for(const y of [4,21]){
      const density=weather.coverageAt(f.x,f.alt+y,f.z)
      const deflected=weather.mistAt(f.x,f.alt+y,f.z)
      assert.ok(density>=0&&density<=1&&deflected>=0&&deflected<=1)
      immersion=Math.max(immersion,density)
      spread=Math.max(spread,density-deflected)
    }
    const n=mist.geometry.instanceCount
    count=Math.max(count,n)
    assert.ok(n<=mist.geometry.attributes.centre.count)
    if(!immersion&&f.z<100)assert.equal(n,0)
  }
  assert.ok(immersion>.5&&spread>.25&&count>8)
  assert.equal(mist.visible,false)
  assert.equal(wakeLive.value,false)
  if(variant==='sea'){
    // A long boost inside the original main deck, well below every valley
    // bank. Check the head at 15 Hz and ensure the instance pool never
    // starves the bow. A subsequent warp cannot leave stale wisps behind.
    Object.assign(f,{x:0,z:878,alt:-170,yaw:0,speed:82})
    f.motion.windX=3
    weather.tick(dt,f)
    for(let j=1;j<=60;j++){
      seconds.value+=1/15
      f.z+=f.speed/15
      weather.tick(1/15,f)
      if(j>24){
        assert.ok(weather.coverageAt(f.x,f.alt+13,f.z)>.65)
        assert.ok(weather.mistAt(f.x,f.alt+13,f.z)<.16)
        const n=mist.geometry.instanceCount
        assert.ok(n>64&&n<mist.geometry.attributes.centre.count)
        assert.ok(mist.geometry.attributes.centre.getZ(n-1)>f.z)
      }
    }
    f.z=0
    weather.tick(dt,f)
    assert.equal(mist.geometry.instanceCount,0)
    assert.equal(mist.visible,false)
    assert.equal(wakeLive.value,false)
  }
  assert.equal(wakeFlow.value,texture)
  weather.dispose()
  assert.equal(disposed,true)
  assert.equal(world.children.length,0)
  console.log(variant,'穿云、扰动、离开、消散与资源释放通过',{
    最高入云密度:immersion.toFixed(2),最大局部降幅:spread.toFixed(2),碎雾峰值:count
  })
}

// Districts move around the house. Iceland moves the landscape camera
// instead. The same pilot-space samples must still follow the visible bank.
for(const id of ['real','city','coast','alpine','iceland']){
  const ice=id==='iceland',base=ice?25:id==='real'?36:18
  const scene=new T.Scene(),home=new T.Vector3(2.7,0,-.5),up=new T.Vector3(0,1,0)
  const origin=new T.Vector3(-18,25,-44),pivot=new T.Group(),camera=new T.PerspectiveCamera()
  const world=ice?{scene,craft:new T.Vector3(200,100,90),sunDir:new T.Vector3(0,.7,.7),
    lightMix:new T.Vector3(0,0,1)}:{group:new T.Group()}
  if(!ice){scene.add(pivot);pivot.position.copy(home);pivot.add(world.group)}
  const clouds=localClouds(id,world,base,origin)
  const root=scene.getObjectByName('航道低云')
  const wisps=root.getObjectByName('穿云卷起的碎雾')
  const banks=root.getObjectByName('随风移动的低云')
  const uniforms=banks.material.uniforms
  for(const m of [wisps,banks]){
    assert.ok(m.layers.isEnabled(0)&&m.layers.isEnabled(4))
  }
  if(ice){
    assert.equal(uniforms.lightMix.value,world.lightMix)
    assert.equal(uniforms.sunDir.value,world.sunDir)
  }
  let released=0
  for(const resource of [uniforms.grain.value,uniforms.wakeFlow.value,wisps.geometry,
    wisps.material,banks.geometry,banks.material])resource.addEventListener('dispose',()=>released++)
  const f={...craft(),alt:ice?11:42,speed:ice?28:17,yaw:ice?-Math.PI/2:0,external:true}
  const dt=1/30
  camera.position.copy(home).add(new T.Vector3(0,15,-50))
  clouds.tick(0,f,camera)
  assert.equal(clouds.coverageAt(0,4,0),0)
  assert.deepEqual(clouds.veil.toArray(),[0,0])
  let peak=0,fragments=0,opacity=0,contact=false,turned=false
  for(let i=0;i<(ice?540:370);i++){
    f.x+=dt*f.speed*Math.sin(f.yaw);f.z+=dt*f.speed*Math.cos(f.yaw)
    const position=new T.Vector3(f.x,f.alt,f.z)
    if(ice)world.craft.copy(origin).add(position)
    else{
      pivot.rotation.y=-f.yaw
      world.group.position.set(-f.x,-base-f.alt,-f.z)
    }
    clouds.tick(dt,f,camera)
    const density=Math.max(clouds.coverageAt(f.x,f.alt+4,f.z),.84*clouds.coverageAt(f.x,f.alt+21,f.z))
    peak=Math.max(peak,density)
    fragments=Math.max(fragments,wisps.geometry.instanceCount)
    opacity=Math.max(opacity,clouds.veil.x,clouds.veil.y)
    if(density>.24&&!contact){
      assert.ok(uniforms.wakeLive.value)
      assert.ok(root.localToWorld(position).distanceTo(ice?world.craft:home)<1e-6)
      contact=true
    }
    if(opacity>.005&&!turned){
      // Orbit and turn in opposite directions. A fixed world-space line
      // of sight must have unchanged extinction through the same wake.
      const before=clouds.veil.clone(),yaw=f.yaw,eye=camera.position.clone()
      f.yaw+=.76
      camera.position.sub(home).applyAxisAngle(up,-.76).add(home)
      clouds.tick(0,f,camera)
      assert.ok(clouds.veil.distanceTo(before)<1e-6)
      f.yaw=yaw;camera.position.copy(eye)
      f.cockpit=true
      clouds.tick(0,f,camera)
      assert.deepEqual(clouds.veil.toArray(),[0,0])
      f.cockpit=false
      turned=true
    }
  }
  assert.ok(contact&&peak>.28&&fragments>7&&turned,id)
  assert.equal(wisps.visible,false)
  assert.equal(uniforms.wakeLive.value,false)
  f.active=false
  clouds.tick(dt,f,camera)
  assert.equal(root.visible,false)
  assert.deepEqual(clouds.veil.toArray(),[0,0])
  clouds.dispose()
  assert.equal(root.parent,null)
  assert.equal(released,6)
  console.log(id,'低云位置、气流扰动、前景雾与释放通过',peak.toFixed(2),fragments)
}
