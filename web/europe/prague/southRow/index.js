// Dům U bílého jednorožce. Keep the neighbouring Týn School, four
// entrances of 79966 and its mapped through route in their own module.
import {Group} from 'three'
import {masonry} from '../vitus/mesh.js'
import {loadPhotos,material} from '../materials.js'
import {plates} from './photos.js'
import {upper} from './facade.js'
import {arcade} from './arcade.js'
import {pavement,stoneDetail} from './pavement.js'
import parts from './parts.json'
import {maskSouthRow,ownerOf,slopes} from './roof.js'
export {maskSouthRow,southClearance} from './roof.js'
export {southObstacle} from './arcade.js'

const finishes={
  plaster:0xd0ba9d,stone:0x85796f,trim:0xbb9e88,eave:0x74452b,
  shutter:0x847f79,sand:0xbca58b,wood:0x775f46,brass:0x9f864e,
  iron:0x322f30,zinc:0x80899a,linenTop:0xc5c7c6,
}
export async function southRow(parent,meshes,header,state,query){
  const owner=ownerOf(header)
  if(owner<0||query.suppressed?.[owner])return
  const deck=maskSouthRow(meshes,header)
  if(!deck?.planes.length)return
  const photos=await loadPhotos(plates)
  const surfaces={}
  for(const key of Object.keys({...finishes,...plates})){
    const id='survey603'+key
    const m=material(id,null,{[id]:photos[key]},state)
    m.vertexColors=true
    if(photos[key])m.addEventListener('dispose',()=>photos[key].dispose())
    m.color.set(finishes[key]??0xffffff)
    if(key==='walk'){
      stoneDetail(m,photos.pieces,parts.inlay)
      m.polygonOffset=true
      m.polygonOffsetFactor=-1
      m.polygonOffsetUnits=-3
    }
    m.name='603/15 · '+key
    surfaces[key]=m
  }
  const group=new Group(),b=masonry(group,surfaces)
  group.name='Praha · U bílého jednorožce · 80254'
  upper(b)
  arcade(b,query.walk)
  slopes(b,deck.planes)
  pavement(b,meshes.terrain)
  b.finish()
  for(const mesh of group.children){
    mesh.name=mesh.material.name
    mesh.userData.municipalId='80254'
    mesh.castShadow=mesh.material!==surfaces.walk
    mesh.receiveShadow=true
  }
  parent.add(group)
}
