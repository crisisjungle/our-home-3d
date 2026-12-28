import * as T from 'three'
import bodies from './reveals.bin'

export {testamentJambs} from './stone.js'

// Independent meshes on the V21 jambs. One normal per stone vertex,
// including UV seams. Both halves share a single draw and texture.
export function installTestamentFigures(group,mats){
  const dv=new DataView(bodies.buffer,bodies.byteOffset,bodies.byteLength)
  const [n,m,f,split,first]=[0,1,2,3,4].map(i=>dv.getUint32(i*4,true))
  if(!n||n>=65536||split>m||first>f||20+7*n+6*(m+f)!==bodies.byteLength){
    throw Error('Invalid V21 reveal geometry')
  }
  const block=(start,count)=>new Uint16Array(bodies.buffer,bodies.byteOffset+20+start*6,count*3)
  const packed=block(0,n),mapping=block(n,m),faces=block(n+m,f)
  const src=new Float32Array(n*3),rawIndex=new Uint16Array(f*3)
  const index=m<65536?new Uint16Array(f*3):new Uint32Array(f*3)
  const ao=20+6*(n+m+f)
  for(let i=0;i<3*n;i++)src[i]=packed[i]/2400+(i%3===0?134:i%3===2?-20:0)
  for(let i=0;i<3*f;i++){
    index[i]=faces[i]+(i<first*3?0:split)
    rawIndex[i]=mapping[3*index[i]]
  }
  const original=new T.BufferGeometry()
  original.setAttribute('position',new T.BufferAttribute(src,3))
  original.setIndex(new T.BufferAttribute(rawIndex,1))
  original.computeVertexNormals()
  const at=original.attributes.normal.array
  const v=new Float32Array(m*3),normal=new Float32Array(m*3)
  const tint=new Float32Array(m*3),uv=new Uint16Array(m*2)
  for(let i=0;i<m;i++){
    const u=3*i,p=mapping[u]
    const occ=bodies[ao+p]/200
    const lux=(1+.88*T.MathUtils.smoothstep(src[3*p+1],10,17))*2.22*occ*occ
    for(let j=0;j<3;j++){
      v[u+j]=src[3*p+j]
      normal[u+j]=at[3*p+j]
      tint[u+j]=lux
    }
    uv[2*i]=mapping[u+1]
    uv[2*i+1]=65535-mapping[u+2]
  }
  const g=new T.BufferGeometry()
  g.setIndex(new T.BufferAttribute(index,1))
  g.setAttribute('position',new T.BufferAttribute(v,3))
  g.setAttribute('normal',new T.BufferAttribute(normal,3))
  g.setAttribute('color',new T.BufferAttribute(tint,3))
  g.setAttribute('uv',new T.BufferAttribute(uv,2,true))
  g.computeBoundingSphere()
  const mesh=new T.Mesh(g,mats.testamentStone)
  mesh.name='《旧约》· 北斜窗两侧龛像'
  group.add(mesh)
  return mesh
}
