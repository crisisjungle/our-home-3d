import * as T from 'three'
import {masonry} from '../vitus/mesh.js'
import {images} from './images.js'
import {figures} from './figures.js'
import {maskRoofJoints} from './mansard.js'
import {rooftop,replaceBlocks} from './roof.js'
import {maskOldWalls,maskOldBase,maskOldJoint} from './mapping.js'
import {wallFaces} from './walls.js'
import {entrances} from './entrance.js'

const ID='78900'
const porous=['sandstone','stoneShade','cream','plaster','granite']
const stone={
  sandstone:0x795f49, stoneShade:0x594433, plaster:0xbd9c84,
  cream:0xe1cfb8, metal:0x403d38, granite:0x645a4d,
  zinc:0x6c726e, sash:0xeee7d9, tileEnd:0x8d4833, wood:0x42241c, bronze:0x251b1b,
}

function surface(night,key,paint){
  const photo=paint===undefined,porosity=porous.includes(key)
  const material=new T.MeshLambertMaterial({
    color:paint??0xffffff,vertexColors:true,side:T.DoubleSide,
    flatShading:photo&&key!=='figures'&&key!=='ornament',
  })
  material.customProgramCacheKey=()=>photo?'kinsky-photo-v1':porosity?'kinsky-grain-v1':'kinsky-stone-v1'
  material.onBeforeCompile=shader=>{
    shader.uniforms.kinNight=night
    if(porosity){
      shader.vertexShader=shader.vertexShader.replace('#include <uv_vertex>',`
        #include <uv_vertex>
        vec2 uAlong=abs(normal.x)>abs(normal.z)?position.zy:position.xy;
        if(abs(normal.y)>.71)uAlong=position.xz;
        vMapUv=uAlong*vec2(.918,.653);
      `)
    }
    shader.fragmentShader='uniform float kinNight;\n'+shader.fragmentShader
    if(photo)shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','diffuseColor.rgb*=vColor.r;')
    // The public NGP evening view and K158 both show a warm upper order.
    // The upper windows reflect the blue twilight, the statues remain
    // dark, and the underside of the balcony has much less spill.
    const light=photo?`
      float pane=clamp(vColor.g,0.,1.);
      vec3 glow=vec3(.12,.108,.128)+vec3(1.11,.679,.345)*vColor.b;
      vec3 cold=vec3(.192,.32,.50);
      vec3 evening=diffuseColor.rgb*mix(glow,cold,pane);
      evening+=pane*vec3(.023,.048,.087);
      outgoingLight=mix(.688*outgoingLight+.406*diffuseColor.rgb,evening+.406*outgoingLight,kinNight);`
      :`
      vec3 evening=diffuseColor.rgb*vec3(.643,.436,.287);
      outgoingLight=mix(.694*outgoingLight+.349*diffuseColor.rgb,evening+.42*outgoingLight,kinNight);`
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',light+'\n#include <opaque_fragment>')
  }
  return material
}

// The query sees one indexed attachment, irrespective of the number of
// images. It shares the original ID, date and suppression state. Only the
// roof work enters the height query; rails must not close a street.
function attachment(group,owner){
  const nv=group.children.reduce((s,m)=>s+m.geometry.attributes.position.count,0)
  const ni=group.children.reduce((s,m)=>s+m.geometry.index.count,0)
  const indices=new Uint32Array(ni),position=new Float32Array(3*nv)
  let v=0,i=0
  for(const mesh of group.children){
    const g=mesh.geometry
    position.set(g.attributes.position.array,3*v)
    for(const j of g.index.array)indices[i++]=j+v
    v+=g.attributes.position.count
  }
  const geometry=new T.BufferGeometry()
  geometry.userData.attachment=true
  geometry.setIndex(new T.BufferAttribute(indices,1))
  return {geometry,position,indices,owners:new Uint16Array(ni/3).fill(owner)}
}

export function kinsky(meshes,header){
  const owner=header.features.findIndex(f=>f[0]===ID)
  if(owner<0)throw Error('Missing Prague IPR feature '+ID)
  const group=new T.Group(),loader=new T.TextureLoader(),night={value:0}
  group.name='Praha · Kinský Palace · '+ID
  const materials={}
  for(const [key,paint] of Object.entries(stone))materials[key]=surface(night,key,paint)
  const loaded=Object.entries(images).map(async ([key,uri])=>{
    const m=key==='stone'?null:(materials[key]=surface(night,key))
    const map=await loader.loadAsync(uri)
    map.colorSpace=key==='stone'?T.NoColorSpace:T.SRGBColorSpace
    map.anisotropy=key==='tiles'||key==='court'?12:8
    if(['tiles','court','foot','stone'].includes(key))map.wrapS=map.wrapT=T.RepeatWrapping
    if(m)m.map=map
    else for(const name of porous){
      materials[name].map=map
      materials[name].color.multiplyScalar(1.213)
    }
    return map
  })
  const wallCount=maskOldWalls(meshes.wall3,owner)
  const replaced=replaceBlocks(meshes.surveyRelief,owner)
  const b=masonry(group,materials)
  const {facets,rear,court}=rooftop(b,meshes.roofs,owner)
  maskRoofJoints(meshes.wall2,owner)
  maskOldBase(meshes.roofs,owner)
  maskOldJoint(meshes.wall2,owner)
  b.finish()
  const roofCover=group.children.find(m=>m.material===materials.tiles)
  figures(group,materials.figures)
  const survey=attachment(group,owner)
  const shell=new Set([roofCover])
  let maps=[]
  async function add(parent,query,state){
    wallFaces(b,query.ground)
    const portals=entrances(b,query.ground)
    b.finish()
    for(const mesh of group.children){
      if(mesh.name.startsWith('Vitus · '))mesh.name=mesh.name.replace('Vitus · ','Kinský · ')
      if(['west','south','north','court'].some(key=>materials[key]===mesh.material))shell.add(mesh)
      mesh.castShadow=mesh.receiveShadow=true
      mesh.userData.municipalId=ID
    }
    maps=await Promise.all(loaded)
    parent.add(group)
    group.userData.kinsky={id:ID,replaced,facets,rear,court,wallCount,roofTriangles:survey.indices.length/3,
      triangles:group.children.reduce((s,m)=>s+m.geometry.index.count/3,0),...portals}
    const suppressed=query.suppressed[owner]
    return function update(value,camera){
      night.value=value
      const range=560*Math.max(1,(camera?.projectionMatrix?.elements?.[5]||1)/1.9)
      group.visible=!suppressed||state.original.value
      // Surveyed walls and roof remain visible beyond the relief range.
      const near=!camera||Math.hypot(camera.position.x-721,camera.position.z+159)<range
      for(const mesh of group.children)mesh.visible=near||shell.has(mesh)
    }
  }
  function dispose(){
    survey.geometry.dispose()
    for(const map of maps)map.dispose()
  }
  return {survey,add,dispose}
}
