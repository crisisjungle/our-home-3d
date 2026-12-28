// The IPR export already contains the two kerbs, their vertical faces,
// entrance returns and the two sets of steps at the mouth of the alley.
// Projected materials therefore leave the original walkable grade intact.
import * as T from 'three'
import {unzlibSync} from 'three/addons/libs/fflate.module.js'
import {pools} from './posts.js'
import {station,depth,arcades} from './passage.js'
import records from './paving.bin'
import october from './paving16.bin'
import august from './paving19.bin'
const keys=['setts','saxonGrid','diamond','cross','kerb','arcFloor','laneBlocks','laneLozenge','laneLight','bankMosaic']
const junction=keys.concat('road16')
const dated=keys.concat('south19','north19','road19')

export function pavementLift(){return 0}

// The survey stops at the roof. Inside the covered walk, attenuate
// daylight with distance from the nearest arch. Preserve the street
// mosaic, the electric lamp response and all surveyed elevations.
function arcadeShade(x,z){
  const u=station(x,z),d=depth(x,z)
  if(u< -2.2||u>49.86||d<-.68)return 1
  const openings=arcades.find(q=>u>=q.a&&u<q.b)?.arches
  const dist=openings?Math.min(...openings.map(([l,r])=>Math.max(0,l-u,u-r))):0
  const reach=Math.hypot(Math.max(0,d+.68),dist*1.338)
  return .183+.817*Math.exp(-reach*.724)
}

// scripts/europe/prague/mostecka_corner.py extends mostecka_grade.py and intersects the material polygons
// with each source triangle. Only the depth test is biased. No artificial
// duplicate kerb, resampled height field or displaced parking markings.
export function paving(group,mats,date=false){
  const summer=date===true
  const square=date==='e2'
  const raw=unzlibSync(square?october:summer?august:records)
  const meshes=[]
  let pos=0
  const read=(Type,n)=>{
    const array=new Type(raw.buffer,raw.byteOffset+pos,n)
    pos+=n*Type.BYTES_PER_ELEMENT
    return array
  }
  for(const key of square?junction:summer?dated:keys){
    if(!summer&&key==='bankMosaic'&&pos===raw.byteLength)break
    const [count,n]=read(Uint32Array,2)
    const points=read(Float32Array,count*5)
    const shade=read(Uint8Array,count)
    const paint=read(Int8Array,count)
    const indices=read(Uint16Array,n)
    const positions=new Float32Array(3*count)
    const uv=new Float32Array(2*count)
    const value=new Float32Array(3*count)
    for(let j=0;j<count;j++){
      const a=j*5,b=j*3
      const x=points[a],z=points[a+2]
      positions[b]=x;positions[b+1]=points[a+1];positions[b+2]=z
      uv[j*2]=points[a+3];uv[j*2+1]=points[a+4]
      // Keep the original wear on pale markings. The bare blocks in
      // E2 and G10 are darker than the neighbouring pavement.
      const diffuse=square&&key==='bankMosaic'?1.284:(key==='setts'&&!paint[j]) ? .607 : 1
      value[b]=shade[j]/255*(key==='arcFloor'?arcadeShade(x,z):diffuse)
      value[b+1]=pools(x,z);value[b+2]=paint[j]
    }
    const geometry=new T.BufferGeometry()
    geometry.setAttribute('position',new T.BufferAttribute(positions,3))
    geometry.setAttribute('uv',new T.BufferAttribute(uv,2))
    geometry.setAttribute('color',new T.BufferAttribute(value,3))
    geometry.setIndex(new T.BufferAttribute(indices,1))
    geometry.computeVertexNormals()
    geometry.computeBoundingSphere()
    const material=mats[key]
    material.polygonOffset=true
    material.polygonOffsetFactor=-.34
    material.polygonOffsetUnits=-5
    const mesh=new T.Mesh(geometry,material)
    mesh.name=square?'Praha · Mostecká · 2016 · '+key:summer?'Praha · Mostecká · 2019 · '+key:'Vitus · '+key
    mesh.receiveShadow=true
    group.add(mesh)
    meshes.push(mesh)
    pos=(pos+3)&~3
  }
  if(pos!==raw.byteLength)throw Error('Bad paving record')
  return meshes
}
