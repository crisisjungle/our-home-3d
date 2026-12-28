// Mostecká 46/18 and its six neighbours. Keep the 46/18 tile sample
// on the original four slopes. The convex tiles have their own source.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {detailMap,gable,unifyGable} from './faces.js'
import {backCourt} from './eaves.js'
import {stove,hearthMap,loftMap,courses,summerLight} from './stove.js'
import {forefield,foreMap,foreLight,saffron,summer} from './forefield.js'
import {corner,cornerMap,finishCorner} from './corner.js'
import {courts} from './courts.js'
import strip from './courts.webp'
import roll from './roll.webp'
import {masonry} from '../vitus/mesh.js'
import {roofPlanes,seams,joinClay} from './slopes.js'
import {glazing,windows} from './windows.js'
import {pots,stacks} from './stacks.js'
import tiles from './bobrovka.webp'
import mosaic from './moss.webp'
import surveyMap from './shed.webp'

const ID='77503'

// The camera and survey picker see the same roof attachments as the
// renderer. Keep IPR ownership in both the original and transferred city.
export function attachment(group,header){
  const nv=group.children.reduce((s,m)=>s+m.geometry.attributes.position.count,0)
  const ni=group.children.reduce((s,m)=>s+m.geometry.index.count,0)
  const indices=new Uint32Array(ni),position=new Float32Array(3*nv)
  const owners=new Uint16Array(ni/3)
  let v=0,i=0,parasol
  for(const mesh of group.children){
    const {geometry:g,userData}=mesh
    if(userData.parasol)parasol={mesh,start:i,ends:userData.parasol}
    const id=header.features.findIndex(f=>f[0]===userData.municipalId)
    owners.fill(id,i/3,(i+g.index.count)/3)
    position.set(g.attributes.position.array,3*v)
    for(const j of g.index.array)indices[i++]=j+v
    v+=g.attributes.position.count
  }
  const geometry=new T.BufferGeometry()
  geometry.userData.attachment=true
  geometry.setIndex(new T.BufferAttribute(indices,1))
  const survey={geometry,position,indices,owners}
  if(parasol){
    const off=new Uint8Array(owners.length)
    const {mesh,start,ends:[a,b]}=parasol
    const end=mesh.geometry.index.count
    let active=null
    survey.inactive=off
    survey.setSummer=open=>{
      if(open===active)return
      active=open
      mesh.geometry.setDrawRange(open?a:0,open?end-a:b)
      off.fill(Number(open),start/3,(start+a)/3)
      off.fill(Number(!open),(start+b)/3,(start+end)/3)
    }
    survey.setSummer(false)
  }
  return survey
}

// The two street-facing blocks at 276/17 and 277/15 have visibly
// convex tiles. 2023 overhead sections give 49–50 ribs over 512
// samples at 43 px per horizontal metre. V29 supplies the relief.
// Use a second UV set so the IPR colour and the surveyed hatches survive.
function courseCoordinates(m){
  const {position,normal}=m.geometry.attributes
  const data=new Float32Array(position.count*3)
  const wing=m.userData.municipalId==='77974'
  if(wing||m.userData.municipalId==='78053'){
    const angle=wing?.171:.26,c=Math.cos(angle),s=Math.sin(angle)
    for(let i=0;i<position.count;i++){
      const x=position.getX(i),z=position.getZ(i)
      if(normal.getX(i)<.53||normal.getY(i)<.48||z> -78)continue
      const run=(x+445)*c+(z+100)*s
      const y=position.getY(i)-26
      const pitch=wing?.815:.68
      data.set([((x+445)*s-(z+100)*c)/(30*.242),
        (run*Math.cos(pitch)-y*Math.sin(pitch))/(8*.329),1],i*3)
    }
  }
  m.geometry.setAttribute('roofCourse',new T.BufferAttribute(data,3))
}

// Sky and specular response measured separately on the east and the
// sunlit cross slopes. Keep the actual shadow attenuation in the red
// channel. It separates skylight from the grazing clay highlights.
function towerFilm(name){
  if(name==='loft'||name==='hearth'||name==='fore')return ''
  if(name==='clay')return `
    vec3 slope=inverseTransformDirection(normal,viewMatrix);
    float beam=clamp(reflectedLight.directDiffuse.r/max(.027,diffuseColor.r),0.,1.);
    float east=smoothstep(.18,.49,slope.x);
    float shine=beam*mix(1.,.29,east);
    vec3 diffuse=outgoingLight;
    float tileBounce=.59+.41*smoothstep(.049,.33,diffuseColor.r);
    float grain=clamp(diffuseColor.r*2.8,.13,1.65);
    vec3 response=diffuse*vec3(1.051,1.27,1.29)+tileBounce*vec3(.016,.0235,.019);
    response+=shine*grain*vec3(.41,.267,.218);
    outgoingLight=mix(outgoingLight,response,april);`
  if(name==='photo')return `
    float tile=smoothstep(.083,.23,diffuseColor.r-diffuseColor.g);
    outgoingLight*=mix(vec3(1.),vec3(.394,.356,.601),april*tile);`
  if(name==='trim')return `
    float neutral=smoothstep(.23,.7,diffuseColor.g);
    outgoingLight*=mix(vec3(1.),vec3(1.079,1.329,1.595),april*neutral);`
  if(name==='detail')return 'outgoingLight*=1.-april*.16;'
  return 'outgoingLight*=1.+april*.28;'
}

export function roofline(meshes,header){
  const owner=header.features.findIndex(f=>f[0]===ID)
  if(owner<0)throw Error('Missing IPR building '+ID)
  const group=new T.Group()
  group.name='Mostecká 46/18 · Praha'
  const common={vertexColors:true,side:T.DoubleSide}
  const materials={
    clay:new T.MeshLambertMaterial(common),
    hearth:new T.MeshLambertMaterial(common),
    fore:new T.MeshLambertMaterial(common),
    loft:new T.MeshLambertMaterial(common),
    trim:new T.MeshLambertMaterial(common),
    photo:new T.MeshLambertMaterial(common),
    detail:new T.MeshLambertMaterial(common),
    glass:new T.MeshPhongMaterial({...common,color:0x78969f,specular:0x8a9292,shininess:34})
  }
  const B=masonry(group,materials)
  const panels=roofPlanes(meshes,owner,B)
  seams(B,panels)
  glazing(B,panels)
  pots(B,panels)
  gable(B)
  const openings=backCourt(B)
  B.finish()
  for(const child of group.children){
    if(child.material===materials.clay)joinClay(child)
    if(child.material===materials.detail)unifyGable(child)
    child.name=child.name.replace('Vitus · ','Mostecká 46/18 · ')
    child.castShadow=child.receiveShadow=true
    child.userData.municipalId=ID
  }
  const neighbours=courts(group,meshes,header,materials)
  const terrace=corner(group,meshes,header,materials)
  const outlet=stove(group,meshes,header,materials)
  const frontPair=forefield(group,meshes,header,materials)
  const survey=attachment(group,header)
  // Keep the neighbouring parcels in the survey, but share their draw calls.
  for(const key of ['photo','trim','detail','hearth','fore']){
    const parts=group.children.filter(m=>m.material===materials[key])
    if(key==='photo')parts.forEach(courseCoordinates)
    const joined=mergeGeometries(parts.map(m=>m.geometry))
    const mesh=new T.Mesh(joined,materials[key])
    mesh.castShadow=mesh.receiveShadow=true
    mesh.name='Mostecká · '+key
    for(const part of parts){
      group.remove(part)
      part.geometry.dispose()
    }
    group.add(mesh)
  }
  group.userData.roofline={id:ID,neighbours,openings,terrace,outlet,frontPair,panels:panels.count,old:panels.old,joints:panels.joints,
    windows:windows.length,chimneys:stacks.length,flues:stacks.reduce((s,x)=>s+x[7],0),
    triangles:survey.indices.length/3,vertices:survey.position.length/3}
  let course,chart,july,moss
  async function add(parent,state){
    // Match the sky fill of the existing Prague survey shader. The blue
    // reflection on the roof light follows dusk. No illuminated interiors
    // are inferred from the daylight pictures.
    for(const key of ['photo','detail','clay','glass','trim','hearth','loft','fore']){
      const fade=key==='photo'?.47:key==='clay'?.25:key==='trim'?.17:.36
      const material=materials[key]
      material.customProgramCacheKey=()=> 'mostecka-roof-'+key
      material.onBeforeCompile=shader=>{
        shader.uniforms.courtPlate=state?.plateLight??{value:new T.Vector4()}
        shader.uniforms.skyLevel=state?.night??{value:0}
        if(key==='fore'){
          shader.uniforms.summerMap={value:july}
          shader.uniforms.roofSurvey={value:chart}
          shader.fragmentShader='uniform sampler2D summerMap;uniform sampler2D roofSurvey;\n'+shader.fragmentShader.replace('#include <map_fragment>',foreMap)
        }
        if(key==='hearth'){
          shader.uniforms.roofSurvey={value:chart}
          shader.uniforms.moss={value:moss}
          shader.fragmentShader='uniform sampler2D moss;uniform sampler2D roofSurvey;\n'+shader.fragmentShader.replace('#include <map_fragment>',courses)
        }
        if(key==='photo'){
          shader.uniforms.ridgeRelief={value:course}
          shader.vertexShader='attribute vec3 roofCourse; varying vec3 vCourse;\n'+shader.vertexShader.replace(
            '#include <begin_vertex>','#include <begin_vertex>\n vCourse=roofCourse;')
          shader.fragmentShader='uniform sampler2D ridgeRelief; varying vec3 vCourse;\n'+shader.fragmentShader.replace(
            '#include <map_fragment>',`
              #include <map_fragment>
              float relief=texture2D(ridgeRelief,vCourse.xy).r;
              float ceramic=smoothstep(.045,.26,diffuseColor.r-diffuseColor.b);
              float bias=clamp(1.+(relief-.502)*2.,.4,1.8);
              diffuseColor.rgb*=mix(vec3(1.),vec3(1.07,.78,.75)*bias,ceramic*vCourse.z);
            `)
        }
        shader.fragmentShader='uniform float skyLevel;uniform vec4 courtPlate;\n'+shader.fragmentShader.replace('#include <opaque_fragment>',`
          vec3 skyTint=mix(vec3(1.14,1.08,1.035),vec3(.045,.069,.132),skyLevel);
          outgoingLight=mix(outgoingLight,diffuseColor.rgb*skyTint,${fade.toFixed(3)});
          if(courtPlate.x==8.){
            float april=courtPlate.y;
            ${towerFilm(key)}
          }
          ${key==='fore'?foreLight:summerLight(key)}
          #include <opaque_fragment>
        `)
      }
    }
    const loader=new T.TextureLoader()
    const [map,sheet,details,relief,terraceMap,stacksTexture,attic,observation,v0,l20,lens]=await Promise.all([tiles,strip,detailMap,roll,cornerMap,hearthMap,loftMap,surveyMap,saffron,summer,mosaic].map(url=>loader.loadAsync(url)))
    moss=lens
    moss.flipY=false
    moss.anisotropy=12
    moss.colorSpace=T.SRGBColorSpace
    july=l20
    july.flipY=false
    july.anisotropy=12
    july.colorSpace=T.SRGBColorSpace
    chart=observation
    chart.flipY=false
    chart.anisotropy=12
    chart.colorSpace=T.SRGBColorSpace
    for(const [key,im]of [['hearth',stacksTexture],['loft',attic],['fore',v0]]){
      im.colorSpace=T.SRGBColorSpace
      im.flipY=false
      im.anisotropy=12
      materials[key].map=im
    }
    finishCorner(materials,terraceMap,state)
    course=relief
    course.flipY=false
    course.wrapS=course.wrapT=T.RepeatWrapping
    course.anisotropy=12
    details.colorSpace=T.SRGBColorSpace
    details.flipY=false
    details.anisotropy=8
    materials.detail.map=details
    sheet.colorSpace=T.SRGBColorSpace
    sheet.flipY=false
    sheet.anisotropy=8
    materials.photo.map=sheet
    map.colorSpace=T.SRGBColorSpace
    map.flipY=false
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.anisotropy=12
    materials.clay.map=map
    parent.add(group)
  }
  function dispose(){
    survey.geometry.dispose()
    materials.clay.map?.dispose()
    materials.photo.map?.dispose()
    materials.detail.map?.dispose()
    materials.terrace.map?.dispose()
    materials.hearth.map?.dispose()
    materials.loft.map?.dispose()
    materials.fore.map?.dispose()
    moss?.dispose()
    july?.dispose()
    course?.dispose()
    chart?.dispose()
  }
  return {group,survey,add,dispose}
}
