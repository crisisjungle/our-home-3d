import * as T from 'three'

const vector=arr=>new T.Vector3().fromArray(arr)

// Store the body and all hardware. Only the straps change direction when a
// bag is set on the floor, so a long strap can never stand up on its own.
function restingShape(o){
  const group=new T.Group(),g=o.userData.grip
  let material
  o.children[0].traverse(m=>{
    if(!m.isMesh)return
    if(m.material.name==='strap'){
      const i=m.geometry.index.getX(0)
      const color=new T.Color().fromBufferAttribute(m.geometry.getAttribute('color'),i)
      material=new T.MeshStandardMaterial({color,roughness:.79,side:T.DoubleSide})
      return
    }
    // The GLB primitives share a vertex buffer, but use disjoint indices.
    const mesh=new T.Mesh(m.geometry.toNonIndexed(),m.material)
    group.add(mesh)
  })
  const a=vector(g.left),b=vector(g.right),mid=a.clone().lerp(b,.5)
  const along=b.clone().sub(a).normalize(),front=vector(g.front).sub(mid).normalize()
  const drop=mid.y-g.base[1]-.011
  const layers=o.name==='挂包 1'?2:1
  for(let j=0;j<layers;j++){
    const pts=[]
    for(let i=0;i<=40;i++){
      const t=i/40
      const wrap=Math.sin(Math.PI*t)**.53
      const f=wrap*(j?-.078:.083)
      const sag=drop*(.48+.41*Math.sin(Math.PI*t))*wrap
      const pt=a.clone().lerp(b,t).addScaledVector(front,f)
      pt.addScaledVector(along,.024*Math.sin(t*Math.PI*2)*wrap)
      pt.y+=.013-sag
      pts.push(pt)
    }
    const curve=new T.CatmullRomCurve3(pts)
    group.add(new T.Mesh(new T.TubeGeometry(curve,48,.008,7,false),material))
  }
  const box=new T.Box3().setFromObject(group),center=box.getCenter(new T.Vector3())
  for(const m of group.children){
    m.owner=o;m.castShadow=m.receiveShadow=true
    m.position.sub(center)
  }
  return {group,extent:box.getSize(new T.Vector3())}
}

export function setupBags({objects,state,sim,rayTargets,set}){
  const bags=new Map()
  for(const o of objects.filter(o=>o.userData.grip?.kind==='sling')){
    const down=restingShape(o)
    const up={group:o.children[0],extent:o.extent.clone()}
    down.group.visible=false
    o.add(down.group)
    rayTargets.push(...down.group.children)
    bags.set(o,{key:'bag'+o.userData.id,up,down})
  }
  function update(){
    for(const [o,{key,up,down}] of bags){
      const slack=!!state[key]
      if(down.group.visible===slack)continue
      down.group.visible=slack
      up.group.visible=!slack
      o.extent.copy(slack?down.extent:up.extent)
      sim.colliders(o,slack?[[[0,0,0],o.extent.toArray(),[0,0,0,1]]]:o.userData.shapes)
    }
  }
  function restore(o){
    const bag=bags.get(o)
    if(!bag)return
    o.restExtent=null
    if(state[bag.key])set({[bag.key]:false})
  }
  function pickup(o){
    const bag=bags.get(o)
    if(!bag)return
    restore(o)
    o.restExtent=bag.down.extent
  }
  function putDown(o){
    const bag=bags.get(o)
    if(!bag)return
    o.restExtent=null
    set({[bag.key]:true})
  }
  return {update,restore,pickup,putDown}
}
