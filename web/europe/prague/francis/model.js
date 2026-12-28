import * as T from 'three'
import {masonry} from '../vitus/mesh.js'
import {images} from './images.js'
import {carvings} from './carvings.js'
import {facade} from './front.js'
import {coverElevation} from './wall.js'
import {dome,coverDome} from './dome.js'
import {steps,stepHeight} from './steps.js'

const ID='80666'
const finishes={iron:0x322d28,gold:0xca9f54,flashing:0x728d7f,seam:0x587a70,cream:0xf0d9bd,rose:0xefd0ad,coral:0xd28e6d,star:0xa4312c,
  sandstone:0xbaa084,doorIron:0x574b47,stud:0xbcaa83}
const repeat=new Set(['steps'])

function surface(key,night,color){
  const plate=color===undefined
  const m=new T.MeshLambertMaterial({color:color??0xffffff,vertexColors:true,
    flatShading:key!=='figures',side:T.DoubleSide})
  m.customProgramCacheKey=()=>plate?'francis-surface-v1':['cream','rose','coral','sandstone'].includes(key)?'francis-plaster-v1':'francis-metal-v1'
  m.onBeforeCompile=shader=>{
    shader.uniforms.francisNight=night
    shader.fragmentShader='uniform float francisNight;\n'+shader.fragmentShader
    if(plate){
      shader.fragmentShader=shader.fragmentShader
        .replace('#include <color_fragment>','diffuseColor.rgb*=vColor.r;')
        .replace('#include <opaque_fragment>',`
          vec3 warm=vec3(.09,.08,.112)+vec3(1.35,.851,.411)*vColor.b;
          vec3 reflected=vec3(.021,.038,.071)+.31*diffuseColor.rgb;
          vec3 lamp=mix(warm*diffuseColor.rgb,reflected,vColor.g);
          outgoingLight=mix(.69*outgoingLight+.375*diffuseColor.rgb,
            lamp+.43*outgoingLight,francisNight);
          #include <opaque_fragment>
        `)
    }else{
      const light=['cream','rose','coral','sandstone'].includes(key)?.832:.117
      shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 warm=diffuseColor.rgb*vec3(1.75,.92,.31)*${light};
        outgoingLight=mix(.71*outgoingLight+.306*diffuseColor.rgb,
          warm+.39*outgoingLight,francisNight);
        #include <opaque_fragment>
      `)
    }
  }
  return m
}

function attachment(group,owner){
  const nv=group.children.reduce((a,m)=>a+m.geometry.attributes.position.count,0)
  const ni=group.children.reduce((a,m)=>a+m.geometry.index.count,0)
  const position=new Float32Array(nv*3),indices=new Uint32Array(ni)
  const geometry=new T.BufferGeometry()
  let v=0,i=0
  for(const mesh of group.children){
    const g=mesh.geometry
    position.set(g.attributes.position.array,3*v)
    for(const j of g.index.array)indices[i++]=j+v
    v+=g.attributes.position.count
  }
  geometry.userData.attachment=true
  geometry.setIndex(new T.BufferAttribute(indices,1))
  return {geometry,position,indices,owners:new Uint16Array(ni/3).fill(owner)}
}

// Called after preparing the measured city meshes and before survey().
// Reuse the cadastral id for both versions of Prague. Only the low
// staircase must override the walking surface below the upper stories.
export function francis(meshes,header){
  const owner=header.features.findIndex(row=>row[0]===ID)
  if(owner<0)throw Error('Missing IPR building '+ID)
  const group=new T.Group(),night={value:0}
  group.name='Praha · Kostel sv. Františka z Assisi · '+ID
  const loader=new T.TextureLoader(),materials={}
  for(const [key,hex] of Object.entries(finishes))materials[key]=surface(key,night,hex)
  const loaded=Object.entries(images).map(async ([key,url])=>{
    const m=materials[key]=surface(key,night)
    const map=await loader.loadAsync(url)
    map.colorSpace=T.SRGBColorSpace
    if(repeat.has(key))map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=10
    m.map=map
    return map
  })
  const b=masonry(group,materials)
  const treads=steps(b)
  const masked=coverDome(meshes,owner)+coverElevation(meshes,owner,b)
  facade(b)
  dome(b)
  carvings(group,materials,b)
  b.finish()
  const survey=attachment(group,owner)
  let maps=[]
  let show=()=>true
  function walk(x,z){
    return show()?stepHeight(x,z):null
  }
  async function add(parent,query,state){
    const suppressed=query.suppressed[owner]
    show=()=>!suppressed||state.original.value
    maps=await Promise.all(loaded)
    for(const m of group.children){
      m.name=m.name.replace('Vitus · ','František · ')
      m.userData.municipalId=ID
      m.castShadow=m.receiveShadow=true
    }
    group.userData.francis={id:ID,treads,masked,triangles:group.children.reduce((s,m)=>s+m.geometry.index.count/3,0)}
    parent.add(group)
    return function update(value,camera){
      night.value=value
      group.visible=show()
    }
  }
  function dispose(){
    survey.geometry.dispose()
    for(const map of maps)map.dispose()
  }
  return {survey,add,walk,dispose}
}
