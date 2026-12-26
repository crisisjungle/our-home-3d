import {Vector3 as V,Box3,Raycaster} from 'three'

// Search only: prefer the planned room view. For a crowded shelf try an
// exposed patch, then look from a nearby place the character can stand.
// The final click/space still uses the ordinary ray through the screen centre.
export function findView({o,root,target,eyeHeight,lowHeight,api,validHit}){
  const {sim,scene,objects,rayTargets}=api
  scene.updateMatrixWorld(true)
  const ray=new Raycaster(),dir=new V(),eye=root.clone()
  eye.y=eyeHeight
  function aim(at){
    dir.subVectors(at,eye)
    const len=dir.length()
    if(len<.17||len>5.22||Math.abs(dir.y)>len*.983)return false
    ray.set(eye,dir.divideScalar(len))
    ray.far=len+.04
    return true
  }
  const direct=aim(target)&&ray.intersectObjects(rayTargets,false).find(validHit)?.object.owner===o
  const distant=eye.distanceTo(target)>2.45&&o.extent.length()<.94
  if(direct&&!distant)return

  const points=[target,o.position]
  for(const axis of ['y','x','z'])for(const sign of [1,-1]){
    const local=new V()
    local[axis]=sign*o.extent[axis]*.416
    points.push(local.applyQuaternion(o.quaternion).add(o.position))
  }
  // A hook, a cloth edge or a hollow handle may be nowhere near the centre
  // of its box. Use face centres on the visible geometry as extra candidates.
  const meshes=[]
  o.traverseVisible(m=>{if(m.isMesh&&m.owner===o)meshes.push(m)})
  for(let i=0;i<24&&meshes.length;i++){
    const m=meshes[i%meshes.length],geo=m.geometry,attr=geo.attributes.position
    const count=Math.floor((geo.index?.count||attr.count)/3)
    if(!count)continue
    const offset=3*Math.floor(count*((.33+i*.61803398875)%1))
    const v=new V()
    for(let j=offset;j<offset+3;j++)v.add(dir.fromBufferAttribute(attr,geo.index?geo.index.getX(j):j))
    points.push(v.multiplyScalar(1/3).applyMatrix4(m.matrixWorld))
  }

  const obstacles=[]
  for(const k of objects){
    if(k===o||!k.visible||sim.carrying(k)||['decor','outside'].includes(k.userData.role))continue
    const box=new Box3().setFromCenterAndSize(new V(),k.extent).applyMatrix4(k.matrixWorld).expandByScalar(.01)
    if(box.distanceToPoint(o.position)>Math.max(root.distanceTo(o.position),2)+.45)continue
    obstacles.push({k,box})
  }
  const hit=new V()
  function visible(at){
    if(!aim(at))return false
    const self=ray.intersectObjects(meshes,false).find(validHit)
    if(!self)return false
    ray.far=self.distance+.00001
    for(const [i,{k,box}] of obstacles.entries()){
      if(!box.containsPoint(eye)&&(!ray.ray.intersectBox(box,hit)||eye.distanceToSquared(hit)>ray.far*ray.far))continue
      if(ray.intersectObject(k,true).some(validHit)){
        // A neighbouring parcel often blocks several samples in succession.
        if(i>0)[obstacles[0],obstacles[i]]=[obstacles[i],obstacles[0]]
        return false
      }
    }
    return true
  }
  const views=[]
  const add=(x,z,h)=>views.push({x,z,h})
  if(!distant)add(root.x,root.z,eyeHeight)
  sim.world.updateSceneQueries()
  const a=Math.atan2(root.z-o.position.z,root.x-o.position.x)
  const r=Math.min(1.22,.82+.34*Math.max(o.extent.x,o.extent.z))
  for(const radius of [r,.54,1.31])for(let i=0;i<=12;i++){
    const b=a+(i%2?-1:1)*Math.ceil(i/2)*Math.PI/6
    const x=o.position.x+Math.cos(b)*radius,z=o.position.z+Math.sin(b)*radius
    if(!sim.canStand(x,z))continue
    add(x,z,eyeHeight)
    if(lowHeight&&o.position.y<1.36)add(x,z,lowHeight)
  }
  if(distant)add(root.x,root.z,eyeHeight)
  // Baskets have a contents list for tucked-away layers. Avoid testing hundreds
  // of rays through the same woven mesh when a parcel covers the entire item.
  let budget=api.baskets.inside(o)?92:320
  for(const slice of [points.slice(0,8),points.slice(8)]){
    for(const {x,z,h} of views){
      eye.set(x,h,z)
      for(const at of slice){
        if(visible(at))return {x,z,at,low:h===lowHeight}
        if(--budget===0)return direct?undefined:{hidden:true}
      }
    }
  }
  return direct?undefined:{hidden:true}
}
