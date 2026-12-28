import * as T from 'three'
import {G,angle,unproject} from './frame.js'
import {college,collegeBlocks,collegeHeight} from './college.js'
import {lighting} from './lighting.js'
import {porch,passage} from './porch.js'
import {portals} from './doors.js'
import {facade} from './facade.js'
import {nave} from './nave.js'
import {spires} from './spires.js'
import {statues} from './statues.js'
import plaster from './lime.webp'
import carved from './carvings.webp'
import stucco from './sculpted.webp'
export {maskSalvator} from './frame.js'

export async function salvator(prague){
  const group=new T.Group(),main=new T.Group(),near=new T.Group()
  group.name='Klementinum · Nejsvětější Salvátor'
  group.position.set(G.x,0,G.z)
  group.rotation.y=-Math.PI/2-angle
  group.add(main,near)
  const materials={},loader=new T.TextureLoader()
  await Promise.all(Object.entries({plain:plaster,carvings:carved,sculpted:stucco}).map(async ([key,url])=>{
    const map=url?await loader.loadAsync(url):null
    if(map){map.colorSpace=T.SRGBColorSpace;map.anisotropy=6}
    if(key==='plain')map.wrapS=map.wrapT=T.MirroredRepeatWrapping
    const m=new T.MeshLambertMaterial({map,side:T.DoubleSide,vertexColors:true})
    m.name='Salvátor · '+key
    materials[key]=m
  }))
  const phase=lighting(materials)
  porch(main,near,materials)
  portals(main,near,materials)
  facade(main,materials)
  college(main,materials)
  statues(main,near,materials)
  const roofs=nave(group,main,materials,prague)
  const towers=spires(main,materials)
  const route=passage()
  const restore=unproject(prague)
  group.traverse(m=>{
    if(!m.isMesh)return
    m.castShadow=!m.name.includes('dlažba')
    m.receiveShadow=true
  })
  function update(n,camera){
    phase.value=n
    const zoom=Math.max(1,(camera?.projectionMatrix?.elements[5]||1)/1.94)
    const dist=camera?camera.position.distanceTo(group.position)/zoom:0
    near.visible=dist<111
  }
  function dispose(){
    restore()
    group.traverse(m=>{
      if(m.isInstancedMesh)m.dispose()
      m.geometry?.dispose()
    })
    for(const m of Object.values(materials)){m.map?.dispose();m.dispose()}
    group.clear()
  }
  return {group,update,dispose,...route,blocks:(x,z)=>route.blocks(x,z)||collegeBlocks(x,z),height:(x,z)=>Math.max(route.height(x,z),towers(x,z),roofs(x,z),collegeHeight(x,z))}
}
