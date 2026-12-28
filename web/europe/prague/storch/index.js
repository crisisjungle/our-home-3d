import {roofs,pattern} from './roofs.js'
import pitches from './pitches.webp'
import tileStrip from './courses.webp'
import {terrace} from './terrace.js'
import {pavement,stone} from './pavement.js'
import streetSheet from './pavement.webp'
import {sixt} from './sixt.js'
import * as T from 'three'
import {masonry} from '../vitus/mesh.js'
import {maskStorch} from './mask.js'
import {fronts} from './fronts.js'
import {ids} from './frame.js'
import plateUrl from './fronts.webp'
export {maskStorch} from './mask.js'

function finish(key,map,night){
  const m=new T.MeshLambertMaterial({map,color:key==='iron'?0x313132:0xffffff,vertexColors:true,side:T.DoubleSide})
  m.name='Staroměstské náměstí · '+key
  m.customProgramCacheKey=()=> 'storch/front/1/'+key
  m.onBeforeCompile=shader=>{
    shader.uniforms.rowNight=night
    shader.fragmentShader='uniform float rowNight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',[
      'vec3 dusk=diffuseColor.rgb*vec3(.322,.215,.139)+.39*outgoingLight;',
      'outgoingLight=mix(.67*outgoingLight+.59*diffuseColor.rgb,dusk,rowNight);',
      '#include <opaque_fragment>'].join('\n'))
  }
  return m
}
export async function storch(parent,meshes,header,state,query){
  const deck=maskStorch(meshes,header)
  const loader=new T.TextureLoader()
  const [map,pitch,tiles,street]=await Promise.all([plateUrl,pitches,tileStrip,streetSheet].map(url=>loader.loadAsync(url)))
  pitch.flipY=street.flipY=tiles.flipY=false
  pitch.colorSpace=T.SRGBColorSpace
  pitch.anisotropy=street.anisotropy=tiles.anisotropy=12
  tiles.wrapS=tiles.wrapT=T.RepeatWrapping
  map.colorSpace=T.SRGBColorSpace
  map.anisotropy=12
  const night={value:state.night.value}
  const materials={street:stone(street,night),front:finish('front',map,night),work:finish('work',null,night),iron:finish('iron',null,night),
    clay:finish('clay',tiles,night),pitch:finish('pitch',pitch,night)}
  pattern(materials.pitch,tiles)
  const group=new T.Group(),b=masonry(group,materials)
  group.name='Praha · Staroměstské náměstí 552–548'
  group.userData={municipalIds:ids,pitches:deck.pitches,relief:deck.relief,walls:deck.walls,cafe:deck.cafe}
  fronts(b,query.walk)
  sixt(b,query.walk)
  const roll=roofs(b,deck)
  pavement(b,meshes.terrain)
  group.userData.terrace=terrace(b,query.walk)
  b.finish()
  for(const mesh of group.children){
    if(mesh.material===materials.pitch)mesh.geometry.setAttribute('pitchUV',roll)
    mesh.name=mesh.material.name
    mesh.castShadow=mesh.material!==materials.street
    mesh.receiveShadow=true
  }
  parent.add(group)
  return{group,update(n){night.value=n},dispose(){
    parent.remove(group)
    for(const m of group.children)m.geometry.dispose()
    for(const m of Object.values(materials))m.dispose()
    map.dispose()
    pitch.dispose()
    tiles.dispose()
    street.dispose()
  }}
}

export {storchObstacle} from './terrace.js'
