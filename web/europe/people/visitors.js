import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import scans from './visitors.bin'
import seated from './seated.bin'
import atlas from './visitors.webp'
import august from './summer.bin'
import quay from './river.bin'
import summer from './summer.webp'
import {cast} from './sun.js'

const skeleton=`
attribute vec4 skinIndex,skinWeight;
attribute vec3 pose,coat;
varying vec3 clothes;
varying float materialBand;
uniform highp sampler2D poses;
mat4 bone(float n,float key){
  ivec2 ij=ivec2(4*int(n),int(key));
  return mat4(texelFetch(poses,ij,0),texelFetch(poses,ij+ivec2(1,0),0),texelFetch(poses,ij+ivec2(2,0),0),texelFetch(poses,ij+ivec2(3,0),0));
}
mat4 skin(float key){
  return skinWeight.x*bone(skinIndex.x,key)+skinWeight.y*bone(skinIndex.y,key)+skinWeight.z*bone(skinIndex.z,key)+skinWeight.w*bone(skinIndex.w,key);
}
`
const body=`
mat4 body=skin(pose.x)*(1.-pose.z)+skin(pose.y)*pose.z;
vec3 transformed=(body*vec4(position,1.)).xyz;
`
// One diffuse atlas, one shared program, and the same eight retargeted
// joints for each visible actor and the silhouette cast by that actor.
function visitor(g,texture,poses,capacity,uniforms,height,seated=false){
  for(const k of ['pose','coat'])g.setAttribute(k,new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage))
  g.setAttribute('clothTone',new T.InstancedBufferAttribute(new Float32Array(capacity*3).fill(1),3).setUsage(T.DynamicDrawUsage))
  const mat=new T.MeshLambertMaterial({map:texture,vertexColors:!texture,side:T.DoubleSide})
  mat.customProgramCacheKey=()=>(texture?'human-scan':'human-scan-far')+(seated?'-awning':'')
  mat.onBeforeCompile=s=>{
    s.uniforms.poses={value:poses}
    s.uniforms.height={value:height}
    s.uniforms.field=uniforms.field
    s.uniforms.dark=uniforms.dark
    s.vertexShader=skeleton+`
      uniform float height,dark;
      uniform highp sampler2D field;
      varying vec3 lamp;
      attribute vec3 clothTone,slope;
      varying float shadeAmount;
    `+s.vertexShader
      .replace('#include <beginnormal_vertex>',body+'vec3 objectNormal=normalize(mat3(body)*normal);')
      .replace('#include <begin_vertex>',`
        // Settle both shoes on a sloping roof. Distribute the offset
        // over the ankles and knees rather than leaning the whole scan.
        vec2 offset=(mat3(instanceMatrix)*transformed).xz;
        float scaleY=max(.001,length(instanceMatrix[1].xyz));
        transformed.y+=slope.z*dot(offset,slope.xy)*(1.-smoothstep(.07,.506,transformed.y))/scaleY;
        float h=position.y/height;
        lamp=vec3(0.);
        if(dark>.005){
          vec3 at=instanceMatrix[3].xyz+mat3(instanceMatrix)*transformed;
          vec2 uvLamp=(at.xz+vec2(1280.,800.))/vec2(2560.,1600.);
          vec3 v=textureLod(field,uvLamp,0.).gba;
          float d=at.y-v.b*127.5+8.;
          float angle=.77+.23*clamp(objectNormal.y,-1.,1.);
          float lit=(1.-smoothstep(.6,4.9,d))*smoothstep(-11.,-5.,d);
          lamp=dark*(.057*vec3(.56,.71,1.)+lit*angle*(v.r*vec3(1.61,.88,.391)+v.g*vec3(.79,.571,.39)));
        }
        clothes=coat;
        shadeAmount=clothTone.x*mix(clothTone.y,1.,smoothstep(.423,.494,h));
        materialBand=clothTone.z*smoothstep(.397,.524,h)*(1.-smoothstep(.815,.858,h));
      `)
    s.fragmentShader='varying vec3 clothes,lamp; varying float materialBand,shadeAmount;\n'+s.fragmentShader
      .replace('#include <opaque_fragment>',`
        ${seated?'outgoingLight*=vec3(.82,.769,.739);':''}
        outgoingLight+=lamp*(diffuseColor.rgb+.044*sqrt(max(diffuseColor.rgb,vec3(0.))));
        outgoingLight*=shadeAmount;
        #include <opaque_fragment>
      `)
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 albedo=diffuseColor.rgb;
        float exposed=smoothstep(.05,.18,albedo.r-albedo.g)*smoothstep(.07,.23,albedo.r);
        float pigment=dot(albedo,vec3(.273,.589,.138));
        float k=materialBand*(1.-exposed);
        if(clothes.r>=0.) diffuseColor.rgb=mix(albedo,clothes*(pigment*1.31+.034),k);
      `)
  }
  const mesh=new T.InstancedMesh(g,mat,capacity)
  mesh.frustumCulled=false
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  mesh.receiveShadow=true;mesh.count=0
  mesh.projected=cast(mesh,uniforms,skeleton,body,poses)
  return mesh
}

export async function casts(count,uniforms){
  const linear=Uint8Array.from({length:256},(_,i)=>Math.round(new T.Color().setRGB(i/255,0,0,T.SRGBColorSpace).r*255))
  const castings=new Map()
  const loader=new T.TextureLoader()
  for(const [source,packs] of [[atlas,[scans,seated]],[summer,[august,quay]]]){
    const texture=await loader.loadAsync(source)
    texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4
    for(const pack of packs)readGroup(pack,texture)
  }
  return castings
  function readGroup(pack,texture){
    const data=unzlibSync(pack),view=new DataView(data.buffer,data.byteOffset,data.length)
    let off=0
    function read(Type,n){
      const a=new Type(data.buffer,data.byteOffset+off,n)
      off+=(a.byteLength+3)&~3
      return a
    }
    function geometry(far){
      const [n,num]=read(Uint32Array,2)
      const g=new T.BufferGeometry()
      const quantized=read(Int16Array,n*3)
      g.setAttribute('position',new T.Float32BufferAttribute(Float32Array.from(quantized,a=>a/12000),3))
      g.setAttribute('normal',new T.BufferAttribute(read(Int8Array,n*3),3,true))
      if(far){
        const rgb=read(Uint8Array,n*3)
        g.setAttribute('color',new T.BufferAttribute(Uint8Array.from(rgb,v=>linear[v]),3,true))
      }else g.setAttribute('uv',new T.BufferAttribute(read(Uint16Array,n*2),2,true))
      g.setAttribute('skinIndex',new T.BufferAttribute(read(Uint8Array,n*4),4))
      g.setAttribute('skinWeight',new T.BufferAttribute(read(Uint8Array,n*4),4,true))
      g.setIndex(new T.BufferAttribute(read(Uint16Array,num),1))
      return g
    }
    const [total]=read(Uint32Array,1)
    for(let k=0;k<total;k++){
      const [id]=read(Uint32Array,1),[stride,height]=read(Float32Array,3)
      const poseAtlas=new T.DataTexture(read(Uint16Array,8*16*80),32,80,T.RGBAFormat,T.HalfFloatType)
      poseAtlas.needsUpdate=true
      const pair=[0,1].map(far=>visitor(geometry(far),far?null:texture,poseAtlas,id>=1000?4:id>=100?24:count,uniforms,height,id>=1000))
      pair.forEach((m,j)=>m.name='街上行人 · '+id+' / '+(j?'远景':'实景扫描'))
      castings.set(id,{id,pair,stride,height})
    }
    if(off!==view.byteLength)throw Error('行人模型的数据长度不符')
  }
}
