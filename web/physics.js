import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {Y} from './studio.js'
import {attachColliders,colliderBottom,contactParts,isLoose} from './contacts.js'
import {carryPose,simplePose,suspension} from './grasp.js'
const V=T.Vector3,Q=T.Quaternion,clamp=T.MathUtils.clamp
const zero=new V()
export async function makeWorld(objects,send,shadow){
 await R.init()
 const world=new R.World({x:0,y:-9.81,z:0})
 world.timestep=1/90;world.maxCcdSubsteps=4
 const active=new Map(), bodies=[],fixed=R.RigidBodyType.Fixed,dynamic=R.RigidBodyType.Dynamic
 let dirty=false,carried=null,sendAt=0,step=0
 function register(o){
   const d=o.userData
   if(o.body||!d.shapes.length)return
   const b=world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(...o.position.toArray()).setRotation(o.quaternion))
   o.body=b;b.userData=o
   bodies.push(o)
   attachColliders(world,b,o)
   dirty=true
 }
 function colliders(o,shapes){
   const b=o.body
   while(b.numColliders())world.removeCollider(b.collider(0),false)
   attachColliders(world,b,o,shapes)
   dirty=true
 }
 for(const o of objects)register(o)
 world.step()
 dirty=false
 const sync=(o)=>send({['o'+o.userData.id]:[...o.position.toArray(),...o.quaternion.toArray()].map(x=>Math.round(x*100000)/100000)})
 function stop(o){
   active.delete(o)
   if(!o.body)return
   o.body.setLinvel(zero,false);o.body.setAngvel(zero,false)
   o.body.setBodyType(fixed,false)
 }
 function suspend(o){
   if(carried?.pieces.some(k=>k.m===o))release(null,true)
   stop(o);o.body?.setEnabled(false);dirty=true
 }
 function resume(o){
   o.body?.setEnabled(true)
   move(o,o.position,o.quaternion,true)
 }
 function move(o,pos,q,remote=false){
   stop(o);o.position.copy(pos);if(q)o.quaternion.copy(q).normalize()
   if(o.body){
     o.body.setTranslation(o.position,false)
     o.body.setRotation(o.quaternion,false)
   }
   dirty=true;shadow()
   if(!remote)sync(o)
 }
 function setRemoved(o,removed){
   if(carried?.pieces.some(k=>k.m===o))release(null,true)
   stop(o)
   o.removed=removed
   o.visible=!removed
   o.body?.setEnabled(!removed)
   dirty=true
   shadow()
 }
 function movable(o){return !!o?.userData.kg&&o.body&&!o.removed}
 // Infer support from contact in the support's local frame. A cup set on a
 // moved box stays with it, without a permanent parent or a network-only ID.
 function supportedBy(o){
   if(!o?.userData.kg||o.draped||/地毯|地垫|帘|被|毯|纸篓|垃圾桶/.test(o.name))return []
   const ext=o.extent,inv=o.quaternion.clone().invert()
   if(Math.min(ext.x,ext.z)<.092||Y.clone().applyQuaternion(inv).y<.995)return []
   const top=o.position.y+ext.y/2
   return objects.filter(k=>{
     if(k===o||!k.visible||!k.userData.kg||k.userData.kg>2.6||k.position.y<top||active.has(k))return false
     if(Math.abs(k.position.y-k.extent.y/2-top)>.005)return false
     const at=k.position.clone().sub(o.position).applyQuaternion(inv)
     return Math.abs(at.x)<ext.x*.49&&Math.abs(at.z)<ext.z*.49
   })
 }
 function refreshQueries(){
   if(!dirty)return
   world.propagateModifiedBodyPositionsToColliders()
   world.updateSceneQueries()
   dirty=false
 }
 function grasp(o,other,yaw){
   if(!movable(o))return false
   if(carried)release()
   dirty=true
   const all=[...new Set([o,...other.filter(k=>k.body)])]
   carried={o,depth:0,yaw,grasp:suspension(o),spin:0,
     unsent:true,pieces:all.map(m=>{
       stop(m);m.body.setEnabled(false)
       return {m,rel:m.position.clone().sub(o.position),rot:m.draped?new Q():m.quaternion.clone()}
     })}
   return true
 }
 function rotate(a){
   if(!carried)return
   if(carried.grasp)carried.spin+=a
   else carried.yaw-=a
 }
 function sweep(){
   if(carried?.grasp?.kind!=='pole')return
   carried.sweepStart=performance.now()*.001
   return carried.grasp.low.clone().applyQuaternion(carried.o.quaternion).add(carried.o.position)
 }
 function offset(d){if(carried)carried.depth=clamp(carried.depth+d,-.055,.045)}
 function halfSize(o,q){
   const v=o.extent.clone().multiplyScalar(.5)
   const e=new T.Matrix4().makeRotationFromQuaternion(q).elements
   return new V(...[0,1,2].map(i=>Math.abs(e[i])*v.x+Math.abs(e[i+4])*v.y+Math.abs(e[i+8])*v.z))
 }
 function follow(head,yaw,time,scale){
   if(!carried)return
   const {o,pieces,depth}=carried
   let r=new Q().setFromAxisAngle(Y,yaw-carried.yaw)
   let pose
   if(carried.grasp){
     pose=carryPose(carried,yaw,scale,time)
     r=pose.q.multiply(pieces[0].rot.clone().invert())
   }else{
     const local=new Q().setFromAxisAngle(Y,-carried.yaw)
     let back=0
     for(const {m,rel,rot} of pieces){
       back=Math.max(back,rel.clone().applyQuaternion(local).z+halfSize(m,local.clone().multiply(rot)).z)
     }
     const size=halfSize(o,local.clone().multiply(pieces[0].rot))
     pose=simplePose(o,size,back,depth,scale)
   }
   const aim=pose.aim.applyAxisAngle(Y,yaw)
   aim.x+=head.x;aim.z+=head.z
   carried.grip=pose.grip
   const net=time>sendAt
   for(const {m,rel,rot} of pieces){
      const pt=rel.clone().applyQuaternion(r).add(aim)
      if(m.position.distanceToSquared(pt)<1e-10&&Math.abs(m.quaternion.dot(r.clone().multiply(rot)))>.999999)continue
      m.position.copy(pt);m.quaternion.copy(r).multiply(rot)
      carried.unsent=true
   }
   if(net&&carried.unsent){for(const {m} of pieces)sync(m);carried.unsent=false;shadow();sendAt=time+.073}
 }
 function wake(o,velocity,spin){
    if(!movable(o)||active.has(o))return
    const b=o.body;b.setEnabled(true);b.setBodyType(dynamic,true);b.enableCcd(true)
    b.setTranslation(o.position,true);b.setRotation(o.quaternion,true)
    b.setLinvel(velocity,true);b.setAngvel(spin,true)
    active.set(o,{age:0})
 }
 // 在下一步碰撞前唤醒散件，初速度为零。接触冲量和自转由求解器按实际
 // 质量、接触位置和两侧材质计算，不能在碰撞后复制投掷物速度。
 function wakeTargets(){
   for(const [o,s] of active){
     if(active.size>=16)break
     const b=o.body,v=b.linvel()
     if(s.age>4||Math.hypot(v.x,v.y,v.z)<.45)continue
     for(let i=0;i<b.numColliders()&&active.size<16;i++){
       const c=b.collider(i)
       const hit=world.castShape(c.translation(),c.rotation(),v,c.shape,world.timestep,false,undefined,undefined,undefined,b)
       const target=hit?.collider.parent()?.userData
       if(target?.visible&&target.body.isEnabled()&&!active.has(target)&&isLoose(target))wake(target,zero,zero)
     }
   }
 }
 function release(dir=null,cancel=false,power=1){
   if(!carried)return
   const {pieces,o}=carried;carried=null
   for(const {m} of pieces){
     m.body.setEnabled(true)
     move(m,m.position,m.quaternion,cancel)
   }
   if(cancel)return
   const strength=clamp(power,0,1)
   const v=dir?dir.clone().multiplyScalar((2.2+strength*7.85)/(1+.175*Math.sqrt(o.userData.kg))).add(new V(0,.45+1.13*strength,0)):zero
   for(const {m} of pieces)wake(m,v,dir?new V(3,4,-2).multiplyScalar(.3+strength*.7):zero)
 }
 function restingRotation(m){
   return carried?.o===m&&carried.dropQ?carried.dropQ:m.quaternion
 }
 // 手持时刚体暂停，查询必须用网格的实时位姿。织物在落地前切到折叠形状。
 function obstructed(shift,placing){
   for(const {m} of carried.pieces){
     const q=placing?restingRotation(m):m.quaternion
     const parts=placing&&m.restExtent
       ? [{offset:zero,rotation:upright,shape:new R.Cuboid(...m.restExtent.clone().multiplyScalar(.5).toArray())}]
       : contactParts(m.body)
     for(const {offset,rotation,shape} of parts){
       const from=offset.clone().applyQuaternion(q).add(m.position)
       const at=from.clone().add(shift),rot=q.clone().multiply(rotation)
       const hit=world.intersectionWithShape(at,rot,shape,undefined,undefined,undefined,undefined,c=>{
         const other=c.parent()?.userData
         if(!other?.visible||!c.parent().isEnabled()||carried.pieces.some(k=>k.m===other))return false
         if(!placing&&other.userData.role!=='wall')return false
         const depth=c.contactShape(shape,at,rot,0)?.distance
         // 允许几毫米模型接缝误差。贴墙转身后仍能沿墙滑动或退出来。
         if(!(depth<-.0025))return false
         return placing||depth<(c.contactShape(shape,from,rot,0)?.distance??0)-1e-5
       })
       if(hit)return true
     }
   }
   return false
 }
 function canPlace(point){
   if(!carried||Math.hypot(point.x-carried.o.position.x,point.z-carried.o.position.z)>2.3)return false
   refreshQueries()
   return !obstructed(placementShift(point),true)
 }
 function placementShift(point){
   const bottom=Math.min(...carried.pieces.map(({m})=>m.restExtent
     ? m.position.y-m.restExtent.y/2
     : colliderBottom(m.body,m.position,restingRotation(m))))
   const shift=point.clone().sub(carried.o.position)
   if(carried.grasp?.kind==='pole'){
     const base=carried.grasp.low.clone().applyQuaternion(restingRotation(carried.o))
     shift.x-=base.x;shift.z-=base.z
   }
   shift.y=point.y-bottom+.001
   return shift
 }
 function place(point){
    if(!carried)return
    const shift=placementShift(point)
    if(carried.dropQ)carried.o.quaternion.copy(carried.dropQ)
    const all=carried.pieces;carried=null
    for(const {m} of all){m.body.setEnabled(true);move(m,m.position.clone().add(shift),m.quaternion)}
 }
 function remote(o,values){
   if(!o||!Array.isArray(values)||values.length!==7||values.some(v=>!Number.isFinite(v)||Math.abs(v)>150))return
   if(carried?.pieces.some(k=>k.m===o))release(null,true)
   move(o,new V(...values),new Q(...values.slice(3)),true)
 }
 function tick(dt,time){
   refreshQueries()
   if(!active.size){step=0;return}
   step+=Math.min(dt,.09)
   let net=time>sendAt
   while(step>=world.timestep){
      step-=world.timestep;wakeTargets();world.step()
      for(const [o,s] of active){
         const b=o.body
         s.age+=world.timestep
         o.position.copy(b.translation());o.quaternion.copy(b.rotation())
         if(o.position.y<-.6||Math.abs(o.position.z)>7||o.position.x>6.36||o.position.x<-.6){move(o,o.initial,o.original);continue}
         const v=b.linvel()
         const speed=Math.hypot(v.x,v.y,v.z)
         if(b.isSleeping()||s.age>8||(s.age>.8&&speed<.014&&Math.hypot(...Object.values(b.angvel()))<.04)){
           stop(o);sync(o);shadow()
         }
      }
   }
   if(net){for(const o of active.keys())sync(o);sendAt=time+.068;shadow()}
 }
 // Capsule query against the same furniture and wall colliders.
 // 脚下留约 12 cm 的门槛余量，低茶几和脚凳也能挡住小腿。
 const capsule=new R.Capsule(.57,.134),upright=new Q()
 const walkPoint=new V()
 function canStand(x,z){
   refreshQueries()
   const pt=walkPoint.set(x,.827,z)
   return x>=.13&&z<=4.94&&x<=5.31&&z>=-5.87&&!world.intersectionWithShape(pt,upright,capsule,undefined,undefined,undefined,undefined,c=>{
         const o=c.parent()?.userData
         if(!o?.visible||!o.body.isEnabled()||o.userData.role==='decor'||(o.userData.kg>0&&o.userData.kg<2.7&&!/纱门|圆凳|浴凳|低矮白脚踏/.test(o.name)))return false
         if(/玻璃门|帘轨/.test(o.name)&&!o.userData.kg&&o.userData.role!=='wall')return false
         return true
      })
 }
 function walk(pos,dx,dz){
   const blocked=(x,z)=>!canStand(x,z)||!!carried&&obstructed(new V(x-pos.x,0,z-pos.z),false)
   if(blocked(pos.x,pos.z)){
     // 从外部同步移动来的家具或切换站点进入狭小缝隙时，解除重叠。
     for(let r=.05;r<.72;r+=.055)for(let i=0;i<16;i++){
       let x=pos.x+r*Math.cos(i*Math.PI/8),z=pos.z+r*Math.sin(i*Math.PI/8)
       if(!blocked(x,z)){pos.x=x;pos.z=z;return}
     }
     return
   }
   if(!blocked(pos.x+dx,pos.z))pos.x+=dx
   if(!blocked(pos.x,pos.z+dz))pos.z+=dz
 }
 return {register,suspend,resume,move,grasp,setRemoved,sweep,place,canPlace,restingRotation,supportedBy,colliders,grip:()=>carried?.grip,release,rotate,offset,walk,canStand,tick,follow,remote,held:()=>carried?.o,carrying:o=>carried?.pieces.some(k=>k.m===o),world,
 reset(){release(null,true);for(const o of bodies)move(o,o.initial,o.original,true);world.step()}}
}
