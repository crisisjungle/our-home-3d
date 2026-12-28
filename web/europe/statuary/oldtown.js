import {column} from './column.js'
import {gardenPlot} from './lawn.js'
import {steps,enclosure} from './garden.js'
import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import shape from './hus.bin'
import photo from './square.webp'
import south from './hus-jan1.webp'
import west from './hus-jan7.webp'
import course from '../fabric/meridian.webp'
import plate from '../fabric/polednik.webp'
import {workshop} from '../inside/stone.js'

export async function oldTown(prague,group){
  const grass=gardenPlot(prague,group)
  const d=unzlibSync(shape),header=new DataView(d.buffer,d.byteOffset)
  const n=header.getUint32(0,true),scan=header.getUint32(4,true)
  const v=new Int16Array(d.buffer,d.byteOffset+8,n*11),p=new Float32Array(n*3),uv=new Uint16Array(n*2)
  const indices=new Uint16Array(d.buffer,d.byteOffset+8+n*22)
  const a=new Uint16Array(n*3),b=new Uint16Array(n*3),cast=new Uint8Array(n)
  for(let j=0;j<n;j++){
    p[3*j]=690+v[11*j]/780;p[3*j+1]=v[11*j+1]*.001;p[3*j+2]=-117+v[11*j+2]/780
    if(Math.hypot(p[3*j]-689.72,p[3*j+2]+135.11)>8.33)p[3*j+1]=Math.min(p[3*j+1],7.24)
    if(p[3*j+1]<8.71)p[3*j+1]-=Math.min(2.16,(8.71-p[3*j+1])*2.6)
    uv[2*j]=v[11*j+3];uv[2*j+1]=v[11*j+4]
    a.set(v.subarray(11*j+5,11*j+8),j*3);b.set(v.subarray(11*j+8,11*j+11),j*3)
    cast[j]=+(j>=scan)
  }
  const geo=new T.BufferGeometry()
  geo.setAttribute('position',new T.BufferAttribute(p,3))
  geo.setAttribute('uv',new T.BufferAttribute(uv,2,true))
  geo.setAttribute('aSouth',new T.BufferAttribute(a,3,true))
  geo.setAttribute('aWest',new T.BufferAttribute(b,3,true))
  geo.setAttribute('aCast',new T.BufferAttribute(cast,1))
  geo.setIndex(new T.BufferAttribute(indices,1))
  const [mary]=await Promise.all([column(prague,group),steps(prague,group)])
  geo.computeVertexNormals()
  const loader=new T.TextureLoader()
  const [map,tablet,strip,one,two]=await Promise.all([photo,plate,course,south,west].map(src=>loader.loadAsync(src)))
  strip.wrapS=T.RepeatWrapping
  for(const t of [map,tablet,strip,one,two]){t.flipY=false;t.anisotropy=8;t.colorSpace=T.SRGBColorSpace}
  const surface=new T.MeshLambertMaterial({map,side:T.DoubleSide})
  // Static projective texture coordinates. Each third component records
  // depth agreement with the independent survey from that camera.
  surface.onBeforeCompile=shader=>{
    shader.uniforms.south={value:one};shader.uniforms.west={value:two}
    const vary='varying vec3 vSouth,vWest,vP; varying float vCast;\n'
    shader.vertexShader=vary+'attribute vec3 aSouth,aWest; attribute float aCast;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvSouth=aSouth;vWest=aWest;vP=position;vCast=aCast;')
    shader.fragmentShader=vary+'uniform sampler2D south,west;\n'+shader.fragmentShader.replace('#include <map_fragment>',`
      #include <map_fragment>
      vec4 a=texture2D(south,vSouth.xy),b=texture2D(west,vWest.xy);
      vec3 face=normalize(cross(dFdx(vP),dFdy(vP)));
      float wa=a.a*vSouth.z*smoothstep(.026,.68,abs(dot(face,normalize(vec3(683.34,9.25,-120.34)-vP))));
      float wb=b.a*vWest.z*smoothstep(.026,.68,abs(dot(face,normalize(vec3(668.21,8.63,-135.01)-vP))));
      float s=wa+wb;
      vec3 pri=mix(diffuseColor.rgb*1.17,vec3(.041,.052,.046),vCast);
      vec3 samples=(a.rgb*wa+b.rgb*wb*.82)/max(.001,s);
      float floorFade=smoothstep(8.59,9.01,vP.y);
      diffuseColor.rgb=mix(pri,samples*1.34,floorFade*smoothstep(.015,.62,s));
    `)
  }
  const mesh=new T.Mesh(geo,surface)
  mesh.name='老城广场 · 扬·胡斯纪念碑 · IPR Praha 2023'
  group.add(mesh)
  // OSM way 340086966. Follow the triangulated ground along the full strip.
  // The inset bronze inscription is at the northern end in the orthophoto.
  const mats={strip:new T.MeshLambertMaterial({map:strip,side:T.DoubleSide}),tablet:new T.MeshLambertMaterial({map:tablet,side:T.DoubleSide}),
    dark:new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide})}
  const m=workshop(mats,'老城广场 · 布拉格子午线')
  function slab(key,d0,d1,half,lift,tint,offset=0){
    m.grid(key,Math.max(1,Math.ceil((d1-d0)/.13)),3,(a,b)=>{
      const l=d0+(d1-d0)*a,s=(b*2-1)*half+offset
      const x=703.6106-l*.02379-s,z=-114.119+l-s*.02379
      return [x,prague.ground(x,z)+lift,z,key==='strip'?15*(1-a):1-a,1-b]
    },tint)
  }
  slab('strip',0,10.92,.184,.028)
  slab('dark',0,10.92,.0065,.033,0xb5945a)
  slab('tablet',-.024,1.094,.195,.042)
  m.finish(group)
  // A low ring surrounds the memorial. Use the observed footprint to keep
  // walking outside the planted area and the steps.
  function height(x,z){
    if(grass.blocks(x,z))return prague.ground(x,z)+1.078
    if(x<672||x>712||z<-152||z>-89)return -Infinity
    const a=Math.hypot((x-689.35)*.968,z+135.21)
    if(a<17&&enclosure(x,z))return a<5.52?16.9:a<7.42?13.17:9.58
    const c=Math.max(Math.abs(.949*(x-703.35)+.315*(z+96.54)),Math.abs(.949*(z+96.54)-.315*(x-703.35)))
    if(c<4.05)return c<1.41?mary.top:c<2.7?11.29:8.97
    return -Infinity
  }
  return {height,update(n,camera){grass.update(n,camera);mary.update(n);surface.emissive.setRGB(.029*n,.016*n,.009*n)}}
}
