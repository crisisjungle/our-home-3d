import * as T from 'three'
import {masonry} from '../vitus/mesh.js'
import {maskHill} from './mask.js'
import {roofs} from './roof.js'
import {south} from './south.js'
import {garden,gravel} from './garden.js'
import {crownMaterial} from './crown.js'
import gardenMap from './gravel.webp'
export {hillObstacle} from './garden.js'
import {palace} from './palace.js'
import plates from './panels.webp'
import pantiles from './clay.webp'
import {loadPhotos} from '../materials.js'

export {maskHill} from './mask.js'
// Warm wall illumination in frame 18 of 27452. Separate the west
// corner and the long wall below the cathedral. The broad dark band is
// at the bend and the bell-tower silhouette. No extra light on roofs.
const evening=[
  'vec3 base=diffuseColor.rgb;',
  'vec3 dusk=base*vec3(.058,.042,.037)+.32*outgoingLight;',
  'if(palaceNight>.001){',
  '  vec2 p=hillPoint.xz;',
  '  float sunward=1.-smoothstep(.22,.83,abs(inverseTransformDirection(normal,viewMatrix).y));',
  '  float wall=smoothstep(58.1,69.5,hillPoint.y)*(1.-smoothstep(86.7,91.3,hillPoint.y))*sunward;',
  '  float wing=dot(p-vec2(-787.6,-356.95),vec2(.7625,-.6470));',
  '  float angle=dot(p-vec2(-709.4,-441.4),vec2(.9383,-.3459));',
  '  float s=.409+.491*exp(-.0076*(wing-5.4)*(wing-5.4));',
  '  s+=.182*exp(-.0022*(wing-47.)*(wing-47.));',
  '  float l=.84-.531*smoothstep(.02,.88,abs(inverseTransformDirection(normal,viewMatrix).x));',
  '  l*=.687+.426*smoothstep(7.,19.,angle);',
  '  float power=mix(s,l,smoothstep(-735.,-718.,p.x));',
  '  dusk+=wall*vec3(1.,.492,.138)*(base+.128*sqrt(base))*power;',
  '}'
].join('\n')
function material(key,map,state){
  const m=new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide})
  m.name='Pražský hrad · '+key
  const roof=['slate','old','return','shed','ocular'].includes(key)
  m.customProgramCacheKey=()=> 'hill/1/'+(roof?'roof':'wall')
  m.onBeforeCompile=shader=>{
    shader.uniforms.palaceNight=state.night
    shader.uniforms.bankLight=state.bank||{value:new T.Vector2()}
    shader.vertexShader='varying vec3 hillPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nhillPoint=(modelMatrix*vec4(position,1.)).xyz;')
    shader.fragmentShader='varying vec3 hillPoint; uniform float palaceNight; uniform vec2 bankLight;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',[
      roof?'vec3 dusk=diffuseColor.rgb*vec3(.047,.046,.049)+.37*outgoingLight;':
        evening,
      roof?'dusk*=1.-bankLight.x*.9;':`
      if(bankLight.x>0.){
        vec3 at=hillPoint;
        float amplitude=1.-smoothstep(87.8,92.15,at.y);
        float west=1.-smoothstep(-842.,-771.,at.x);
        float wash=.302+1.37*pow(.5+.5*cos(at.x*.237+at.z*.071),5.);
        float strip=1.-smoothstep(72.,92.4,at.y);
        float pier=1.-smoothstep(-769.,-703.,at.x);
        float pilasters=1.-.162*pow(abs(sin(1.29*at.x+.67*at.z)),6.);
        float light=smoothstep(63.,74.,at.y)*(1.-smoothstep(89.,92.1,at.y));
        float litEnd=1.-smoothstep(-833.,-792.,at.x);
        vec3 bright=dusk*(.93+west*.61)+vec3(1.,.54,.164)*(.32+west*.845)*strip*wash*diffuseColor.rgb;
        bright+=vec3(1.,.509,.134)*(.125+.438*west+.252*litEnd)*light*
          sqrt(diffuseColor.rgb)*pilasters*(.875-.271*pier);
        dusk=mix(dusk,mix(dusk*.141,bright,amplitude),bankLight.x);
      }`,
      'outgoingLight=mix(.652*outgoingLight+.524*diffuseColor.rgb,dusk,palaceNight);',
      '#include <opaque_fragment>'].join('\n'))
    // Keep the actual colour of the illuminated stone at a kilometre,
    // then allow the distant atmospheric fade over its full range.
    shader.fragmentShader=shader.fragmentShader.replace('#include <fog_fragment>',[
      'vec3 beforeFog=gl_FragColor.rgb;',
      '#include <fog_fragment>',
      'gl_FragColor.rgb=mix(gl_FragColor.rgb,beforeFog,.779*palaceNight*(1.-smoothstep(1200.,2060.,distance(hillPoint,cameraPosition))));'
    ].join('\n'))
  }
  return m
}
export async function hill(parent,meshes,header,state,query) {
  const {deck,owners,walls,attics}=maskHill(meshes,header)
  // The digital survey of the third courtyard already loaded all these
  // maps. Keep a single texture instance and its existing disposal owner.
  const reuse=key=>{
    const map=parent.getObjectByName('Vitus · court'+key)?.material?.map
    if(!map)throw Error('Load the royal courtyard first · '+key)
    return map
  }
  const maps={work:null,slate:reuse('Slate'),return:reuse('Tile'),ocular:reuse('Eye'),
    shed:reuse('Dormer'),wall:reuse('Plaster')}
  const {plate,old,field}=await loadPhotos({plate:plates,old:pantiles,field:gardenMap})
  plate.anisotropy=old.anisotropy=12
  old.wrapS=old.wrapT=T.RepeatWrapping
  maps.plate=plate
  maps.old=old
  const materials=Object.fromEntries(Object.entries(maps).map(([k,v])=>[k,material(k,v,state)]))
  for(const k of ['plate','old'])materials[k].addEventListener('dispose',()=>maps[k].dispose())
  const group=new T.Group()
  group.name='Praha · Pražský hrad · jižní průčelí'
  group.userData={walls,attics}
  for(const [i,owner]of owners.entries()){
    const id=header.features[owner][0],part=new T.Group(),b=masonry(part,materials)
    part.name=group.name+' · '+id
    part.userData=roofs(b,deck[i],i===1)
    if(!i){
      south(b)
      palace(b)
    }
    b.finish()
    for(const m of part.children){
      m.name=m.material.name+' · '+id
      m.castShadow=m.receiveShadow=true
      m.userData.municipalId=id
    }
    part.visible=!query.suppressed?.[owner]||state.original.value
    group.add(part)
  }
  const grounds=new T.Group()
  grounds.name='Praha · Zahrada Na Valech'
  const b=masonry(grounds,{work:materials.work,ground:gravel(field,state),leaves:crownMaterial(parent,state)})
  group.userData.garden=garden(b,meshes.terrain,query.walk)
  b.finish()
  for(const m of grounds.children){
    m.name=m.material.name+' · garden'
    m.castShadow=m.material===materials.work
    m.receiveShadow=true
  }
  group.add(grounds)
  parent.add(group)
  return group
}
