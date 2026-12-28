// Old Town Hall tower, east chapel and north return of the red wing.
// Survey suppression has to run before survey() materialises its index.
import * as T from 'three'
import {masonry} from '../vitus/mesh.js'
import {eveningUv} from './night.js'
import {id} from './frame.js'
import {gallery} from './gallery.js'
import {crown} from './crown.js'
import {tower} from './tower.js'
import {chapel} from './chapel.js'
import stoneImage from './plates.webp'
import slateImage from './slate.webp'
export {maskOldHall} from './mask.js'

const paint={
  photo:0xffffff,slate:0xffffff,sand:0xbb9d78,limestone:0x8d785e,bronze:0x585e52,
  shadow:0x322e28,gold:0xdfae52,iron:0x45443c,rim:0x535952,
}
function finish(key,night,map){
  const m=new T.MeshLambertMaterial({color:paint[key],map,side:T.DoubleSide,vertexColors:true})
  const plate=key==='photo',foil=key==='gold',slate=key==='slate',rim=key==='rim'
  m.name='Staroměstská radnice · '+key
  m.customProgramCacheKey=()=> 'oldHall/1/'+(foil?'finial':plate?'photo':slate?'roof':rim?'hood':'stone')
  m.onBeforeCompile=shader=>{
    shader.uniforms.hallNight=night
    shader.vertexShader='varying float hallHeight;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nhallHeight=position.y;')
    shader.fragmentShader='uniform float hallNight; varying float hallHeight;\n'+shader.fragmentShader
    if(plate){
      shader.vertexShader='attribute vec3 evening; varying vec3 nightUv;\n'+shader.vertexShader.replace('hallHeight=position.y;', 'hallHeight=position.y;nightUv=evening;')
      shader.fragmentShader='varying vec3 nightUv;\n'+shader.fragmentShader
    }
    const fill=plate?'.49':slate?'.23':'.34'
    const nightGain=foil?'1.99':slate?'.133':rim?'4.71':'1.31'
    const local=plate?`
      if(hallNight>.001 && nightUv.z>.001) {
        vec3 recorded=texture2D(map,nightUv.xy).rgb;
        twilight=mix(twilight,recorded,nightUv.z);
      }
    `:foil?`
      twilight*=.196+1.04*pow(abs(dot(normal,normalize(vec3(-.38,.52,.78)))),4.);
    `:''

    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
      float shaft=smoothstep(23.5,29.,hallHeight);
      float balcony=smoothstep(46.2,50.,hallHeight);
      vec3 shade=diffuseColor.rgb*vec3(.891,.636,.391)*(.84+.19*shaft-.14*balcony);
      vec3 twilight=shade*${nightGain}+.27*outgoingLight;
      ${local}
      outgoingLight=mix(.72*outgoingLight+${fill}*diffuseColor.rgb,twilight,hallNight);
      #include <opaque_fragment>`)
  }
  return m
}
export async function oldHall(parent,meshes,header,state){
  const loader=new T.TextureLoader()
  const [photo,slate]=await Promise.all([stoneImage,slateImage].map(url=>loader.loadAsync(url)))
  for(const map of [photo,slate]){
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=12
  }
  slate.wrapS=slate.wrapT=T.RepeatWrapping
  const group=new T.Group(),night={value:state.night.value}
  group.name='Praha · Staroměstská radnice · '+id
  const materials={}
  for(const key in paint)materials[key]=finish(key,night,key==='photo'?photo:key==='slate'?slate:null)
  const b=masonry(group,materials)
  const owner=header.features.findIndex(f=>f[0]===id)
  tower(b,meshes,owner)
  gallery(b)
  crown(b)
  chapel(b,meshes,owner)
  b.finish()
  for(const mesh of group.children){
    if(mesh.material===materials.photo)eveningUv(mesh.geometry)
    mesh.name=mesh.material.name
    mesh.userData.municipalId=id
    mesh.castShadow=true
    mesh.receiveShadow=true
  }
  parent.add(group)
  return {
    group,
    update(n){night.value=n},
    dispose(){
      parent.remove(group)
      for(const mesh of group.children)mesh.geometry.dispose()
      for(const material of Object.values(materials))material.dispose()
      photo.dispose()
      slate.dispose()
    },
  }
}
