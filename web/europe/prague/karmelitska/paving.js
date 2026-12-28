import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {trimTips} from './stone.js'
import patch from './surface.bin'
import turnSetts from '../mala/setts.webp'
import mosaic from './crossing.webp'
import setts from './setts.webp'
import {crown} from './island.js'
import checker from '../mala/checker.webp'
import broad from '../mala/broad.webp'
import pale from '../mala/pale.webp'
import arcade from '../mostecka/arcFloor.webp'
import kerb from '../mostecka/kerb.webp'

// Same inner-edge gauge and NT1 profile as the north end of these
// tracks. Keep paint beneath the steel. Leave the groove at road level.
const section=`
  float tol=clamp(.55*fwidth(vStation.x),.001,.51);
  float a=abs(vStation.x)-.7175;
  float gap=smoothstep(-.036-tol,-.036+tol,a)-smoothstep(-tol,tol,a);
  float top=smoothstep(-tol,tol,a)-smoothstep(.0555-tol,.0555+tol,a);
  float flange=smoothstep(-.0595-tol,-.0595+tol,a)-smoothstep(-.036-tol,-.036+tol,a);
  float bed=smoothstep(-.071-tol,-.071+tol,a)-smoothstep(.07-tol,.07+tol,a);
  float light=1.-smoothstep(.007-tol,.025+tol,abs(a-.0226));
  float facing=clamp(normalize(cameraPosition-vStreet).y,0.,1.);
  vec3 channel=vec3(.024,.019,.016)*max(0.,bed-gap-top-flange);
  channel+=vec3(.013,.011,.009)*gap+vec3(.169,.156,.135)*flange;
  channel+=vec3(.208,.191,.169)*top+vec3(.37,.424,.45)*light*(.39+.69*pow(1.-facing,3.));
  diffuseColor.rgb=diffuseColor.rgb*(1.-bed)+channel;
`
const crossing=`
  // 5 cm orthophoto. The marks on the two sides of the island
  // have a small offset and meet at slightly different angles.
  vec2 p=vStreet.xz+vec2(558.85,71.642);
  vec2 q=mat2(.995,.095,-.095,.995)*p;
  float w=clamp(.48*fwidth(q.x),.012,.26);
  float side=abs(fract((q.x+.008)/1.707+.5)-.5)*1.707;
  float strip=(1.-smoothstep(.263-w,.263+w,side))
    *(1.-smoothstep(1.965-w,1.965+w,abs(q.y)));
  // The broken white line between the two tracks is distinct from
  // the steel edge on either side.
  float m=-557.28+.062*max(0.,p.y)+.00625*pow(max(0.,p.y),2.);
  float dash=(1.-smoothstep(.043-w,.043+w,abs(vStreet.x-m)))*
    step(4.02,p.y)*step(p.y,24.3)*step(.15,fract((p.y-3.8)*.229));
  float wear=clamp(.644+1.689*diffuseColor.g,.29,.98);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.793,.779,.707),wear*max(strip,dash));
`
function pavingMaterial(map,key,state){
  const road=key==='track'||key==='lane'
  const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,polygonOffset:true,
    polygonOffsetFactor:road?-1.08:-.43,polygonOffsetUnits:road?-13:-6,
    color:key==='mosaic'?0xe1e3e4:key==='kerbFace'?0x918877:key==='paleRim'?0x928978:road?0xbbb8b0:0xffffff})
  mat.customProgramCacheKey=()=>('karmelitska-paving-'+key)
  mat.onBeforeCompile=s=>{
    s.uniforms.uLight=state.night
    s.uniforms.plateLight=state.plateLight
    const vars='varying vec3 vStreet;varying vec2 vStation;\n'
    s.vertexShader=vars+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvStreet=position; vStation=uv;')
    s.fragmentShader=vars+'uniform vec4 plateLight;uniform float uLight;\n'+s.fragmentShader
      .replace('#include <map_fragment>','#include <map_fragment>\n'+(road?crossing:'')+(key==='track'?section:''))
      .replace('#include <color_fragment>',`#include <color_fragment>
        ${key==='curve'?`
          // Continue the measured colour of the registered turn.
          float grey=dot(diffuseColor.rgb,vec3(.224,.671,.105));
          vec3 neutral=mix(vec3(grey),diffuseColor.rgb,.208)*.321+vec3(.045);
          diffuseColor.rgb=neutral*vec3(.938,1.,1.056);
        `:''}`)
      .replace('#include <opaque_fragment>',`
        vec2 shadow=vStreet.xz+vec2(561.522,68.536);
        float d=length(shadow);
        float occlusion=.59+.41*smoothstep(.29,.714,d);
        ${key==='pale'||key==='kerb'?`
          if(vStreet.x < -560.29 && vStreet.x > -563.53 && vStreet.z > -80.12 && vStreet.z < -67.15){
            vec3 warm=${key==='kerb'?'vec3(.68,.554,.375)':'vec3(.733,.671,.497)'};
            outgoingLight*=warm;
            diffuseColor.rgb*=warm;
          }
        `:''}
        vec3 day=.706*outgoingLight+.219*diffuseColor.rgb;
        vec3 dusk=.32*outgoingLight+vec3(.111,.113,.135)*diffuseColor.rgb;
        ${key==='arcFloor'?`
          vec2 p=vStreet.xz+vec2(539.632,126.289);
          float entry=dot(p,vec2(.976,.217));
          float depth=dot(p,vec2(-.153,.988))+.699;
          float reach=min(depth+.68,entry+.92);
          occlusion*=(.886-.242*clamp((depth-.19)/1.92,0.,1.))*
            (.183+.817*exp(-max(.0,reach)*.724));
        `:''}
        ${key==='curve'?`
          day=outgoingLight*.68+.218*diffuseColor.rgb;
          dusk=vec3(.12,.128,.157)*diffuseColor.rgb+outgoingLight*.26;
          occlusion*=1.-.31*smoothstep(148.,154.,vStation.y);
        `:''}
        if(plateLight.x==6.)day*=mix(vec3(1.),vec3(.478,.485,.554),plateLight.y);
        outgoingLight=mix(day,dusk,uLight)*occlusion;
        #include <opaque_fragment>`)
  }
  return mat
}
export async function paving(group,state){
  const loader=new T.TextureLoader()
  const maps=await Promise.all([setts,checker,broad,pale,kerb,arcade,mosaic,turnSetts].map(s=>loader.loadAsync(s)))
  for(const map of maps){
    map.anisotropy=12
    map.colorSpace=T.SRGBColorSpace
    map.wrapS=map.wrapT=T.RepeatWrapping
    map.flipY=false
  }
  pavingGeometry(group,state,maps)
}

export function pavingGeometry(group,state,maps){
  const track=maps[0].clone()
  track.repeat.set(1/2.436,1/3.912)
  maps[7].repeat.set(1/1.2075,1/1.464)
  const records={track,lane:maps[0],checker:maps[1],broad:maps[2],pale:maps[3],kerb:maps[4],kerbFace:maps[4],arcFloor:maps[5],paleRim:maps[3],mosaic:maps[6],curve:maps[7]}
  const raw=unzlibSync(patch)
  let offset=0
  function read(Type,n){
    const a=new Type(raw.buffer,raw.byteOffset+offset,n)
    offset+=a.byteLength
    return a
  }
  for(const [name,map]of Object.entries(records)){
    const [n,count]=read(Uint32Array,2)
    const packed=read(Float32Array,n*5)
    const indices=read(Uint16Array,count)
    if(['pale','paleRim','kerb'].includes(name)){
      for(let i=0;i<packed.length;i+=5)packed[i+1]=crown(packed[i],packed[i+2],packed[i+1])
    }
    offset=(offset+3)&~3
    const geom=new T.BufferGeometry()
    const interleaved=new T.InterleavedBuffer(packed,5)
    geom.setAttribute('position',new T.InterleavedBufferAttribute(interleaved,3,0))
    geom.setAttribute('uv',new T.InterleavedBufferAttribute(interleaved,2,3))
    geom.setIndex(new T.BufferAttribute(indices,1))
    trimTips(geom)
    geom.computeVertexNormals()
    geom.computeBoundingSphere()
    const material=pavingMaterial(map,name,state)
    if(name!=='kerbFace'&&name!=='paleRim')material.addEventListener('dispose',()=>map.dispose())
    const mesh=new T.Mesh(geom,material)
    mesh.name='Karmelitská · '+name
    mesh.receiveShadow=true
    group.add(mesh)
  }
  if(offset!==raw.length)throw Error('Karmelitská surface table changed')
}
