import * as T from 'three'

const V=T.Vector3
const down=new V(0,-1,0)

// Surface contacts use the visible model. Clearance against nearby props, walls
// and the contents of the hand uses the physics world, as it does on release.
export function makePlacement(scene,sim,targets,validHit){
  const ray=new T.Raycaster()
  const mark=new T.Group()
  mark.name='放置预览'
  mark.visible=false
  scene.add(mark)
  const material=new T.MeshBasicMaterial({color:0x4debc0,transparent:true,depthWrite:false,toneMapped:false,side:T.DoubleSide})
  const ring=new T.Mesh(new T.RingGeometry(.84,1,56),material)
  ring.rotation.x=-Math.PI/2
  const halo=new T.Mesh(new T.RingGeometry(.78,1.06,56),new T.MeshBasicMaterial({
    transparent:true,depthWrite:false,opacity:.64,toneMapped:false,color:0x19302e,side:T.DoubleSide}))
  halo.rotation.x=-Math.PI/2
  halo.renderOrder=3;ring.renderOrder=4
  const tip=new T.Mesh(new T.CircleGeometry(.24,3),material)
  tip.rotation.set(-Math.PI/2,0,Math.PI/2)
  tip.position.z=-1.13
  tip.renderOrder=4
  mark.add(halo,ring,tip)

  function bounds(){
    const o=sim.held(),size=o.restExtent||o.extent
    const light=o.name.includes('落地灯')
    const x=light?.149:size.x/2,z=light?.149:size.z/2
    return {x,z,q:sim.restingRotation(o)}
  }
  function show(where){
    mark.visible=!!where?.point
    if(!mark.visible)return
    const {x,z,q}=bounds()
    mark.position.copy(where.point)
    mark.position.y+=.004
    mark.scale.set(T.MathUtils.clamp(x,.044,.45),1,T.MathUtils.clamp(z,.044,.45))
    mark.quaternion.setFromAxisAngle(new V(0,1,0),new T.Euler().setFromQuaternion(q,'YXZ').y)
    material.color.setHex(where.valid?0x5cf4c2:0xff835c)
    tip.visible=where.valid
  }
  function below(start,max,owner){
    ray.set(start,down)
    ray.far=max
    const hits=owner?ray.intersectObject(owner,true):ray.intersectObjects(targets,false)
    const hit=hits.find(validHit)
    if(!hit?.face||hit.face.normal.clone().transformDirection(hit.object.matrixWorld).y<.84)return
    return Object.assign(hit.point,{support:hit.object.owner})
  }
  function stable(pt){
    if(!sim.canPlace(pt))return false
    if(!pt.support||pt.support.userData.role==='floor')return true
    const {x,z,q}=bounds()
    // Probe inside the foot, on all four sides. A handle or a book spine
    // shouldn't be able to hold an entire box up by its centre.
    for(const [u,v] of [[x,0],[-x,0],[0,z],[0,-z]]){
      const start=new V(u,0,v).multiplyScalar(.7).applyQuaternion(q).add(pt)
      start.y=pt.y+.024
      const hit=below(start,.049,pt.support)
      if(!hit||Math.abs(hit.y-pt.y)>.012)return false
    }
    return true
  }
  function resolve(pt,yaw){
    const o=sim.held()
    if(!o)return
    if(pt){
      if(stable(pt))return {valid:true,point:pt}
      if(Math.hypot(pt.x-o.position.x,pt.z-o.position.z)>2.3)
        return {valid:false,point:pt,reason:'再走近一点'}
      // Search on the same surface only. Never drop to the floor if a shelf is full.
      for(const r of [.036,.075,.125])for(let i=0;i<8;i++){
        const test=pt.clone().add(new V(r*Math.cos(i*Math.PI/4),.026,r*Math.sin(i*Math.PI/4)))
        const pos=below(test,.048,pt.support)
        if(pos&&Math.abs(pos.y-pt.y)<.009&&stable(pos))return {valid:true,point:pos}
      }
      // On a small prop (for example the router) hit by the sight, look for
      // a bare patch of the tabletop it actually rests on. Avoid a lower shelf.
      const item=pt.support
      if(item?.userData.kg>0&&item.extent.y<.33&&pt.y>.35){
        const base=item.position.y-item.extent.y/2
        const start=item.position.clone()
        start.y=base+.022
        ray.set(start,down);ray.far=.042
        const contact=ray.intersectObjects(targets,false).find(h=>h.object.owner!==item&&validHit(h))
        const table=contact?.object.owner
        if(table&&table.userData.role!=='floor'&&pt.y-contact.point.y<.15&&
          contact.face.normal.clone().transformDirection(contact.object.matrixWorld).y>.93){
          for(const r of [.072,.128,.165])for(let i=0;i<8;i++){
            start.set(pt.x+r*Math.cos(i*Math.PI/4),base+.022,pt.z+r*Math.sin(i*Math.PI/4))
            const pos=below(start,.042,table)
            if(pos&&stable(pos))return {valid:true,point:pos,beside:true}
          }
        }
      }
      return {valid:false,point:pt,reason:'这里放不稳，换个空位'}
    }
    // Looking straight ahead: lower the item to a safe support in front of the feet.
    const f=new V(0,0,-1).applyAxisAngle(new V(0,1,0),yaw)
    // 连续放下多件物品时，正前方可能已经放了灯座或一摞衣物。
    // 仅在没有指定目标面时，才检查手边两侧仍然可达的空位。
    const side=new V(-f.z,0,f.x)
    for(const [offset,lateral] of [[0,0],[.14,0],[.28,0],[-.09,0],[.12,.22],[.12,-.22],[.27,.32],[.27,-.32]]){
      const start=o.position.clone().addScaledVector(f,offset).addScaledVector(side,lateral)
      start.y=Math.min(2.36,Math.max(1.32,o.position.y+.16))
      const pos=below(start,start.y+.08)
      if(pos&&stable(pos))return {valid:true,point:pos,lower:true}
    }
    return {valid:false,reason:'请对准空着的台面或地面'}
  }
  return {resolve,show}
}
