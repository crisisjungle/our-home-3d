// IPR Praha 2023. East towards Žižkov, south past the Vltava,
// northeast from Strahov and west towards the abbey. V38 and V43 share the same mesh.
// Keep individual triangle depths, city occlusion and a free skyline.
// The central streets, moving people and the foreground stay live.
import * as T from 'three'
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js'
import {decode} from '../survey.js'
import data from './sightlines.bin'
import eastline from './eastline.webp'
import southline from './southline.webp'
import northeast from './strahov.bin'
import strahov from './strahov.webp'
import abbey from './westline.bin'
import westline from './westline.webp'

export function plate({eye,right,down,front,rect,f}){
  const [x,y,w,h]=rect
  const row=(dir,start,size)=>dir.map((v,i)=>(f*v-start*front[i])/size)
  const matrix=new T.Matrix4().set(
    ...row(right,x,w),0,
    ...row(down,y,h),0,
    ...front,0,
    0,0,0,1)
  return matrix.multiply(new T.Matrix4().makeTranslation(...eye.map(a=>-a)))
}

function treatment(map,state,name){
  const longView=name==='strahov',west=name==='westline'
  const clip=west?'metre.x>-1279.97':
    `metre.x<1279.97 && ${longView?'abs(metre.y)':'metre.y'}<799.97`
  const mat=new T.MeshBasicMaterial({map,side:T.DoubleSide})
  mat.customProgramCacheKey=()=>west?'ipr2023-westline':longView?'ipr2023-strahov':'ipr2023-sightline'
  mat.onBeforeCompile=s=>{
    s.uniforms.sightMatrix=state.sightMatrix
    if(west)s.uniforms.bridgeLight=state.plateLight
    s.uniforms.lineNight=state.night
    s.uniforms.ridgeLight=state.ridgeLight
    s.vertexShader='varying vec3 coordinate; varying vec2 metre; uniform mat4 sightMatrix;\n'+
      s.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        coordinate=(sightMatrix*vec4(position,1.)).xyz;
        metre=position.xz;
      `)
    if(longView){
      // Only remap the depth channel of this distant sector. The common
      // 4.93 km clip cannot reach the ridge, which is over 8 km away.
      // The reciprocal blend is continuous and monotonic at 3500 m.
      // Keep clip X,Y,W, world positions and parallax at surveyed scale.
      s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
        #include <project_vertex>
        float distanceToHill=-mvPosition.z;
        if(distanceToHill>3500.){
          float inv=mix(1./3500.,1./distanceToHill,.35);
          gl_Position.z=gl_Position.w*(-projectionMatrix[2][2]+projectionMatrix[3][2]*inv);
        }
      `)
    }
    s.fragmentShader=`
      varying vec3 coordinate;
      varying vec2 metre;
      uniform vec3 ridgeLight;
      uniform float lineNight;
      ${west?'uniform vec4 bridgeLight;':''}
    `+s.fragmentShader.replace('#include <map_fragment>',`
      if(${clip})discard;
      vec2 chart=coordinate.xy/coordinate.z;
      if(abs(chart.x-.5)>.49 || chart.y<=.002 || chart.y>=.998)discard;
      vec3 c=texture2D(map,chart).rgb;
      // V29 looks into late afternoon light. The west-facing atlas is
      // a daylight aerial survey. Account for skylight in the trees and
      // for shaded plaster and tile. See westline_light.py for the samples.
      ${west?`
      if(bridgeLight.x==8.){
        float clay=max(0.,c.r-c.g);
        vec3 diffuse=c*vec3(.40244,.38450,.42725);
        vec3 ambient=vec3(.05444,.08738,.09907);
        vec3 red=clay*vec3(-.15520,-.10506,.11186);
        c=mix(c,max(vec3(0.),ambient+diffuse+red),bridgeLight.y);
      }
      `:longView?'':`
      float tile=smoothstep(.051,.226,c.r-c.g)*smoothstep(.02,.17,c.g-c.b);
      c*=mix(vec3(.93),vec3(.90,.56,.43),tile);
      float west=ridgeLight.y;
      float tree=1.-smoothstep(.026,.178,(c.r+c.g+c.b)/3.);
      vec3 treeLight=vec3(1.03,1.74,1.97);
      vec3 reflected=vec3(2.02,1.577,1.217);
      c*=mix(reflected,treeLight,tree)*(.864+.29*west);
      c+=vec3(.009,.02,.022)*tree*(.49+.41*ridgeLight.x);
      `}
      vec3 after=c*vec3(.026,.045,.081)+vec3(.125,.068,.021)*smoothstep(.47,.82,c.r);
      diffuseColor.rgb=mix(c,after,lineNight);
    `).replace('#include <fog_fragment>',west?'#include <fog_fragment>':`
      #ifdef USE_FOG
        // V88 uses the sky's weather. Haze from the river thins out
        // along the much longer line of sight to the northeastern hills.
        ${longView?`
        float air=fogDensity*vFogDepth/(1.+.00034*vFogDepth);
        `:`
        float rate=dot(ridgeLight,vec3(.000102,.000072,.000104));
        rate+=fogDensity*max(0.,1.-dot(ridgeLight,vec3(1.)));
        float air=rate*vFogDepth;
        `}
        gl_FragColor.rgb=mix(gl_FragColor.rgb,fogColor,1.-exp(-air*air));
      #endif
    `)
  }
  return mat
}

function restoreSector({header,meshes}){
  // These are packing offsets only. Return the original city coordinates
  // to the geometry so rays, distance fog and the projected UVs agree.
  const parts=Object.entries(header.offsets).map(([key,offset])=>
    meshes[key].geometry.translate(...offset))
  const joined=mergeGeometries(parts)
  for(const g of parts)g.dispose()
  return joined
}

export async function sightlines(parent,state){
  const {header,meshes}=decode(data)
  const extra=decode(northeast),hill=decode(abbey)
  const eye=new T.Vector3().fromArray(extra.header.frusta.strahov.eye)
  const bridge=new T.Vector3().fromArray(hill.header.frusta.westline.eye)
  const loader=new T.TextureLoader()
  const parts=await Promise.all(Object.entries({eastline,southline,strahov,westline}).map(async([name,url])=>{
    const map=await loader.loadAsync(url)
    map.flipY=false
    map.colorSpace=T.SRGBColorSpace
    map.anisotropy=4
    const sector=name==='strahov'?extra:name==='westline'?hill:null
    const geometry=sector?restoreSector(sector):meshes[name].geometry
    const mesh=new T.Mesh(geometry,treatment(map,state,name))
    mesh.name='Praha · '+name
    mesh.visible=false
    parent.add(mesh)
    const chart=(sector?.header??header).frusta[name]
    return {mesh,matrix:plate(chart),map}
  }))
  let current=-1
  return {
    update(camera){
      const key=camera?.userData?.ridge
      // V88 and V29 retain the date on a sideways move. Allow nearby
      // looks back without affecting other stations on the same tower.
      const within=camera?.userData?.calendar==='ridge88'&&camera.position&&eye.distanceToSquared(camera.position)<=36
      const ref=camera?.userData?.calendar
      const atBridge=(ref==='roof29'||ref==='roof16'||ref==='roof19')&&camera.position&&
         bridge.distanceToSquared(camera.position)<=(ref==='roof29'?36:14*14)
      const index=key==='ridge38'||key==='ridge43'?0:key==='ridge156'?1:within?2:atBridge?3:-1
      if(index===current)return
      current=index
      for(const [i,p] of parts.entries())p.mesh.visible=i===index
      state.sight.value=index>=0
      if(index>=0)state.sightMatrix.value.copy(parts[index].matrix)
    },
    dispose(){for(const {map} of parts)map.dispose()},
  }
}
