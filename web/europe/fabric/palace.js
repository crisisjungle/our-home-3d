import * as T from 'three'
import {workshop} from '../inside/stone.js'
import image from './palffy.webp'
import photographed from './palffy-tile.webp'

// Pálffy Palace, Valdštejnská 14, municipal ID 71300. The horizontal
// coordinate u increases to the right when looking from the gardens.
// Coordinate v is horizontal distance inland from the north eave.
const nearX=-423.85401,nearZ=-494.43913,c=-.94824541,s=.3175384
const at=(u,y,v)=>[nearX+u*c+v*s,y,nearZ+u*s-v*c]
const pitch=4.455/6.11
export const palffyView={eye:[-432.74352,26.84638,-519.43012],target:[-424.38527,22.86995,-495.86871],fov:14.779}
const centres=[-8.505,-2.905,2.905,8.407,13.868]
export function distinct(entry,id){
  // Replace only these five measured dormers and one chimney with the
  // registered reconstruction. Keep the others from the oblique survey.
  const {position:p,indices:ids,owners}=entry
  const keep=(ix)=>{
    if(owners[ix]!==id)return 1
    let x=0,z=0
    for(let j=0;j<3;j++){
      const a=ids[ix*3+j]*3
      x+=p[a];z+=p[a+2]
    }
    x=x/3-nearX;z=z/3-nearZ
    const u=x*c+z*s,v=x*s-z*c
    if(v>3.83&&v<6.6&&Math.abs(u-1.935)<.95)return 0
    return +(v>4.23||v<.2||!centres.some(a=>Math.abs(a-u)<1.36))
  }
  const valid=owners.map((_,i)=>keep(i))
  entry.indices=ids.filter((_,i)=>valid[Math.floor(i/3)])
  entry.owners=owners.filter((_,i)=>valid[i])
  entry.geometry.setIndex(new T.BufferAttribute(entry.indices,1))
}

function features(owner){
  const pos=[],coords=[],indices=[],colors=[]
  const tone=new T.Color()
  // The small photographic patches keep the painted pediments and vents on
  // their own planes. The position of each outer dormer comes from the DSM.
  function panel(points,uvs,tint){
    const first=pos.length/3
    tone.set(tint||0xffffff)
    for(let j=0;j<points.length;j++){
      const xy=uvs?.[j]||[652,117]
      pos.push(...at(...points[j]))
      coords.push(xy[0]/960,xy[1]/696)
      colors.push(tone.r,tone.g,tone.b)
      if(j>1)indices.push(first,first+j-1,first+j)
    }
  }
  for(const u of centres){
    const v=1.235
    const y=19.7+pitch*v
    const left=u<0
    const a=left?138:710,b=left?251:822
    const center=(a+b)/2
    const edge=22.125,peak=22.594
    const base=y-.055,w=.588
    const face=(x,y,t=0)=>[u+x,y,v+t]
    panel([face(-w,base),face(w,base),face(w,edge),face(-w,edge)],
          [[a,537],[b,537],[b,394],[a,394]])
    panel([face(-.71,edge),face(.71,edge),face(0,peak)],
          [[center-68,392],[center+68,392],[center,345]])
    // Vertical cheek, stepped flashing, projecting pair of roof planes.
    for(const side of [-1,1]){
      const j=side*w
      panel([face(j,base),face(j,edge),face(j,edge,2.31)],
            [[120,524],[133,403],[140,464]],0xbab5b8)
      panel([face(j-.014*side,base,-.03),face(j+.17*side,base+.022,-.03),
             face(j+.09*side,edge,2.23),face(j,edge,2.22)],null,0x4d587c)
      const p=side*.784
      const q=side<0?[[715,386],[762,347],[743,336],[685,368]]:[[266,374],[206,344],[222,338],[280,365]]
      panel([face(p,edge+.03,-.13),face(0,peak+.052,-.13),face(0,peak+.052,2.85),face(p,edge+.03,2.85)],q)
      panel([face(p,edge-.012,-.13),face(0,peak,-.13),face(0,peak+.085,-.13),face(p,edge+.068,-.13)],null,0xffddb4)
      panel([face(p,edge-.012,-.13),face(p,edge+.068,-.13),face(p,edge+.068,2.85),face(p,edge-.012,2.85)],null,0xc9a48a)
    }
    panel([face(-.625,edge-.025,-.062),face(.625,edge-.025,-.062),face(.69,edge+.053,-.062),face(-.69,edge+.053,-.062)],null,0xffeabc)
  }
  // Slightly battered cap visible against the rear roof, above the
  // light masonry and its dark sheet-metal flashing.
  const ux=1.935,vz=5.105
  const levels=[
    [23.205,.468, .47,226],[23.585,.451,.455,209],
    [25.016,.41,.412,82],[25.036,.465,.464,79],[25.173,.436,.438,64],[25.388,.339,.342,49]
  ]
  const corner=(q,j)=>[ux+q[1]*(j===0||j===3?-1:1),q[0],vz+.423+q[2]*(j<2?-1:1)]
  for(let i=1;i<levels.length;i++)for(let j=0;j<4;j++){
    const a=levels[i-1],b=levels[i],k=(j+1)%4
    const full=(j===0||j===2)
    const w=full?33:26
    panel([corner(a,j),corner(a,k),corner(b,k),corner(b,j)],[[657-w,a[3]],[657+w,a[3]],[657+w,b[3]],[657-w,b[3]]],full?0xffffff:0xc9c9c9)
  }
  panel([0,1,2,3].map(j=>corner(levels.at(-1),j)),null,0x868790)
  const geometry=new T.BufferGeometry()
  geometry.userData.attachment=true
  geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  geometry.setAttribute('uv',new T.Float32BufferAttribute(coords,2))
  geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3))
  geometry.setIndex(indices)
  return {position:geometry.attributes.position.array,indices:geometry.index.array,
    owners:new Uint16Array(indices.length/3).fill(owner),geometry}
}

export function addPalace(meshes,head){
  const owner=head.features.findIndex(a=>a[0]==='71300')
  if(owner===-1)throw Error('请重新校准帕尔菲宫')
  distinct(meshes.surveyRelief,owner)
  meshes.surveyPalace=features(owner)
}
export async function tileBand(prague){
  const loader=new T.TextureLoader()
  const [map,tiles]=await Promise.all([loader.loadAsync(image),loader.loadAsync(photographed)])
  for(const tex of [map,tiles]){
    tex.anisotropy=12;tex.colorSpace=T.SRGBColorSpace;tex.flipY=false
  }
  const house=prague.group.getObjectByName('Praha · surveyPalace')
  house.geometry.computeBoundingSphere()
  house.material.vertexColors=true;house.material.map=map
  tiles.wrapS=tiles.wrapT=T.RepeatWrapping
  const mat=new T.MeshLambertMaterial({map:tiles,side:T.DoubleSide,vertexColors:true})
  // Reproject the small lit area of the photograph onto the measured
  // curved courses. Remove the footprints of objects modelled separately.
  const source=new T.PerspectiveCamera(palffyView.fov,4/3,.1,95)
  source.position.fromArray(palffyView.eye)
  source.lookAt(...palffyView.target);source.updateMatrixWorld()
  const vp=new T.Matrix4().multiplyMatrices(source.projectionMatrix,source.matrixWorldInverse)
  mat.onBeforeCompile=shader=>{
    shader.uniforms.plateVP={value:vp};shader.uniforms.plate={value:map}
    shader.vertexShader='uniform mat4 plateVP; varying vec4 fromGarden;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nfromGarden=plateVP*vec4(position,1.);')
    shader.fragmentShader='uniform sampler2D plate; varying vec4 fromGarden;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec2 pix=vec2(480.,360.)+fromGarden.xy/fromGarden.w*vec2(480.,-360.);
      float f=smoothstep(0.,72.,min(pix.x,960.-pix.x))*smoothstep(146.,164.,pix.y)*(1.-smoothstep(643.,654.,pix.y));
      vec2 vent=abs(pix-vec2(pix.x<480.?199.:762.,433.))-vec2(91.,109.);
      vec2 stack=abs(pix-vec2(657.,126.))-vec2(46.,103.);
      f*=smoothstep(0.,11.,max(vent.x,vent.y))*smoothstep(0.,9.,max(stack.x,stack.y));
      vec3 photo=texture2D(plate,pix/vec2(960.,696.)).rgb;
      diffuseColor.rgb=mix(diffuseColor.rgb,photo*1.15,f);
    `)
  }
  const kit=workshop({tiles:mat},'Pálffyovský palác · 花园一侧')
  // Surveyed eave ends x[-439.35,-406.80]. The last hipped section
  // terminates on the eastern cheek. Keep it on the original aerial texture.
  const u0=-17.96,u1=16.22,columns=173
  const rolls=9,courses=24
  const ax=(u,v)=>Math.max(u0+v*7.42,u0+u*(u1-u0))
  for(let j=0;j<courses;j++){
    kit.grid('tiles',columns*6,2,(u,t)=>{
      const v=(j+t)/courses
      const x=ax(u,v),d=6.098*v
      const f=(x-u0)/.199
      const roll=Math.pow(.5+.5*Math.cos(2*Math.PI*f),1.96)
      const lift=.021+.048*roll+.024*(1-t)
      return [...at(x,19.703+pitch*d+lift,d),f/rolls,1-v,.93+.07*roll+.04*t]
    })
  }
  const parent=new T.Group()
  kit.finish(parent)
  for(const mesh of parent.children)mesh.receiveShadow=true
  parent.name='帕尔菲宫 · 近景瓦楞'
  prague.group.add(parent)
  return camera=>{parent.visible=camera.position.distanceToSquared(house.geometry.boundingSphere?.center||house.position)<205**2}
}
