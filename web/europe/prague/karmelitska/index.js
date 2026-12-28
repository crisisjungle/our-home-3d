import * as T from 'three'
import {masonry} from '../vitus/mesh.js'
import {trimTips} from './stone.js'
import alignment from './tram.json'
import {tram,tramBlocked} from './tram.js'
import {slopes} from './tiles.js'
import {walnut} from './walnut.js'
import {grapes} from './grapes.js'
import {cubist} from './cubist.js'
import {streetReturns} from './returns.js'
import {paving} from './paving.js'
import {furniture,karmelitskaBlocked as postBlocked} from './posts.js'
import {southFacades,pierBlocked,karmelitskaWalk as southWalk} from './arcades.js'
import {islandWalk} from './island.js'
import {keyFacade,keyWalk,keyBlocked} from './oriel.js'
import innMap from './inn.webp'
import arcadeMap from './arcades.webp'
import portico from '../mala/portico.webp'
import floor from './passage.json'
import details from './details.webp'
import tiles from '../roofline/bobrovka.webp'
export const karmelitskaWalk=(x,z,walk)=>islandWalk(x,z,walk)??southWalk(x,z,walk)??keyWalk(x,z,walk)
// V10, V72 and V157 see a clear track. Keep the dated T3 in V28,
// and for the crossing tram in V134. Wires, cobbles and rails stay put.
const tramPresent=ref=>ref!=='crown72'&&ref!=='crown10'&&ref!=='crown157'
export const karmelitskaBlocked=(x,z,ref)=>(tramPresent(ref)&&tramBlocked(x,z))||postBlocked(x,z)||pierBlocked(x,z)||keyBlocked(x,z)

export function arcadeFloor(group,map){
  const geometry=new T.BufferGeometry()
  const pos=floor.flat(),uv=floor.flatMap(([x,,z])=>[(x+566)/1.237,(z+131)/2.446])
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
  geometry.setIndex(floor.map((_,i)=>i))
  trimTips(geometry)
  geometry.computeVertexNormals()
  const material=new T.MeshLambertMaterial({map,color:0x99928b,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-.56,polygonOffsetUnits:-6})
  material.addEventListener('dispose',()=>map.dispose())
  const stones=new T.Mesh(geometry,material)
  stones.name='Karmelitská · Podloubí'
  stones.receiveShadow=true
  group.add(stones)
}

const cache=new WeakMap()
function lit(mat,key,night,plateLight){
  mat.customProgramCacheKey=()=>('karmelitska:'+key)
  mat.onBeforeCompile=shader=>{
    shader.uniforms.uKarmelitska=night
    shader.uniforms.plateLight=plateLight
    const varying='varying vec3 vKarmelitska;\n'
    shader.vertexShader=varying+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvKarmelitska=position;')
    shader.fragmentShader=varying+'uniform float uKarmelitska;uniform vec4 plateLight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec3 p=vKarmelitska;
      float west=1.-smoothstep(-557.,-553.,p.x);
      float reach=dot(p.xz+vec2(564.698,94.327),vec2(.2152,-.9766));
      float grade=10.851+.034*reach;
      float toe=smoothstep(.037,1.16,p.y-grade);
      float pier=1.-smoothstep(.05,.605,abs(reach));
      float elevation=mix(.61,1.,smoothstep(12.15,25.,p.y));
      float shade=mix(.61,.96,west)*mix(.57,1.,toe)*elevation;
      float under=mix(.83,1.,smoothstep(.035,.78,abs(p.y-24.44)));
      float gate=step(-11.44,reach)*step(reach,0.)*west;
      shade*=under*(1.-.23*pier);
      shade=mix(shade,shade*1.155,gate);
      vec3 day=.604*outgoingLight+.429*diffuseColor.rgb;
      vec3 late=.62*outgoingLight+vec3(.126,.093,.068)*diffuseColor.rgb;
      ${key==='plaster'||key==='image'? `
        vec3 grain=fract(p*.6693);
        float noise=fract(dot(grain,vec3(2.414,-2.23,1.823)));
        float textureGrain=.982+.036*noise;
        if(p.x > -546.36 && p.z < -98.88)shade=.744+.226*smoothstep(11.4,25.,p.y);
        day*=shade*textureGrain;
        if(plateLight.x==6.)day*=mix(.632,1.068,smoothstep(-1.,6.,p.y-21.))*plateLight.y+(1.-plateLight.y);
        late*=mix(.49,1.,shade);
      `:''}
      ${key==='arcade'||key==='inn'?'day*=.81+.185*smoothstep(15.,26.,p.y);':''}
      ${key==='tram'||key==='tramArt'?`
        vec2 v=vec2(${alignment.forward.join(',')});
        vec2 offset=p.xz-vec2(${alignment.origin[0]},${alignment.origin[2]});
        float t=dot(offset,v);
        float d=dot(offset,vec2(-v.y,v.x));
        float h=p.y-(${alignment.origin[1]}+t*(${alignment.grade}));
        float shadow=mix(.366,1.,smoothstep(.18,1.13,h));
        float side=smoothstep(.613,1.196,abs(d));
        float bend=1.-.16*side*(1.-smoothstep(2.55,3.15,h));
        vec3 paint=vec3(.992,.976,.938)*bend*shadow;
        float glass=smoothstep(1.69,1.75,h)*(1.-smoothstep(2.62,2.707,h));
        day*=paint*mix(.949,1.134,glass);
        late*=paint;
        ${key==='tramArt'?'late+=vec3(.09,.077,.058)*diffuseColor.rgb*glass;':''}
      `:''}
      ${key==='dial'?'late+=vec3(.82,.63,.43)*diffuseColor.rgb;':''}
      outgoingLight=mix(day,late,uKarmelitska);
      #include <opaque_fragment>`)
  }
}
export function maskKarmelitska(meshes,header){
  const materials=Object.fromEntries(['plaster','clay','image','dial','arcade','inn','innFloor','tram','tramArt'].map(k=>[k,new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})]))
  const penumbra=new T.MeshBasicMaterial({transparent:true,opacity:.813,depthWrite:false,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:-1.5,polygonOffsetUnits:-16,color:0x131112})
  penumbra.onBeforeCompile=shader=>{
    shader.vertexShader='#define USE_UV\n'+shader.vertexShader
    shader.fragmentShader='#define USE_UV\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
      vec2 edge=abs(.5-vUv)*2.;
      float shadow=(1.-smoothstep(.846,1.,edge.x))*(1.-smoothstep(.65,1.,edge.y));
      diffuseColor.a*=shadow;
      #include <opaque_fragment>`)
  }
  materials.tramShadow=penumbra
  const {group,counts,survey}=slopes(meshes,header,materials)
  group.name='Karmelitská · Tržiště'
  group.userData.elevations=counts
  cache.set(header,{group,materials})
  return survey
}
export function facades(group,materials,query){
  const b=masonry(group,materials)
  walnut(b)
  grapes(b)
  cubist(b)
  streetReturns(b)
  furniture(b,query)
  southFacades(b,query)
  keyFacade(b)
  tram(b,query)
  b.finish()
  for(const mesh of group.children){
    trimTips(mesh.geometry)
    mesh.castShadow=mesh.receiveShadow=mesh.material!==materials.tramShadow
    mesh.name=mesh.name.replace('Vitus','Karmelitská')
  }
}
export async function karmelitska(parent,meshes,header,state,query){
  const {group,materials}=cache.get(header)
  const loader=new T.TextureLoader()
  const [clay,image,arcade,under,inn]=await Promise.all([tiles,details,arcadeMap,portico,innMap].map(url=>loader.loadAsync(url)))
  for(const map of [clay,image,arcade,under,inn]){
    map.colorSpace=T.SRGBColorSpace
    map.flipY=false
    map.anisotropy=12
  }
  clay.wrapS=clay.wrapT=T.RepeatWrapping
  under.wrapS=under.wrapT=T.RepeatWrapping
  materials.innFloor.map=under
  materials.inn.map=inn
  materials.arcade.map=arcade
  materials.clay.map=clay
  materials.image.map=materials.dial.map=materials.tramArt.map=image
  for(const [k,material]of Object.entries(materials)){
    if(k!=='tramShadow')lit(material,k,state.night,state.plateLight)
    if(k==='clay'||k==='image'||k==='arcade'||k==='inn')material.addEventListener('dispose',()=>material.map.dispose())
  }
  facades(group,materials,query)
  arcadeFloor(group,under)
  await paving(group,state)
  parent.add(group)
  const coach=group.children.filter(m=>m.material===materials.tram||
    m.material===materials.tramArt||m.material===materials.tramShadow)
  return ref=>{
    const visible=tramPresent(ref)
    for(const m of coach)m.visible=visible
  }
}
