import {perimeter} from './perimeter.js'
import {museum,museumGround,museumHeight,museumLimit} from './museum.js'
import * as T from 'three'
import {workshop} from '../inside/stone.js'
import {elevations} from './elevations.js'
import {garden,gardenHeight,gardenLimit,finishTerrace,gardenGround} from './garden.js'
import slate from './slate.webp'
import {roofscape} from './roofscape.js'
import skin from './quay.webp'
export {maskQuay} from './form.js'

export async function createQuay(prague){
  const [map,lead]=await Promise.all([skin,slate].map(u=>new T.TextureLoader().loadAsync(u)))
  lead.wrapS=lead.wrapT=T.RepeatWrapping
  lead.colorSpace=T.SRGBColorSpace
  lead.anisotropy=8
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=6
  const group=new T.Group()
  group.name='Křižovnické náměstí · Klášter křižovníků s červenou hvězdou'
  const materials={}
  for(const key of ['iron','plaster','sash','glass','pediment','foliage','stones']){
    const image=key==='iron'?null:map
    materials[key]=new T.MeshLambertMaterial({map:image,emissiveMap:image,vertexColors:true,side:T.DoubleSide})
  }
  materials.terrace=materials.stones.clone()
  materials.terrace.transparent=true
  materials.terrace.depthWrite=false
  materials.passage=materials.glass.clone()
  materials.slate=new T.MeshLambertMaterial({map:lead,vertexColors:true,side:T.DoubleSide})
  materials.lens=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  materials.green=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  materials.flowers=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})
  const k=workshop(materials,group.name)
  elevations(k)
  roofscape(k)
  museum(k)
  const updateGarden=garden(k,materials,group,prague)
  k.finish(group)
  for(const m of group.children){
    if(m.material===materials.terrace)finishTerrace(m)
    m.castShadow=m.material===materials.iron||m.material===materials.plaster
    m.receiveShadow=true
  }
  prague.group.add(group)
  const updateRails=perimeter(group,materials,prague)
  const height=(x,z)=>Math.max(gardenHeight(x,z),museumHeight(x,z))
  const blocks=(x,z)=>gardenLimit(x,z)||museumLimit(x,z)
  const ground=(x,z)=>museumGround(x,z)??gardenGround(x,z)
  function update(n,camera){
    updateGarden(camera)
    const range=Math.hypot(camera.position.x-163,camera.position.z-14)
    // 79794 is removed in both city views, so retain the silhouette even
    // in the distant-shot mesh. Only the small ironwork can be culled.
    group.visible=range<1850
    for(const m of group.children)if(m.material===materials.iron)m.visible=range<243
    updateRails(camera)
    for(const [key,m]of Object.entries(materials)){
      if(key==='passage'){m.emissive.setRGB(.665+n*.811,.601+n*.497,.551+n*.366);continue}
      if(key==='lens'){m.emissive.setRGB(n*2.75,n*2.47,n*2.21);continue}
      if(key==='flowers'||key==='green'){
        const b=key==='green'?.014:.033
        m.emissive.setRGB(b,b*.82,b*.28)
        continue
      }
      if(key==='slate'){m.emissive.setRGB(.008,.008,.01);continue}
      const stone=key==='stones'||key==='terrace',leaf=key==='foliage',shade=key==='glass'
      const ambient=key==='iron'?.005:stone?.07:leaf?.113:shade?.137:.135
      const balance=stone?.063:shade?.122:leaf?.018:key==='iron'?.012:.47
      m.emissive.setRGB(ambient*(1-n)+balance*n,ambient*(1-.81*n)+balance*n*.67,ambient*(1-.92*n)+balance*n*.29)
    }
  }
  return {height,ground,blocks,update}
}
