import {professed,entryWalk,removeFacade} from './cupola/professed.js'
import {streetLevels} from './cupola/lanes.js'
import {cutCourts,courtWalk} from './cupola/courts.js'
import {precinct,inPortico,removePrecinct} from './cupola/precinct.js'
import {trinity} from './cupola/trinity.js'
import {springSapling} from './cupola/spring.js'
import {sightlines} from './cupola/horizon.js'
import {tomasskaNorthCrown,tomasskaDormer} from './mala/tomasskaNorth/index.js'
import {thomasCrown} from './mala/thomas.js'
import * as THREE from 'three'
import { data, images } from './data/index.js'
import {data as front, images as frontMaps} from './streets/index.js'
import { decode, survey } from './survey.js'
import { gableCoordinates } from './gables.js'
import gable from './streets/gable.webp'
import {cihelna} from './cihelna/index.js'
import { bankLights } from './riverLights.js'
import { openOldTownGate, bridgePassage, gateCrown } from './gates.js'
import {orielRoof} from './mostecka/oriel.js'
import { openArcade, arcadeWalk } from './mostecka/passage.js'
import { approach as doorway, clockClearance, details } from './details.js'
import { foliage } from './trees.js'
import { pavementLift } from './mostecka/paving.js'
import { mostecka } from './mostecka/model.js'
import { kinsky } from './kinsky/model.js'
import { francis } from './francis/model.js'
import {maskStorch,storch} from './storch/index.js'
import {hill,maskHill} from './hill/index.js'
import {oldHall,maskOldHall} from './oldHall/index.js'
import { maskStoneBell,stoneBell } from './stoneBell/index.js'
import { maskSouthRow, southRow, southClearance } from './southRow/index.js'
import { vitusExterior, maskProvost, vitusStep, basilicaClearance } from './vitus/exterior.js'
import { bridgeDetails } from './bridge.js'
import {thomasFrontCrown} from './mala/thomasFront/index.js'
import {junctionBlocked} from './mala/junction.js'
import {schnellCrown,schnellWalk} from './mala/schnell.js'
import {westWalk,westCrown} from './mala/west/index.js'
import {sternWalk} from './mala/sternberg.js'
import {velCrown,velWalk} from './mala/velikovsky.js'
import {winter} from './cupola/winter.js'
import {shopGarden} from './cupola/innStreet.js'
import {parking} from './cupola/parking.js'
import {veranda} from './cupola/veranda.js'
import {maskKarmelitska,karmelitska,karmelitskaBlocked,karmelitskaWalk} from './karmelitska/index.js'
import {maskSvSouth,svSouth} from './svSouth/index.js'
import {maskCollege,college} from './college/index.js'
import {pavementHeight,curbLift,thresholdLevels} from './cupola/paving.js'
import {cupola} from './cupola/index.js'
import {bellThreshold} from './cupola/door.js'
import {quadRoof} from './cupola/quad.js'
import {cutLoft} from './roofline/loft.js'
import {roofline} from './roofline/index.js'
import {mala,maskMala,malaClearance} from './mala/index.js'
import {valdstejn} from '../fabric/valdstejn.js'
import { loadPhotos, material } from './materials.js'

// Replace the closed 2009 kiosk envelope with the corresponding two
// photographed canopies. Keep the IPR building id for picking and height.
function openCanopies(meshes,fronts,header) {
  const owner=header.features.findIndex(f=>f[0]==='78444')
  const parts=Object.entries(fronts).filter(([key])=>key.startsWith('awning'))
  if(owner<0||!parts.length)return
  for(const [key,mesh] of Object.entries(meshes)){
    if(!(key==='roofs'||key.startsWith('wall'))||!mesh.owners?.includes(owner))continue
    const {indices,owners}=mesh
    mesh.indices=indices.filter((_,i)=>owners[Math.floor(i/3)]!==owner)
    mesh.owners=owners.filter(id=>id!==owner)
    mesh.geometry.setIndex(new THREE.BufferAttribute(mesh.indices,1))
  }
  for(const [name,mesh] of parts){
    mesh.owners=new Uint16Array(mesh.indices.length/3).fill(owner)
    meshes[name]=mesh
    delete fronts[name]
  }
}

// All meshes and source lookup coordinates are in metres. Local origin is
// 14.4115 E, 50.0865 N, Y=0 at 184.76 m on the municipal elevation datum.
export async function createPrague({ exclude = [], prepare, maskFacades } = {}) {
  const photos = loadPhotos({...images,...frontMaps,gable})
  const { header, meshes, cloud } = decode(data)
  streetLevels(meshes)
  thresholdLevels(meshes)
  prepare?.(meshes, header)
  openOldTownGate(meshes,header)
  openArcade(meshes,header)
  cutLoft(meshes,header)
  cutCourts(meshes,header)
  // Projecting café arcades and the Church of the Holy Saviour. Surveyed
  // movable canopies do not change the ground or roof clearance.
  const fronts=decode(front)
  openCanopies(meshes,fronts.meshes,header)
  const palace = kinsky(meshes,header)
  const assisi = francis(meshes,header)
  // The operations above change the triangle ordering. Resolve any
  // display-only exclusions against the final, shared survey index.
  maskFacades?.(meshes,header)
  maskProvost(meshes,header)
  maskSouthRow(meshes,header,fronts.meshes)
  maskStoneBell(meshes,header)
  maskOldHall(meshes,header)
  maskHill(meshes,header)
  maskStorch(meshes,header,fronts.meshes)
  maskMala(meshes,header)
  maskCollege(meshes,header)
  const kRoof=maskKarmelitska(meshes,header)
  const dome=cupola(meshes,header)
  const svWall=maskSvSouth(meshes,header)
  const ridge=roofline(meshes,header)
  const quad=quadRoof(meshes,header)
  const upperSquare=precinct(removePrecinct(meshes,header))
  const formerWall=removeFacade(meshes,header)
  const bank=cihelna(meshes,header)
  const query = survey({...meshes,bankRoof:bank.survey,orielRoof:orielRoof(meshes,header),...(kRoof?{karmelitskaRoof:kRoof}:{}),kinskyRoof:palace.survey,francisRoof:assisi.survey,rooflineRoof:ridge.survey,professedRoof:quad.survey,nicholasCrown:dome.survey,...(svWall.survey?{nicholasAttic:svWall.survey}:{})}, header, exclude)
  const professedHouse=professed(formerWall,query.walk)
  const column=trinity(query.walk)
  const partyWalls = gableCoordinates(meshes,header,query.suppressed)
  const group = new THREE.Group()
  group.name = 'Praha · data base © IPR Praha'
  const state = { terraceExposure:{value:0},bank:{value:new THREE.Vector2()}, bareCourt:{value:false}, barePark:{value:false}, april:{value:false}, sight:{value:false}, sightMatrix:{value:new THREE.Matrix4()}, plateLight:{value:new THREE.Vector4(0,0,0,0)}, ridgeLight:{value:new THREE.Vector3()}, treeRange: { value: 86 }, station: header.outlook, outlook: { value: false }, night: { value: 0 }, original: { value: false }, mask: query.mask }
  const outlook = []
  const textures = await photos
  const waterGeometry = meshes.water.geometry
  for (const [key, record] of Object.entries({...meshes,...fronts.meshes})) {
    const { geometry, position } = record
    geometry.computeVertexNormals()
    if (key === 'water') {
      const uv = new Float32Array(position.length / 3 * 2)
      for (let j = 0; j < position.length / 3; j++) {
        uv[j * 2] = position[j * 3] / 10
        uv[j * 2 + 1] = position[j * 3 + 2] / 10
      }
      geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2))
      continue
    }
    const mesh = new THREE.Mesh(geometry, material(key,header.atlas,textures,state))
    mesh.name = 'Praha · ' + key
    mesh.castShadow = key !== 'terrain' && key !== 'distant' && key !== 'weir'
    mesh.receiveShadow = key !== 'distant'
    if (key.startsWith('outlook')) {
      mesh.visible = mesh.castShadow = mesh.receiveShadow = false
      outlook.push(mesh)
    }
    group.add(mesh)
  }
  group.add(foliage(cloud, textures.leaf, state))
  const glows = bankLights(state)
  group.add(glows)
  const bridge = bridgeDetails(meshes, header.profile, group, textures.timber)
  const extraDetails=await details(group,query.ground,meshes,header,textures,query.walk)
  const updateVitus=await vitusExterior(group,meshes,header,state,query)
  const bell=await stoneBell(group)
  await hill(group,meshes,header,state,query)
  const hall=await oldHall(group,meshes,header,state)
  const southern=await storch(group,meshes,header,state,query)
  await southRow(group,meshes,header,state,query)
  const streets=await mostecka(group,query.ground,query.walk)
  const useLane=await mala(group,meshes,header,state,query)
  await college(group,meshes,header,state,query)
  await svSouth(group,meshes,header,state,query)
  const showTram=await karmelitska(group,meshes,header,state,query)
  const seating=veranda()
  group.add(seating.group)
  await Promise.all([bank.add(group,state,query.ground),upperSquare.add(group,state),column.add(group,state),professedHouse.add(group,state),quad.add(group,state),ridge.add(group,state),dome.add(group,state,query.walk)])
  const april=springSapling(group,state,query.walk)
  const lines=await sightlines(group,state)
  const [updatePalace,updateFrancis]=await Promise.all([palace.add(group,query,state),assisi.add(group,query,state),valdstejn(group,state.night)])
  const [weather,traffic,shop]=await Promise.all([winter(group,query,state),parking(group,query,state),shopGarden(group,query,state)])
  const clockRef=query.lookup(658.65,-54.66)
  const churchRef=query.lookup(-645,-523)
  const oldRef=query.lookup(151.2,36.45)
  const [id,date,sheet]=header.features.find(f=>f[0]==='76178')
  const malaRef={id,date,sheet,layer:'building',url:oldRef.url}
  const vel=header.features.find(f=>f[0]==='75429')
  const velRef={...malaRef,id:vel[0],date:vel[1],sheet:vel[2]}
  const hotel=header.features.find(f=>f[0]==='75723')
  const hotelRef={...malaRef,id:hotel[0],date:hotel[1],sheet:hotel[2]}
  const stern=header.features.find(f=>f[0]==='75106')
  const sternRef={...malaRef,id:stern[0],date:stern[1],sheet:stern[2]}
  const smir=header.features.find(f=>f[0]==='75003')
  const smirRef={...malaRef,id:smir[0],date:smir[1],sheet:smir[2]}
  const deer=header.features.find(f=>f[0]==='75336')
  const deerRef={...malaRef,id:deer[0],date:deer[1],sheet:deer[2]}
  const dormerRefs=Object.fromEntries(['74871','75125'].map(code=>{
    const [id,date,sheet]=header.features.find(f=>f[0]===code)
    return [id,{...malaRef,id,date,sheet}]
  }))
  const [thId,thDate,thSheet]=header.features.find(f=>f[0]==='75601')
  const towerRef={...malaRef,id:thId,date:thDate,sheet:thSheet}
  const squareRefs=Object.fromEntries(['75514','74524','77121','77194'].map(code=>{
    const [id,date,sheet]=header.features.find(f=>f[0]===code)
    return [id,{...malaRef,id,date,sheet}]
  }))
  const lesserRef=query.lookup(-333.5,-89.3)
  const approach=(x,z,ref)=>inPortico(x,z)||courtWalk(x,z,query.walk)!=null?walk(x,z):(junctionBlocked(x,z)||karmelitskaBlocked(x,z,ref))?null:entryWalk(x,z,query.walk)??karmelitskaWalk(x,z,query.walk)??velWalk(x,z,query.walk)??sternWalk(x,z,query.walk)??westWalk(x,z,query.walk)??schnellWalk(x,z,query.walk)??vitusStep(x,z,query.walk)??assisi.walk(x,z)??(bridgePassage(x,z)?query.walk(x,z):doorway(x,z)??arcadeWalk(x,z,query.walk))
  const walk=(x,z)=>bank.walk(x,z)??bellThreshold(x,z)??courtWalk(x,z,query.walk)??entryWalk(x,z,query.walk)??karmelitskaWalk(x,z,query.walk)??velWalk(x,z,query.walk)??sternWalk(x,z,query.walk)??westWalk(x,z,query.walk)??schnellWalk(x,z,query.walk)??vitusStep(x,z,query.walk)??assisi.walk(x,z)??doorway(x,z)??(pavementHeight(x,z,query.walk(x,z))+pavementLift(x,z))
  const height=(x,z)=>{
    const spire=thomasCrown(x,z)??thomasFrontCrown(x,z)
    if(spire!=null)return spire
    const lift=pavementLift(x,z)
    return Math.max(query.height(x,z),bank.height(x,z),column.height(x,z),upperSquare.height(x,z),curbLift(x,z)??-Infinity,tomasskaDormer(x,z)?.y??-Infinity,tomasskaNorthCrown(x,z)??-Infinity,velCrown(x,z)??-Infinity,westCrown(x,z)??-Infinity,schnellCrown(x,z)??-Infinity,malaClearance(x,z)??-Infinity,bell.height(x,z),southClearance(x,z),clockClearance(x,z)??-Infinity,gateCrown(x,z)??-Infinity,basilicaClearance(x,z)??-Infinity,
      vitusStep(x,z,query.walk)??-Infinity,assisi.walk(x,z)??-Infinity,doorway(x,z)??-Infinity,lift>0?query.ground(x,z)+lift:-Infinity)
  }
  function lookup(x,z) {
    const result=query.lookup(x,z)
    if(result.layer==='land')result.y=bank.walk(x,z)??result.y
    const hit={},palace=upperSquare.height(x,z,hit)
    if(palace>result.y)return {...result,...squareRefs[hit.id],y:palace}
    const spire=thomasCrown(x,z)??thomasFrontCrown(x,z)
    if(spire!=null)return {...result,...towerRef,y:spire}
    const church=basilicaClearance(x,z)
    const crown=gateCrown(x,z)
    const roof=malaClearance(x,z)
    const turret=velCrown(x,z)
    const westTower=westCrown(x,z)
    const shed=tomasskaDormer(x,z)
    if(shed&&shed.y>result.y)return {...result,...dormerRefs[shed.id],y:shed.y}
    const deerTop=tomasskaNorthCrown(x,z)
    if(deerTop!=null&&deerTop>result.y)return {...result,...deerRef,y:deerTop}
    const hotelTop=schnellCrown(x,z)
    if(hotelTop!=null&&hotelTop>result.y)return {...result,...hotelRef,y:hotelTop}
    const h=turret??westTower??roof??church??crown??clockClearance(x,z)
    if(h===null||h<=result.y)return result
    const {id,date,sheet,layer,url}=turret!=null?velRef:westTower!=null?(x> -524.75&&westTower<18?sternRef:smirRef):roof!==null?malaRef:church!==null?churchRef:crown===null?clockRef:x<0?lesserRef:oldRef
    return {...result,id,date,sheet,layer,url,y:h}
  }
  function setOriginal(active) {
    query.setOriginal(active)
    state.original.value = Boolean(active)
  }
  function update(time, night, camera) {
    const calendar=camera?.userData?.calendar
    state.bareCourt.value=calendar==='brickBare'||calendar==='brickApril'
    state.barePark.value=calendar==='brickPark'
    bank.update(calendar,camera,time)
    state.terraceExposure.value=camera?.userData?.terraceExposure||0
    if(camera?.userData?.bankLight)state.bank.value.copy(camera.userData.bankLight)
    else state.bank.value.set(0,0)
    state.night.value = THREE.MathUtils.clamp(night,0,1)
    if(camera?.userData?.ridgeLight)state.ridgeLight.value.copy(camera.userData.ridgeLight)
    else state.ridgeLight.value.set(0,0,0)
    if(camera?.userData?.plateLight)state.plateLight.value.copy(camera.userData.plateLight)
    else state.plateLight.value.set(0,0,0,0)
    ridge.survey.setSummer(camera?.userData?.calendar==='roof16')
    column.update(state.night.value)
    dome.update(camera)
    showTram(camera?.userData?.calendar)
    april(camera)
    weather.update(camera)
    traffic.update(camera)
    shop.update(camera)
    seating.update(camera)
    lines.update(camera)
    glows.visible = state.night.value > .001
    state.treeRange.value = 86 * Math.max(1, (camera?.projectionMatrix?.elements?.[5] || 1) / 1.9)
    const extra = Boolean(outlook.length && camera?.position.z > 1600)
    if (extra !== state.outlook.value) {
      for (const mesh of outlook) mesh.visible = extra
      state.outlook.value = extra
    }
    bridge.update(state.night.value)
    extraDetails.update(state.night.value)
    updateVitus?.(time)
    useLane(streets.update(state.night.value,camera))
    bell.update(time,state.night.value,camera)
    hall.update(state.night.value,camera)
    southern.update(state.night.value,camera)
    updatePalace(state.night.value,camera)
    updateFrancis(state.night.value,camera)
  }
  function dispose() {
    bell.dispose()
    hall.dispose()
    southern.dispose()
    const assets=new Set()
    group.traverse(mesh=>{
      if (mesh.isInstancedMesh) mesh.dispose()
      if(mesh.geometry)assets.add(mesh.geometry)
      if(Array.isArray(mesh.material))for(const m of mesh.material)assets.add(m)
      else if(mesh.material)assets.add(mesh.material)
    })
    for(const resource of assets)resource.dispose()
    group.clear()
    waterGeometry.dispose()
    extraDetails.dispose()
    streets.dispose()
    palace.dispose()
    weather.dispose()
    traffic.dispose()
    shop.dispose()
    lines.dispose()
    upperSquare.dispose()
    column.dispose()
    professedHouse.dispose()
    quad.dispose()
    ridge.dispose()
    dome.dispose()
    assisi.dispose()
    state.mask.dispose()
    Object.values(textures).forEach(t => t.dispose())
  }
  return {
    group, waterGeometry, update, dispose, setOriginal, pavingMask:state.mask, outlook: header.outlook, lamps: bridge.positions, setHiddenStatues: query.setHiddenStatues,
    replacementStone:{map:textures.detail,span:header.atlas.details.slice(1).map(n=>n/10),paving:query.paving,
      gable:textures.gable,hasPool:header.features.some(f=>f[0]==='71428')},
    bankBlocks:bank.blocks, ground:(x,z)=>bank.walk(x,z)??query.ground(x,z), height, walk, approach, river: query.river,
    lookup, sites: query.sites, stats: {
      objects: header.features.length, removed: query.suppressed.reduce((a,b) => a+b,0),
      survey: header.atlas.counts, partyWalls,
    },
  }
}
