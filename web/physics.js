import * as T from 'three'
import R from '@dimforge/rapier3d-compat'
import {p,Y} from './studio.js'
const V=T.Vector3,Q=T.Quaternion,clamp=T.MathUtils.clamp
const zero=new V()
export async function makeWorld(objects,send,shadow){
 await R.init()
 const world=new R.World({x:0,y:-9.81,z:0})
 world.timestep=1/90;world.maxCcdSubsteps=4
 const active=new Map(), bodies=[],fixed=R.RigidBodyType.Fixed,dynamic=R.RigidBodyType.Dynamic
 let dirty=false,carried=null,sendAt=0,step=0
 for(const o of objects){
   const d=o.userData
   if(!d.shapes.length)continue
   const b=world.createRigidBody(R.RigidBodyDesc.fixed().setTranslation(...o.position.toArray()).setLinearDamping(.27).setAngularDamping(1.38))
   o.body=b;b.userData=o
   bodies.push(o)
   for(const [pos,sz,rot] of d.shapes){
      const [x,y,z]=sz.map(v=>Math.max(.0027,v*.5))
      let c=R.ColliderDesc.cuboid(x,y,z)
      if(/^(橙子|番茄|鸡蛋 |薰衣草圆枕)/.test(o.name))c=R.ColliderDesc.ball(Math.min(x,y,z))
      if(d.kg)c.setMass(Math.max(.02,d.kg)/d.shapes.length)
      c.setTranslation(...pos).setRotation(new Q(...rot)).setFriction(.72).setRestitution(d.kg<1?.31:.1)
      world.createCollider(c,b)
   }
 }
 world.step()
 const sync=(o)=>send({['o'+o.userData.id]:[...o.position.toArray(),...o.quaternion.toArray()].map(x=>Math.round(x*100000)/100000)})
 function stop(o){
   active.delete(o)
   if(!o.body)return
   o.body.setLinvel(zero,false);o.body.setAngvel(zero,false)
   o.body.setBodyType(fixed,false)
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
 function movable(o){return !!o?.userData.kg&&o.body}
 function grasp(o,other,yaw){
   if(!movable(o))return false
   if(carried)release()
   const all=[...new Set([o,...other.filter(movable)])]
   carried={o,depth:clamp(.61+o.extent.length()*.51,.68,1.9),yaw,
     unsent:true,pieces:all.map(m=>{
       stop(m);m.body.setEnabled(false)
       return {m,rel:m.position.clone().sub(o.position),rot:m.quaternion.clone()}
     })}
   return true
 }
 function rotate(a){if(carried)carried.yaw-=a}
 function offset(d){if(carried)carried.depth=clamp(carried.depth+d,.38,3.4)}
 function follow(head,dir,yaw,time){
   if(!carried)return
   const {o,pieces,depth}=carried
   const r=new Q().setFromAxisAngle(Y,yaw-carried.yaw)
   const aim=head.clone().addScaledVector(dir,depth)
   aim.add(new V(.17,-.18,0).applyAxisAngle(Y,yaw))
   aim.y=clamp(aim.y,o.extent.y*.5+.024,2.54-o.extent.y*.47)
   // 防止手中物穿越建筑轮廓，门洞仍能搬运。
   const delta=aim.clone().sub(head),length=delta.length()
   const wall=world.castRay(new R.Ray(head,delta.normalize()),length,true,undefined,undefined,undefined,undefined,c=>c.parent()?.userData?.userData.role==='wall')
   if(wall)aim.copy(head).addScaledVector(delta,Math.max(.19,wall.toi-.45*Math.min(o.extent.x,o.extent.z)-.04))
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
    active.set(o,{age:0,hit:new Set()})
 }
 function release(dir=null,cancel=false){
   if(!carried)return
   const {pieces,o}=carried;carried=null
   for(const {m} of pieces){
     m.body.setEnabled(true)
     move(m,m.position,m.quaternion,cancel)
   }
   if(cancel)return
   const v=dir?dir.clone().multiplyScalar(8.65/(1+.175*Math.sqrt(o.userData.kg))).add(new V(0,1.58,0)):zero
   for(const {m} of pieces)wake(m,v,dir?new V(3,4,-2):zero)
 }
 function place(point){
    if(!carried)return
    const base=carried.o
    const low=Math.min(...carried.pieces.map(({m})=>{
       const ext=m.extent.clone().multiplyScalar(.5)
       let y=Infinity
       for(const x of [-1,1])for(const h of [-1,1])for(const z of [-1,1]){
          const corner=new V(x*ext.x,h*ext.y,z*ext.z).applyQuaternion(m.quaternion)
          y=Math.min(y,m.position.y+corner.y)
       }
       return y
    }))
    const shift=point.clone().sub(base.position);shift.y=point.y-low+.001
    const all=carried.pieces;carried=null
    for(const {m} of all){m.body.setEnabled(true);move(m,m.position.clone().add(shift),m.quaternion)}
 }
 function remote(o,values){
   if(!o||!Array.isArray(values)||values.length!==7||values.some(v=>!Number.isFinite(v)||Math.abs(v)>150))return
   if(carried?.pieces.some(k=>k.m===o))release(null,true)
   move(o,new V(...values),new Q(...values.slice(3)),true)
 }
 function tick(dt,time){
   if(dirty){world.step();dirty=false}
   if(!active.size){step=0;return}
   step+=Math.min(dt,.09)
   let net=time>sendAt
   while(step>=world.timestep){
      step-=world.timestep;world.step()
      for(const [o,s] of active){
         const b=o.body
         s.age+=world.timestep
         o.position.copy(b.translation());o.quaternion.copy(b.rotation())
         if(o.position.y<-.6||Math.abs(o.position.z)>7||o.position.x>6.36||o.position.x<-.6){move(o,o.initial,o.original);continue}
         const v=b.linvel()
         const speed=Math.hypot(v.x,v.y,v.z)
         if(speed>1.8&&active.size<15&&s.age<1.4){
           const hits=[]
           for(let i=0;i<b.numColliders();i++)world.contactPairsWith(b.collider(i),c=>{
             const target=c.parent()?.userData
             if(movable(target)&&target.userData.kg<Math.min(6,o.userData.kg*5+.15)&&!active.has(target)&&!s.hit.has(target))hits.push(target)
           })
           for(const h of hits){
             s.hit.add(h)
             wake(h,new V(v.x,v.y,v.z).multiplyScalar(.52),new V(1,2,-1))
           }
         }
         if(b.isSleeping()||s.age>8||(s.age>.8&&speed<.014&&Math.hypot(...Object.values(b.angvel()))<.04)){
           stop(o);sync(o);shadow()
         }
      }
   }
   if(net){for(const o of active.keys())sync(o);sendAt=time+.068;shadow()}
 }
 // Capsule query against the same furniture and wall colliders.
 const capsule=new R.Capsule(.47,.134),upright=new Q()
 function walk(pos,dx,dz){
   const pt=new V(pos.x,.927,pos.z)
   const blocked=(x,z)=>{
      pt.x=x;pt.z=z
      return x<.13||z>4.94||x>5.31||z< -5.87||!!world.intersectionWithShape(pt,upright,capsule,undefined,undefined,undefined,undefined,c=>{
         const o=c.parent()?.userData
         if(!o||o.userData.role==='decor'||(o.userData.kg>0&&o.userData.kg<2.7&&!/纱门/.test(o.name)))return false
         if(/玻璃门|帘轨/.test(o.name)&&!o.userData.kg&&o.userData.role!=='wall')return false
         return true
      })
   }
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
 return {move,grasp,place,release,rotate,offset,walk,tick,follow,remote,held:()=>carried?.o,carrying:o=>carried?.pieces.some(k=>k.m===o),world,
 reset(){release(null,true);for(const o of bodies)move(o,o.initial,o.original,true);world.step()}}
}
