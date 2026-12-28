// Prague Castle. The dimensions used here are in the municipal world datum,
// not the interior coordinate system used by the nave.
import * as T from 'three'
import {masonry} from './mesh.js'
import {surveyRoof,naveToWorld} from './slate.js'
import {openwork} from './openwork.js'
import {george} from './george.js'
import {bronzeResponse} from './bronze.js'
import {westStep,westBarrier} from './west_approach.js'
import {westPortals,nightWest} from './west_portals.js'
import {portalPlates} from './portal/index.js'
import {goldenGate,gateLevel,gateBarrier} from './golden_gate.js'
import {southTower} from './south_tower.js'
import {squarePlates} from './square/index.js'
import {cockerel} from './cockerel.js'

import {material,loadPhotos} from '../materials.js'
import {exteriorPlates} from './exterior/index.js'
import {provost,provostOwner,provostBarrier} from './provost.js'
import {provostPlates} from './provost/index.js'
import {maskProvost as maskHouse,vitusStep as houseStep} from './provost.js'
import {passage,passageOwner,maskPassage,passageBarrier,passageWalk} from './castle_span.js'
import {convent,conventOwner,maskConvent} from './convent.js'
import {easternCourt} from './basilica_court.js'
import {apseBarrier,apseStep} from './basilica_apse.js'
export {basilicaClearance} from './basilica.js'
import {basilicaStep,basilicaBarrier} from './basilica_front.js'
import {basilica,basilicaOwner,maskBasilica} from './basilica.js'
import {palaceOwner,maskRoyal,royalPalace,royalBarrier} from './castle_palace.js'
import {stoneShaft,maskObelisk} from './obelisk.js'
import {royalPlates} from './royal/index.js'
import {castlePlates} from './castle/index.js'
export function maskProvost(meshes,header) {
  if(palaceOwner(header)>=0)maskObelisk(meshes,header)
  maskHouse(meshes,header)
  maskPassage(meshes,header)
  maskBasilica(meshes,header)
  maskConvent(meshes,header)
  maskRoyal(meshes,header)
}
export function vitusStep(x,z,walk) {
  return westStep(x,z)??gateLevel(x,z)??houseStep(x,z)??passageWalk(x,z,walk)??basilicaStep(x,z)??apseStep(x,z)
}
import {paveCourt,vitusObstacle as fountainBarrier} from './courtyard.js'
export function vitusObstacle(x,z) {
  return westBarrier(x,z)||gateBarrier(x,z)||fountainBarrier(x,z)||provostBarrier(x,z)||passageBarrier(x,z)||basilicaBarrier(x,z)||apseBarrier(x,z)||royalBarrier(x,z)
}

// Reuse the same colour management, shadow and floodlighting code as the
// registered survey. None of these maps are bound to other buildings.
function surface(state,key,map=null,colour=0xffffff,vertices=false) {
  const code='surveyVitus'+key
  const m=material(code,null,{[code]:map},state)
  m.color.set(colour)
  m.name='Vitus · '+key
  m.vertexColors=vertices
  return m
}

function overlay(m) {
  m.polygonOffset=true
  m.polygonOffsetFactor=-1
  m.polygonOffsetUnits=-2
  return m
}

export async function vitusExterior(parent,meshes,header,state,query) {
  const owner=header.features.findIndex(f=>f[0]==='70215')
  if(owner<0||query.suppressed?.[owner])return
  const palace=provostOwner(header)
  const crossing=passageOwner(header)
  const church=basilicaOwner(header)
  const cloister=conventOwner(header)
  const residence=palaceOwner(header)
  const plates={...exteriorPlates,...(residence<0?{}:royalPlates),...squarePlates,...portalPlates,...(palace<0?{}:provostPlates),...(crossing<0&&church<0&&residence<0?{}:castlePlates)}
  const maps=await loadPhotos(Object.fromEntries(Object.entries(plates).map(([k,v])=>[k,v[0]])))
  const group=new T.Group()
  group.name='Praha · katedrála sv. Víta · III. nádvoří'
  parent.add(group)
  const granite=overlay(surface(state,'Granite',maps.granite))
  granite.addEventListener('dispose',()=>Object.values(maps).forEach(m=>m.dispose()))
  paveCourt(group,meshes.terrain,granite)
  surveyRoof(parent,group,meshes,owner,maps)
  const roof=new T.Group()
  const colours={
    westTrim:0xa7947a,bronzeGrille:0x463e34,southTrim:0xb6a28a,spire:0x3a3634,iron:0x343237,finial:0xc4a262,copper:0x7d9b84,oxide:0x32423a,
  }
  const materials=Object.fromEntries(Object.entries(colours).map(([k,c])=>[k,surface(state,k,null,c,true)]))
  for(const key of Object.keys(squarePlates))materials[key]=surface(state,key,maps[key],0xffffff,true)
  for(const key of ['westStone','bronzeDoors','northDoor','southDoor','sideLeaves','westPier','pierShaft','pierCrown','westTrim']){
    const m=materials[key]??=surface(state,key,maps[key],0xffffff,true)
    const apply=m.onBeforeCompile
    m.onBeforeCompile=shader=>{
      apply(shader)
      nightWest(shader)
      if(key==='bronzeDoors')bronzeResponse(shader)
    }
  }
  materials.courtTread=maps.treadStone?surface(state,'GateTreads',maps.treadStone,0xffffff,true):materials.southTrim
  materials.stock=surface(state,'Stock',maps.vanePost,0xffffff,true)
  materials.vane=surface(state,'Vane',maps.vane,0xffffff,true)
  const b=masonry(roof,materials)
  openwork(b)
  cockerel(b)
  southTower(b)
  goldenGate(b)
  westPortals(b)
  b.finish()
  for(const mesh of roof.children) {
    mesh.geometry.applyMatrix4(naveToWorld)
    mesh.receiveShadow=mesh.castShadow=true
  }
  group.add(roof)
  const make=(...args)=>surface(state,...args)
  const house=provost(group,meshes,palace,maps,make)
  const bridge=crossing<0?null:passage(group,maps,make,meshes,query)
  const abbey=church<0?null:basilica(group,maps,make,meshes,church)
  const school=church<0||cloister<0?null:convent(group,maps,make)
  const shaft=residence<0?null:stoneShaft(group,maps,make,meshes,header,query,state)
  const wing=residence<0?null:royalPalace(group,maps,make,meshes,residence,query)
  const court=church<0?null:easternCourt(group,maps,make,header,state,query)
  const flow=george(group,maps,make,query)
  return time=>{
    if(house)house.visible=!query.suppressed?.[palace]||state.original.value
    if(bridge)bridge.visible=!query.suppressed?.[crossing]||state.original.value
    if(abbey)abbey.visible=!query.suppressed?.[church]||state.original.value
    if(school)school.visible=!query.suppressed?.[cloister]||state.original.value
    shaft?.()
    if(wing)wing.visible=!query.suppressed?.[residence]||state.original.value
    court?.()
    flow(time)
  }
}
