// Local geometry, ownership and walkable clearances for Tomášská 26/4.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'../../../..')
const T=require('three')
const {buildSync}=require('esbuild')
const {outputFiles:[compiled]}=buildSync({
  stdin:{resolveDir:root,contents:`
    export * from './web/europe/prague/mala/tomasskaNorth/index.js'
    export {N,north,xs,post} from './web/europe/prague/mala/tomasskaNorth/pair.js'
    export {W,local,axes} from './web/europe/prague/mala/tomasskaNorth/stone.js'
    export {masonry} from './web/europe/prague/vitus/mesh.js'
    export {decode,survey} from './web/europe/prague/survey.js'
    export {relief} from './web/europe/fabric/relief.js'
    export {ridgeCaps} from './web/europe/fabric/ridges.js'
  `},
  target:'es2022',bundle:true,write:false,platform:'node',format:'cjs',
  external:['three'],loader:{'.webp':'empty','.bin':'binary'}
})
const mod={exports:{}}
Function('module','exports','require',compiled.text)(mod,mod.exports,require)
const {masonry,decode,survey,W,local,axes,relief,ridgeCaps,tomasskaNorth,maskTomasskaNorth,
  tomasskaNorthBlocked,tomasskaNorthCrown,tomasskaNorthMaps,tomasskaNorthPigments}=mod.exports
const {header,meshes}=decode(fs.readFileSync(path.join(root,'web/europe/prague/data/city.bin')))
meshes.surveyRelief=relief(header)
meshes.clayRidge=ridgeCaps(meshes.roofs,header)
const removed=maskTomasskaNorth(meshes,header)
const query=survey(meshes,header,[],{pavingMask:false})
const group=new T.Group()
const list={pantiles:1,glassMilk:1,tCobbles:1,tKerb:1,...tomasskaNorthMaps,...tomasskaNorthPigments}
const mat=Object.fromEntries(Object.keys(list).map(k=>[k,new T.MeshBasicMaterial({side:T.DoubleSide})]))
const b=masonry(group,mat)
tomasskaNorth(b,query.walk)
b.finish()
const tri=new T.Triangle()
let triangles=0,vertices=0
for(const {geometry:g,name} of group.children){
  for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite),name)
  const v=g.attributes.position
  vertices+=v.count
  triangles+=g.index.count/3
  let zero=0
  for(let i=0;i<g.index.count;i+=3){
    const [a,b,c]=g.index.array.subarray(i,i+3)
    assert(Math.max(a,b,c)<v.count,name)
    tri.setFromAttributeAndIndices(v,a,b,c)
    if(tri.getArea()<=1e-7){
      zero++
      if(zero===1)console.log(name,'degenerate',i/3,tri.a.toArray())
    }
  }
  assert.equal(zero,0,name)
  if(name.match(/deerDetail|tCobbles|tKerb/))assert(g.attributes.uv.array.every(v=>v>=-1e-6&&v<=1.000001),name)
  g.computeBoundingBox()
  console.log(name,g.index.count/3,v.count,zero,g.boundingBox.min.y,g.boundingBox.max.y)
}
console.log({triangles,vertices,removed})

const {N,north,xs,post,tomasskaDormer}=mod.exports
assert.deepEqual(removed,{wall5:11,roofs:1,surveyRelief:30,clayRidge:0,pair:10})
assert.equal(group.children.length,6)
assert(triangles<43000)
group.updateMatrixWorld(true)
let hits=0
function depth(f,u,h,lo,hi){
  const coord=f===W?W:N
  const start=new T.Vector3(...f(u,h,2.8))
  const ray=new T.Raycaster(start,new T.Vector3(coord.dz,0,-coord.dx),.01,4)
  const t=ray.intersectObjects(group.children,false)[0]
  assert(t,'Leak behind '+[u,h])
  const d=2.8-t.distance
  assert(d>=lo&&d<=hi,'Unexpected depth '+[u,h,d,lo,hi])
  hits++
}
for(const x of axes){
  for(const h of [14.31,18.577])depth(W,x+.211,h,-.201,.125)
}
for(const x of xs){
  for(const h of [15.13,18.96,22.49])depth(north,x+.188,h,-.16,-.125)
}
for(const x of [5.916,8.991])depth(W,x+.278,10.694,-.378,-.095)
depth(W,17.882+.284,10.395,-.41,-.132)
depth(W,7.45,12.31,.831,1.21)
depth(north,12.956,11.733,-.251,-.17)
for(const i of [2,3,6,7,10])depth(north,xs[i]+.081,11.267,-.176,.095)
assert(tomasskaNorthBlocked(post[0],post[2]))
assert(!tomasskaNorthBlocked(post[0]+.379,post[2]))
for(const [u,h,d] of [[5.571,25.676,-.207],[7.603,26.64,-.302],[9.517,25.694,-.032]]){
  assert.equal(tomasskaNorthCrown(...W.plan(u,d)),h)
}
for(const x of [2.287,5.636,10.149,13.413,16.919,21.566,24.986]){
  const [a,,z]=north(x,26,-1.25)
  const p=tomasskaDormer(a,z)
  assert.equal(p.id,x<14?'74871':'75125')
  assert(p.y>26.69&&p.y<26.79)
}
let steps=0
for(const [f,l] of [[W,W.w],[north,N.w]]){
  for(let u=.08;u<l;u+=.127){
    const [x,,z]=f(u,0,1.197)
    assert(!tomasskaNorthBlocked(x,z))
    assert.equal(tomasskaNorthCrown(x,z),null)
    assert.equal(tomasskaDormer(x,z),null)
    assert(query.walk(x,z)>8.91&&query.walk(x,z)<9.566)
    assert(query.lookup(x,z).y-query.walk(x,z)<1.09,'Unexpected obstruction '+[x,z])
    steps++
  }
}
console.log({hits,steps})

