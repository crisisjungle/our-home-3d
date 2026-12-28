import {Quaternion,Vector3} from 'three'
import R from '@dimforge/rapier3d-compat'
import {attachColliders,colliderBottom,isLoose,materialFor} from './contacts.js'
import {scenario,synthesize,gravity,hz} from './ground-motion.js'

// 连同桌面物、架中物和椅上织物一起释放。墙上安装件、门铰、接管设备等保持固定。
const freestanding=new Set([
  '白色小圆茶几','六天线路由器','黑胶唱机','黑胶唱片','圆顶落地灯','雾蓝升降小边桌',
  '奶白色拉杆箱','白色折叠洗衣篮','白筐 · 条纹上衣','白筐 · 家居衣','白筐 · 长裤','粉色提手脏衣筐',
  '粉筐 · 条纹上衣','粉筐 · 家居衣','粉筐 · 长裤','卧室 · 浅灰窄纸篓','靠墙竹菜板','水槽边的海绵刷',
  '黑色沥水碗','透明锅盖','红白调料小包装','双层调味架','红提手水壶','紫边厨余桶',
  '奶白色小汤锅','木柄深炒锅','餐筷 二','餐筷 一','蓝绿长柄扫把','青色簸箕',
  '搁架上的折叠布','奶油白微波炉','白色置物梯架','折叠白巾','深棕画框','画架',
  '白色四格开放柜','小格条纹篮','篮中折叠织物','透明拉链袋','米色帆布包','浅粉收纳包',
  '丁香色发圈','粉色发圈','粉蓝色发圈','黄色布袋','扩展显示器 · 内侧','扩展显示器 · 斜角',
  '银色笔记本电脑','深蓝笔记本电脑','圆镜','白色工作转椅','小花绒毯','奶油色宽扶手转椅',
  '窗台上的电动剃须刀','薄荷色浴凳','蓝色湿巾包','卫生间窄口垃圾桶',
  '马桶刷及底座','牙膏','洗漱台角落皂托','浅绿香皂','蓝色平板拖把'
])
const sets=/^(收纳匣|绿提手水桶|小白收纳盒|彩色书册|唱片封套) \d+$/
const up=new Vector3(0,1,0)
const magnitude=v=>Math.hypot(v.x,v.y,v.z)
const rest=()=>({x:0,y:-gravity,z:0})

const mounts=new Map([['客厅 · 六臂卷草铜吊灯',.349],['工作区白色吊灯',.47625]])
function prepare(world,objects){
  const candidates=[],hanging=[]
  const ceiling=world.createRigidBody(R.RigidBodyDesc.fixed())
  world.timestep=1/hz
  world.maxCcdSubsteps=3
  for(const o of objects){
    if(!o?.visible||!o.body?.isEnabled()||!o.userData.shapes?.length)continue
    const mount=!o.userData.good&&mounts.get(o.name)
    const ornament=!o.userData.good&&o.name==='吊灯上的红帽老人'&&o.position.distanceTo(o.initial)<.005&&
      o.quaternion.angleTo(o.original)<.01
    const dynamic=mount||ornament||isLoose(o)||(!o.userData.good&&o.userData.kg>0&&(freestanding.has(o.name)||sets.test(o.name)))
    const desc=dynamic?R.RigidBodyDesc.dynamic().setCanSleep(false).setCcdEnabled(true):R.RigidBodyDesc.fixed()
    const b=world.createRigidBody(desc.setTranslation(...o.position.toArray()).setRotation(o.quaternion))
    b.userData=o
    attachColliders(world,b,o)
    if(!dynamic)continue
    const item={o,b,p:o.position.clone(),q:o.quaternion.clone()}
    if(mount||ornament){
      b.setAdditionalSolverIterations(6)
      if(mount){
        const pivot=new Vector3(0,mount,0)
        world.createImpulseJoint(R.JointData.spherical(o.position.clone().add(pivot),pivot),ceiling,b,true)
        b.setAngularDamping(2.2)
      }
      hanging.push(item)
    }else candidates.push(item)
  }
  const pendant=hanging.find(({o})=>o.name==='工作区白色吊灯')
  const ornament=hanging.find(({o})=>o.name==='吊灯上的红帽老人')
  if(ornament){
    if(pendant){
      const offset=ornament.p.clone().sub(pendant.p),q=new Quaternion()
      const joint=R.JointData.fixed(offset,q,new Vector3(),q)
      world.createImpulseJoint(joint,pendant.b,ornament.b,true).setContactsEnabled(false)
    }else ornament.b.setBodyType(R.RigidBodyType.Fixed,false)
  }
  // 自由布置可能造成穿插。先排除深度重叠，再在正常重力下检查支撑。
  world.updateSceneQueries()
  for(const {b} of candidates){
    for(let i=0;i<b.numColliders();i++){
      const c=b.collider(i)
      world.intersectionsWithShape(c.translation(),c.rotation(),c.shape,other=>{
        if(c.contactCollider(other,0)?.distance<-.015){
          b.setBodyType(R.RigidBodyType.Fixed,false)
          return false
        }
        return true
      },undefined,undefined,undefined,b)
      if(b.isFixed())break
    }
  }
  for(let i=0;i<72;i++)world.step()
  const items=[],skipped=[]
  for(const item of candidates){
    const {o,b,p,q}=item
    const origin=new Vector3().copy(b.translation()),rotation=new Quaternion().copy(b.rotation()).normalize()
    if(b.isFixed()||!(p.distanceTo(origin)<.04&&q.angleTo(rotation)<.32&&
        magnitude(b.linvel())<.06&&magnitude(b.angvel())<.45)){
      b.setBodyType(R.RigidBodyType.Fixed,false)
      b.setTranslation(p,false)
      b.setRotation(q,false)
      skipped.push(o.name)
      continue
    }
    for(let i=0;i<b.numColliders();i++){
      const c=b.collider(i)
      c.setActiveEvents(R.ActiveEvents.COLLISION_EVENTS)
    }
    items.push({...item,origin,rotation,bottom:colliderBottom(b)})
  }
  return {items,skipped,hanging}
}

export function createQuake({sim,objects,studio,generate=synthesize}){
  let world=null,events=null,items=[],hanging=[],skipped=[],result=null,steps=0,carry=0,shake=0
  let profile=null,wave=null
  const motion=new Vector3(),impacts=new Map()
  function start(options={}){
    if(world||sim.held())return false
    if(result)restore()
    profile=scenario(options)
    wave=generate(profile)
    steps=carry=shake=0
    impacts.clear()
    world=new R.World(rest())
    try{
      events=new R.EventQueue(true)
      const ready=prepare(world,objects)
      items=ready.items
      hanging=ready.hanging
      skipped=ready.skipped
    }catch(e){free();throw e}
    return true
  }
  function display(){
    for(const {o,b} of [...items,...hanging]){
      o.position.copy(b.translation())
      o.quaternion.copy(b.rotation()).normalize()
    }
    studio.shadow()
  }
  function free(){
    events?.free()
    world?.free()
    events=world=wave=null
    motion.set(0,0,0)
    shake=0
    for(const {o,p,q} of hanging){
      o.position.copy(p);o.quaternion.copy(q)
    }
    hanging=[]
    for(const item of items)item.b=null
  }
  // Rapier 的子步接触力不足以重建冲量。新接触发生时，用步前的质心速度与
  // 角速度估计接触点沿法线的接近速度 v + ω × r，排除轻触和静载。
  const arm=new Vector3(),velocity=new Vector3()
  function normalSpeed(body,point,normal){
    if(!body.previous)return 0
    const {v,w,p}=body.previous
    return velocity.crossVectors(w,arm.subVectors(point,p)).add(v).dot(normal)
  }
  function contact(h1,h2,started){
    if(!started)return
    const c1=world.getCollider(h1),c2=world.getCollider(h2)
    const a=c1.parent(),b=c2.parent()
    let speed=0
    world.contactPair(c1,c2,(m,flipped)=>{
      const n=m.normal()
      for(let i=0;i<m.numSolverContacts();i++){
        const point=m.solverContactPoint(i)
        const relative=normalSpeed(a,point,n)-normalSpeed(b,point,n)
        speed=Math.max(speed,flipped?-relative:relative)
      }
    })
    if(speed<.5)return
    const first=a.isDynamic()?a:b,second=first===a?b:a
    const key=[first.handle,second.handle].sort().join('/')
    if(impacts.get(key)?.speed>=speed)return
    impacts.set(key,{name:first.userData.name,other:second.userData.name,speed,
      material:materialFor(first.userData,first===a?c1:c2).label,
      otherMaterial:materialFor(second.userData,first===a?c2:c1).label})
  }
  function step(){
    for(const list of [items,hanging]){
      for(const {b} of list)b.previous={v:b.linvel(),w:b.angvel(),p:b.worldCom()}
    }
    world.step(events)
    events.drainCollisionEvents(contact)
  }
  function stop(){
    if(!world)return result
    world.gravity=rest()
    // 手动中止仍要让空中物品着地，避免把运动途中截帧当成最终状态。
    for(let i=1;i<=3*hz;i++){
      step()
      if(i>=45&&i%15===0&&items.every(({b})=>magnitude(b.linvel())<.04&&magnitude(b.angvel())<.2))break
    }
    display()
    const changes=[]
    for(const {o,b,p,q,origin,rotation,bottom} of items){
      const d=origin.distanceTo(o.position)
      const tilt=up.clone().applyQuaternion(rotation).angleTo(up.clone().applyQuaternion(o.quaternion))
      if(!Number.isFinite(d+tilt)||o.position.y<-.3||o.position.y>3.1||d<.01&&tilt<Math.PI/18){
        o.position.copy(p);o.quaternion.copy(q)
        continue
      }
      const fallen=bottom-colliderBottom(b)>.2
      sim.move(o,o.position,o.quaternion,true)
      changes.push({id:o.userData.id,name:o.name,zone:o.userData.zone,distance:d,fallen,tilted:tilt>Math.PI/4,
        material:materialFor(o).label,kg:o.userData.kg})
    }
    free()
    sim.world.updateSceneQueries()
    changes.sort((a,b)=>b.distance-a.distance)
    result={moved:changes.length,fallen:changes.filter(v=>v.fallen).length,tilted:changes.filter(v=>v.tilted).length,
      names:changes.map(v=>v.name),changes,total:items.length,profile,elapsed:steps/hz,skipped,
      impacts:[...impacts.values()].sort((a,b)=>b.speed-a.speed)}
    return result
  }
  function restore(){
    free()
    for(const {o,p,q} of items)sim.move(o,p,q,true)
    sim.world.updateSceneQueries()
    items=[]
    result=null
    steps=carry=0
  }
  function tick(dt){
    if(!world||!Number.isFinite(dt)||dt<=0)return
    carry+=dt*hz
    while(carry>=1-1e-8&&steps<wave.x.length){
      carry-=1
      const x=wave.x[steps],y=wave.y[steps],z=wave.z[steps]
      // 在随地面平移的参考系施加 -a，竖向分量同时改变接触正压力。
      world.gravity={x:-x,y:-gravity-y,z:-z}
      motion.x+=(x-motion.x)*.26
      motion.y+=(y-motion.y)*.26
      motion.z+=(z-motion.z)*.26
      shake=Math.min(1,motion.length()/gravity)
      steps++
      step()
    }
    if(steps>=wave.x.length)stop()
    else display()
  }
  return {start,tick,stop,restore,motion,get active(){return !!world},get result(){return result},get elapsed(){return steps/hz},
    get progress(){return profile?steps/(hz*profile.duration):0},get profile(){return profile},get shake(){return shake}}
}
