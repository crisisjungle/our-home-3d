import * as T from 'three'
import {origin,bearing} from './shape.js'
import {lighting} from './lighting.js'
import {pavement} from './paving.js'
import {ironwork} from './fence.js'
import {pedestal} from './pedestal.js'
import {bronzes} from './sovereign.js'
import figures from './figures.webp'
import relief from './reliefs.webp'

export async function charles(prague){
  const group=new T.Group()
  const main=new T.Group(),near=new T.Group()
  group.name='Křižovnické náměstí · Pomník Karla IV.'
  group.position.set(...origin)
  group.rotation.y=-bearing
  group.add(main,near)
  const loader=new T.TextureLoader()
  const materials={}
  await Promise.all(Object.entries({figures,relief,plain:null,light:null}).map(async ([key,url])=>{
    const map=url?await loader.loadAsync(url):null
    if(map){
      map.colorSpace=T.SRGBColorSpace
      map.anisotropy=4
    }
    const material=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
    material.name='Karel IV. · '+key
    materials[key]=material
  }))
  const street=materials.street=materials.relief.clone()
  street.name='Karel IV. · street'
  street.transparent=true
  street.depthWrite=false
  const night=lighting(materials)
  const surface=pavement(main,materials,prague)
  ironwork(main,near,materials)
  pedestal(main,near,materials)
  bronzes(main,near,materials)
  group.traverse(obj=>{
    if(!obj.isMesh)return
    obj.receiveShadow=true
    obj.castShadow=!obj.name.includes('dlažba')
  })
  function update(n,camera){
    const zoom=Math.max(1,(camera?.projectionMatrix?.elements[5]||1)/1.92)
    const distance=camera?camera.position.distanceTo(group.position)/zoom:0
    group.visible=distance<490
    near.visible=distance<79
    night.value=n
    materials.light.emissive.setRGB(1.435*n,1.402*n,1.515*n)
    materials.figures.emissive.setRGB(.017*n,.015*n,.011*n)
    materials.plain.emissive.setRGB(.007*n,.006*n,.004*n)
    materials.relief.emissive.setRGB(.012*n,.01*n,.007*n)
  }
  function dispose(){
    group.traverse(mesh=>{
      if(mesh.isInstancedMesh)mesh.dispose()
      mesh.geometry?.dispose()
    })
    for(const material of Object.values(materials)){
      if(material!==street)material.map?.dispose()
      material.dispose()
    }
    group.clear()
  }
  return {group,update,dispose,...surface}
}
