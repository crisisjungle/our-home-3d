// Independent Biskupský dvůr check. Use the city binary and the shared
// roof picker in both original-survey and mixed-city modes.
const assert=require('node:assert/strict')
const path=require('node:path')
const fs=require('node:fs')
const T=require('three')
const root=path.resolve(__dirname,'../../../..')
const src=path.join(root,'web/europe/prague/roofline')
const data=require(path.join(src,'corner.json'))
const {outputFiles:[compiled]}=require('esbuild').buildSync({
  stdin:{resolveDir:src,contents:`
    export {corner,finishCorner} from './corner.js'
    export {attachment} from './index.js'
    export {decode,survey} from '../survey.js'
  `},
  target:'es2022',bundle:true,write:false,platform:'node',format:'cjs',
  external:['three'],loader:{'.webp':'empty','.bin':'binary'}
})
const mod={exports:{}}
Function('module','exports','require',compiled.text)(mod,mod.exports,require)
const {decode,survey,attachment,corner,finishCorner}=mod.exports
const {header,meshes}=decode(fs.readFileSync(path.join(src,'../data/city.bin')))
const group=new T.Group(),materials={}
const result=corner(group,meshes,header,materials)
const texture=new T.Texture()
finishCorner(materials,texture)
const {terrace}=materials
assert.equal(terrace.map,texture)
assert.equal(terrace.map.colorSpace,T.SRGBColorSpace)
assert.equal(terrace.map.flipY,false)
assert(terrace.alphaTest>0&&terrace.depthWrite)
const roof=attachment(group,header)
const id='77513'
assert.equal(group.children.length,1)
assert.equal(group.children[0].material,terrace)
assert(group.children[0].castShadow&&group.children[0].receiveShadow)
assert(roof.owners.every(i=>header.features[i][0]===id))
assert.equal(result.tiles,52)
assert.equal(result.crowns,10)
assert.equal(result.triangles,roof.indices.length/3)
assert(result.triangles>0&&result.triangles<6900)
assert.equal(meshes.roofs.superseded,undefined)
const g=group.children[0].geometry,tri=new T.Triangle()
for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite))
const uv=g.attributes.uv
assert(uv.array.every(v=>v>=0&&v<=1))
const leaves=new Set()
for(let k=0;k<uv.count;k++){
  const v=uv.getY(k)*288
  if(v<164||v>272)continue
  const x=uv.getX(k)*1024-8
  assert(x>=0&&x%101<=94)
  leaves.add(Math.floor(x/101))
}
assert.equal(leaves.size,data.plants.length)
let smallest=Infinity
for(let i=0;i<g.index.count;i+=3){
  tri.setFromAttributeAndIndices(g.attributes.position,...g.index.array.subarray(i,i+3))
  smallest=Math.min(smallest,tri.getArea())
}
assert(smallest>1e-8)
g.computeBoundingBox()
const {min,max}=g.boundingBox
assert(Math.abs(min.y-25.23)<.001&&Math.abs(max.y-result.top)<.001)
assert(min.x> -374.6&&max.x< -365.1&&min.z> -144.2&&max.z< -134.8)
const ctx={beginPath(){},fill(){},stroke(){},translate(){},fillRect(){}}
global.document={createElement:()=>({getContext:()=>ctx})}
const query=survey({...meshes,rooflineRoof:roof},header,[])
delete global.document
group.updateMatrixWorld(true)
const ray=new T.Raycaster()
let shots=0
function check(u,v,y,tolerance){
  const [w,d]=data.span
  const s=u/w,t=v/d
  const x=(1-t)*(-372.85+7.15*s)+t*(-374.15+7.45*s)
  const z=(1-t)*(-135.35-1.4*s)+t*(-142-1.8*s)
  ray.set(new T.Vector3(x,40,z),new T.Vector3(0,-1,0))
  const p=ray.intersectObject(group,true)[0]
  assert(p,'Missing surface at '+[u,v])
  const hit=query.lookup(x,z)
  assert.equal(hit.id,id)
  assert(Math.abs(p.point.y-hit.y)<.014,'lookup at '+[u,v,p.point.y,hit.y])
  assert(Math.abs(p.point.y-y)<tolerance,'outside section at '+[u,v,p.point.y,y])
  ++shots
}
for(const original of [true,false]){
  query.setOriginal(original)
  // Width of the stepped coping and a clear patch of deck next to it.
  check(5.27,.015,data.top,.02)
  check(5.27,.50,data.top-data.drop,.014)
  check(3.40,1.94,25.248,.01)
  const [u,v,y]=data.umbrella
  check(u+.005,v,y,.012)
  const ranges=group.children[0].geometry.drawRange
  assert.equal(ranges.start,0)
  roof.setSummer(true)
  assert(ranges.start>0)
  const [r,angle,h,c]=data.canvas
  check(u+.005,v,c+.085,.012)
  for(let i=0;i<8;i++){
    const a=angle+Math.PI*i/4
    check(u+.934*r*Math.cos(a),v+.934*r*Math.sin(a),h+.03,.046)
  }
  roof.setSummer(false)
  assert.equal(ranges.start,0)
  check(3.40,1.94,25.248,.01)
  for(const [u,v,y] of data.plants)check(u+.001,v+.001,y,.046)
}
console.log(JSON.stringify({...result,vertices:roof.position.length/3,min,max,shots,smallest}))
g.dispose()
texture.dispose()
terrace.dispose()
query.mask.dispose()
roof.geometry.dispose()
