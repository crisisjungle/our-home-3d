import {arcadeLight} from './daylight.js'
import {junctionBlocked} from './junction.js'
import {stopPosts,atPost} from './staff.js'
import {westObstacle,westStreet} from './west/index.js'
import {thomasFrontObstacle} from './thomasFront/index.js'
import {schnellBlocked} from './schnell.js'
import {tomasskaNorthBlocked} from './tomasskaNorth/index.js'
import {cutTomasskaPale} from './tomasskaNorth/pavement.js'
import {velBlocked} from './velikovsky.js'
import {hall} from './hall.js'
import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {westernLane} from '../mostecka/lane.js'
import patch from './surface.bin'
import setts from './setts.webp'
import lane from './lane.webp'
import tomRoad from './tomasska.webp'
import marks from './marks.webp'
import portico from './portico.webp'
import broad from './broad.webp'
import boxes from './boxes.webp'
import pale from './pale.webp'
import checker from './checker.webp'
import kerb from '../mostecka/kerb.webp'

// A tram groove is part of the street, not a raised railway sleeper.
// u is signed horizontal distance to one of two registered alignments.
// The head edges carry the track gauge. The other dimensions are taken
// from the published NT1 section and treated as a profile reference.
const steel=`
  float malaU=abs(malaProfile.x);
  float width=clamp(.55*fwidth(malaProfile.x),.001,.52);
  float across=malaU-.7175;
  float gap=smoothstep(-.036-width,-.036+width,across)-smoothstep(-width,width,across);
  float head=smoothstep(-width,width,across)-smoothstep(.0555-width,.0555+width,across);
  float lip=smoothstep(-.0595-width,-.0595+width,across)-smoothstep(-.036-width,-.036+width,across);
  float bed=smoothstep(-.071-width,-.071+width,across)-smoothstep(.07-width,.07+width,across);
  float sheen=1.-smoothstep(.007-width,.025+width,abs(across-.0226));
  float along=smoothstep(0.,3.,malaProfile.y)*(1.-smoothstep(192.,199.,malaProfile.y));
  vec3 eye=normalize(cameraPosition-malaP);
  float glint=.54+.52*pow(1.-clamp(eye.y,0.,1.),3.);
  vec3 raw=diffuseColor.rgb;
  // V28, the south turn by 270/3. In the 2007 frame two unoccluded
  // near-track sett samples have medians (98,97,96) and (94,95,96).
  // Fade along each curve. The steel and groove layers are added below.
  float turn=smoothstep(122.,133.,malaProfile.y)*(1.-smoothstep(157.,173.,malaProfile.y));
  float grey=dot(raw,vec3(.224,.671,.105));
  vec3 neutral=mix(vec3(grey),raw,.208)*.321+vec3(.045);
  raw=mix(raw,neutral*vec3(.938,1.,1.056),turn);
  vec3 channel=vec3(.029,.024,.022)*max(0.,bed-gap-head-lip);
  channel+=vec3(.016,.012,.012)*gap;
  channel+=vec3(.204,.18,.162)*lip;
  channel+=vec3(.22,.208,.19)*head+vec3(.52,.57,.65)*glint*sheen;
  diffuseColor.rgb=mix(raw,raw*(1.-bed)+channel,along);
`
const paint=`
  vec2 crossing=((malaP.xz+vec2(572.,259.))*20.-vec2(1050.,360.))/vec2(1024.,2120.);
  vec2 bounds=min(crossing,1.-crossing);
  float ink=texture2D(malaMarks,crossing).r*step(0.,min(bounds.x,bounds.y));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.652,.653,.631)*(.889+.76*diffuseColor.r),ink);
`
const finish=`
  vec3 stone=diffuseColor.rgb;
  vec3 day=outgoingLight*.68+.218*stone;
  vec3 dusk=vec3(.12,.128,.157)*stone+outgoingLight*.26;
  vec2 zone=(malaP.xz-arcadeFrame.xy)/arcadeFrame.zw;
  vec2 side=min(zone,1.-zone);
  float bound=smoothstep(0.,.033,min(side.x,side.y));
  float light=texture2D(arcadeSky,zone).r;
  outgoingLight=mix(day,dusk,malaNight)*(1.-bound*(1.-light)*mix(.726,.358,malaNight));
  #include <opaque_fragment>
`
const keys=['track','lane','checker','pale','kerb','kerbFace','portico','broad','boxes','tomRoad']

function surface(map,kind,state,mark,shade){
  const rail=kind==='track',white=kind==='lane'||rail
  const mat=new T.MeshLambertMaterial({map,side:T.DoubleSide,polygonOffset:true,
    polygonOffsetFactor:rail?-.79:-.37,polygonOffsetUnits:rail?-8:-4,
    color:kind==='kerbFace'?0xc8c5c2:0xffffff})
  mat.customProgramCacheKey=()=>rail?'Mala-tram':white?'Mala-road':'Mala-foot'
  mat.onBeforeCompile=shader=>{
    shader.uniforms.malaNight=state.night
    shader.uniforms.arcadeSky=shade.light
    shader.uniforms.arcadeFrame=shade.frame
    if(white)shader.uniforms.malaMarks={value:mark}
    const vary='varying vec3 malaP;\nvarying vec2 malaProfile;\n'
    shader.vertexShader=vary+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\nmalaP=position; malaProfile=uv;')
    shader.fragmentShader=vary+'uniform float malaNight; uniform sampler2D arcadeSky; uniform vec4 arcadeFrame;\n'+(white?'uniform sampler2D malaMarks;\n':'')+
      shader.fragmentShader
        .replace('#include <map_fragment>','#include <map_fragment>\n'+(white?paint:'')+(rail?steel:''))
        .replace('#include <opaque_fragment>',finish)
  }
  return mat
}

async function paving(group,state,structure){
  const loader=new T.TextureLoader()
  const textures=await Promise.all([setts,lane,checker,pale,kerb,portico,broad,boxes,tomRoad,marks].map(url=>loader.loadAsync(url)))
  const shade=arcadeLight(await structure)
  const mark=textures.at(-1)
  mark.flipY=false
  for(const t of textures){
    t.anisotropy=12
    if(t===mark)continue
    t.colorSpace=T.SRGBColorSpace
    t.wrapS=t.wrapT=T.RepeatWrapping
    t.flipY=false
  }
  textures[0].repeat.set(1/1.2075,1/1.464)
  const raw=unzlibSync(patch)
  let exchange
  let offset=0
  function read(Type,count){
    const a=new Type(raw.buffer,raw.byteOffset+offset,count)
    offset+=a.byteLength
    return a
  }
  for(const [i,k] of keys.entries()){
    const [n,count]=read(Uint32Array,2)
    const data=read(Float32Array,n*5)
    const indices=read(Uint16Array,count)
    offset=(offset+3)&~3
    const positions=new Float32Array(n*3)
    const uv=new Float32Array(n*2)
    for(let a=0;a<n;a++){
      positions.set(data.subarray(5*a,5*a+3),3*a)
      uv.set(data.subarray(5*a+3,5*a+5),2*a)
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(positions,3))
    geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
    const visible=k==='pale'?cutTomasskaPale(positions,indices):indices
    geometry.setIndex(new T.BufferAttribute(visible,1))
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    const mat=surface(textures[i<=4?i:i-1],k,state,mark,shade)
    if(i===0)mat.addEventListener('dispose',()=>{for(const tex of textures)tex.dispose();shade.light.value.dispose()})
    const mesh=new T.Mesh(geometry,mat)
    if(k==='lane')exchange=westernLane(mesh)
    mesh.name='Malá Strana · '+k
    mesh.receiveShadow=true
    group.add(mesh)
  }
  westStreet(group)
  if(offset!==raw.byteLength||!exchange)throw Error('Invalid Malá Strana paving record')
  return exchange
}
export function malaObstacle(x,z){
  return atPost(x,z)||junctionBlocked(x,z)||westObstacle(x,z)||thomasFrontObstacle(x,z)||schnellBlocked(x,z)||tomasskaNorthBlocked(x,z)||velBlocked(x,z)
}
export async function mala(parent,meshes,header,state,query){
  const group=new T.Group()
  group.name='Malostranské náměstí'
  const structure=hall(group,header,state,query.walk)
  const [lane]=await Promise.all([paving(group,state,structure),structure,stopPosts(group,query.walk)])
  parent.add(group)
  return lane
}
export {maskMala,malaClearance} from './hall.js'
