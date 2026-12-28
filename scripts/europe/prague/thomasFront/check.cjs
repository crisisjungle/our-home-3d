// Run with node scripts/europe/prague/thomasFront/check.cjs.
// Uses the actual city masks and the same masonry batches as the renderer.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'../../../..')
const {buildSync}=require('esbuild')
const {outputFiles:[compiled]}=buildSync({stdin:{contents:`
import {masonry,frame} from './web/europe/prague/vitus/mesh.js'
export * from './web/europe/prague/mala/thomasFront/index.js'
export {masonry,frame,decode} 
import {decode} from './web/europe/prague/survey.js'
`,resolveDir:root},target:'es2022',bundle:true,write:false,platform:'node',format:'cjs',external:['three'],loader:{'.webp':'empty','.bin':'binary'}})
const mod={exports:{}}
Function('module','exports','require',compiled.text)(mod,mod.exports,require)
const lib=mod.exports
const T=require('three')
const {thomasFrontMaps,thomasFront,maskThomasFront,thomasFrontPigments,thomasFrontObstacle,thomasFrontCrown,frame,masonry,decode}=lib
const {header,meshes}=decode(fs.readFileSync(path.join(root,'web/europe/prague/data/city.bin')))
const owner=header.features.findIndex(f=>f[0]==='75601')
const extra=meshes.wall2.owners.findIndex(id=>id!==owner)
assert(extra>=0)
meshes.wall2.superseded=new Uint8Array(meshes.wall2.owners.length)
meshes.wall2.superseded[extra]=1
maskThomasFront(meshes,header)
assert.equal(meshes.wall2.superseded[extra],1)
for(const [kind,count] of [['wall2',2],['wall4',3]]){
  let replacements=0
  const m=meshes[kind]
  for(let i=0;i<m.owners.length;i++)if(m.superseded[i]&&!(kind==='wall2'&&i===extra)){
    assert.equal(m.owners[i],owner)
    replacements++
  }
  assert.equal(replacements,count)
}
const group=new T.Group()
const materials=Object.fromEntries(Object.keys({...thomasFrontMaps,...thomasFrontPigments}).map(k=>[k,new T.MeshBasicMaterial({side:T.DoubleSide})]))
const b=masonry(group,materials)
thomasFront(b)
b.finish()
const w=frame([-452.8,-251],[-451.25,-237.65]),s=frame(w.plan(0,0),w.plan(0,-40))
const local=({x,y,z})=>[(x-w.a[0])*w.dx+(z-w.a[1])*w.dz,y,(z-w.a[1])*w.dx-(x-w.a[0])*w.dz].map(a=>+a.toFixed(4))
const ray=new T.Raycaster()
const W=(u,h,d=3)=>ray.set(new T.Vector3(...w(u,h,d)),new T.Vector3(w.dz,0,-w.dx))
const S=(u,h,d=23)=>ray.set(new T.Vector3(...s(u,h,d)),new T.Vector3(s.dz,0,-s.dx))
const hits=()=>ray.intersectObjects(group.children,true)

const triangle=new T.Triangle()
let triangles=0
const areas={}
for(const {name,geometry:g} of group.children){
  const mat=name.split(' ').at(-1)
  assert(mat in materials)
  areas[mat]=0
  const {position:p,uv}=g.attributes
  for(const a of Object.values(g.attributes))assert(a.array.every(Number.isFinite),name)
  if(mat!=='tPlaster')assert(uv.array.every(t=>t>=0&&t<=1),name+' texture out of bounds')
  const idx=g.index.array
  for(let i=0;i<idx.length;i+=3){
    triangle.setFromAttributeAndIndices(p,idx[i],idx[i+1],idx[i+2])
    const area=triangle.getArea()
    assert(area>1e-6,`${name} degenerate triangle ${i/3}`)
    areas[mat]+=area
    triangles++
  }
}
assert.equal(group.children.length,4)
assert(triangles<28000)
// Actual surface, including vertical faces. The plan mask is a separate value in pavement.py.
assert(Math.abs(areas.tCobbles-78.42)<.05)
assert(Math.abs(areas.tKerb-13.947)<.05)
let probes=0
for(const [fn,begin,end,levels] of [
  [W,.17,13.18,[8.65,10.3,13.24,16.6,18.42,20.1,24.4,28.7,30]],
  [S,2.93,22.58,[8.5,12.44,16,19.245,20.1]]
])for(let u=begin;u<=end;u+=.54)for(const h of levels){
  fn(u,h)
  const hit=hits()[0]
  probes++
  assert(hit&&hit.distance<5,`Open wall at ${fn.name} ${u} ${h}`)
}
// Door leaves, raised sculpture and their recesses. Depth in local W or S, in metres.
for(const [fn,u,h,lo,hi,mat] of [
  [W,6.63,10.18,-.61,-.51,'tRelief'],[W,6.46,16.176,-.09,.05,'tRelief'],
  [W,6.21,21.45,-.44,-.36,'tRelief'],[W,2.51,15.2,1,1.2,'tPlaster'],
  [W,7.38,32.16,-.19,-.11,'tPlaster'],[W,8.43,32.156,.25,.35,'tPlaster'],
  [S,5.5,13.21,18.91,19.03,'tPlaster'],[S,12.25,13.1,19.03,19.13,'tRelief'],
  [S,19.21,10.6,19,19.15,'tRelief'],[S,19.03,13.56,19.4,19.6,'tRelief']
]){
  fn(u,h)
  const hit=hits()[0]
  assert(hit?.object.name.endsWith(mat))
  const depth=local(hit.point)[fn===W?2:0]
  assert(depth>=lo&&depth<=hi,`Unexpected depth ${depth} at ${fn.name} ${u} ${h}`)
  probes++
}
for(const [u,d,blocked] of [
  [6.3,1.875,false],[6.37,-.45,true],[6.42,0,false],[12.347,2.28,true],
  [12.86,2.28,false],[21.12,-19,false],[19.2,-19,true]
])assert.equal(thomasFrontObstacle(...w.plan(u,d)),blocked)
assert.equal(thomasFrontCrown(...w.plan(6.3,1.875)),null)
assert(thomasFrontCrown(...w.plan(7.04,.22))>33.75)
assert.equal(thomasFrontCrown(...w.plan(19.2,-19)),24.15)
console.log({triangles,probes,areas})
