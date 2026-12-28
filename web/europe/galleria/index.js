import {northPostFloor} from './north-posts.js'
import {shopGlass} from './shop-glass.js'
import * as T from 'three'
import {surfaceMaterials} from './material.js'
import {hallLight} from './hall-light.js'
import {navigation} from './navigation.js'
import {hallApproach} from './passage.js'
import {build} from './model.js'
import {fingerprint} from '../milan/fingerprint.js'
import interior from './sanctuary-ao.json' with {type:'json'}
import visibility from './raffaele-ao.json' with {type:'json'}

// Photographs already include a portion of the shadow in deeply carved
// stone. Use a lighter coefficient there than on untextured returns.
export function shadeRelief(g){
  const id=fingerprint(g),encoded=visibility[id]||interior[id]
  if(!encoded)return false
  const data=atob(encoded)
  const {color,surface}=g.attributes
  if(data.length!==Math.ceil(color.count/2))return false
  for(let i=0;i<color.count;i++){
    const a=((data.charCodeAt(i>>1)>>(4*(i&1)))&15)/15
    const type=surface.array[i]
    const k=type===18?.32:type===20||type===22?0:type>=19?.52:.781
    for(let j=3*i;j<3*i+3;j++)color.array[j]=Math.round(color.array[j]*(1-k*a))
  }
  return true
}

export async function surroundings(){
  const materials=await surfaceMaterials()
  materials.hall=await hallLight(materials.night)
  const group=new T.Group()
  group.name='米兰 · 主教座堂广场与王宫'
  const grid=navigation(),switches=[],margins=new Map()
  // The café setting is movable. In the older photos the foreground is
  // open, including the three oblique lines of sight to the west façade.
  const bar=navigation(7,12,21,44,-129)
  const leaves=[]
  let tables=true
  let inside,shop
  for(const {name,geometry,tier,kind,hinge,sign,terrace} of build()){
    const surface=terrace?bar:grid
    surface.register(geometry,kind,tier,hinge)
    if((kind==='carving'&&!hinge)||kind==='hall')shadeRelief(geometry)
    const mesh=new T.Mesh(geometry,kind==='mirror'?null:materials[kind])
    if(kind==='mirror')shop=shopGlass(mesh,materials.night)
    mesh.name=name
    if(kind==='hall')inside=mesh
    if(hinge){mesh.position.fromArray(hinge);leaves.push({sign,mesh})}
    mesh.castShadow=kind==='wall'||kind==='carving'||kind==='via'
    mesh.receiveShadow=kind!=='glass'
    if(tier!==-1){
      if(!margins.has(name))margins.set(name,geometry.boundingBox)
      switches.push({mesh,tier,terrace,bounds:margins.get(name)})
    }
    group.add(mesh)
  }
  const local=new T.Vector3()
  function update(t,night,camera){
    materials.night.value=night
    if(!camera)return
    if(camera.isCamera)camera.getWorldPosition(local)
    else local.copy(camera.position||camera)
    group.worldToLocal(local)
    inside.visible=inside.geometry.boundingBox.distanceToPoint(local)<46
    const reference=/^R(?:8|9|1[0-6])$/.test(camera.userData?.calendar||'')
    for(const {sign,mesh} of leaves){
      const dist=mesh.position.distanceTo(local)
      mesh.rotation.y=-sign*1.549*(reference?1-T.MathUtils.smoothstep(dist,2.48,4.72):1)
    }
    tables=!['R8','R10','R11','ZN20'].includes(camera.userData?.calendar)
    for(const {mesh,tier,bounds,terrace} of switches)
      mesh.visible=(!terrace||tables)&&(bounds.distanceToPoint(local)<53)===(tier===1)
  }
  function dispose(){
    group.traverse(o=>o.geometry?.dispose())
    materials.hall.map.dispose()
    materials.hall.dispose()
    shop.dispose()
    materials.dispose()
    group.clear()
  }
  update(0,0,new T.Vector3(-104,37,0))
  function approach(x,z){
    if(tables&&bar.blocked(x,z))return null
    const pavement=northPostFloor(x,z)
    if(pavement!==undefined)return pavement
    const y=hallApproach(x,z)
    return y===undefined?grid.approach(x,z):y
  }
  function height(x,z){return Math.max(grid.height(x,z),tables?bar.height(x,z):0)}
  return {group,height,approach,update,dispose,renderShop:shop.renderShop}
}
