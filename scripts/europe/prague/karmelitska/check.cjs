// Validate the actual clipped survey and indexed geometry, including
// the pedestrian route on both sides and the photography stations.
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const root=path.resolve(__dirname,'../../../..')
const T=require('three')
const {buildSync}=require('esbuild')
const {outputFiles:[compiled]}=buildSync({
  stdin:{resolveDir:root,contents:`
    export * from './web/europe/prague/karmelitska/index.js'
    export {body,tramBlocked} from './web/europe/prague/karmelitska/tram.js'
    export {islandWalk} from './web/europe/prague/karmelitska/island.js'
    export {W,Z,E,local,axes33,tower,west,east} from './web/europe/prague/karmelitska/stone.js'
    export {mostecka} from './web/europe/prague/mostecka/model.js'
    export {openArcade,arcadeWalk,axis} from './web/europe/prague/mostecka/passage.js'
    export {keyWall} from './web/europe/prague/karmelitska/oriel.js'
    export {houses} from './web/europe/prague/karmelitska/arcades.js'
    export {eastEyes,eastCentre} from './web/europe/prague/karmelitska/nine-roof.js'
    export {eyes,course} from './web/europe/prague/karmelitska/nine.js'
    export {slopes} from './web/europe/prague/karmelitska/tiles.js'
    export {pavingGeometry} from './web/europe/prague/karmelitska/paving.js'
    export {decode,survey} from './web/europe/prague/survey.js'
    export {relief} from './web/europe/fabric/relief.js'
    export {ridgeCaps} from './web/europe/fabric/ridges.js'
  `},
  target:'es2022',bundle:true,write:false,platform:'node',format:'cjs',
  external:['three'],loader:{'.webp':'empty','.bin':'binary'}
})
const mod={exports:{}}
Function('module','exports','require',compiled.text)(mod,mod.exports,require)
const {decode,survey,W,Z,E,local,axes33,tower,west,east,relief,ridgeCaps,slopes,facades,pavingGeometry,karmelitskaBlocked}=mod.exports
const {header,meshes}=decode(fs.readFileSync(path.join(root,'web/europe/prague/data/city.bin')))
meshes.surveyRelief=relief(header)
mod.exports.openArcade(meshes,header)
meshes.clayRidge=ridgeCaps(meshes.roofs,header)
const mat=Object.fromEntries(['plaster','image','clay','dial','arcade','tram','tramArt','tramShadow','inn','innFloor'].map(k=>[k,new T.MeshBasicMaterial({side:T.DoubleSide})]))
const {group,counts,survey:karmelitskaRoof}=slopes(meshes,header,mat)
const query=survey({...meshes,karmelitskaRoof},header,[],{pavingMask:false})
facades(group,mat,query)
mod.exports.arcadeFloor(group,new T.Texture())
pavingGeometry(group,{night:{value:0}},Array.from({length:8},()=>new T.Texture()))
const tri=new T.Triangle()
let triangles=0,vertices=0,collapsed=0
for(const {geometry:g,name}of group.children){
  for(const attr of Object.values(g.attributes))assert(attr.array.every(Number.isFinite),name)
  const v=g.attributes.position
  vertices+=v.count
  triangles+=g.index.count/3
  let zero=0
  for(let i=0;i<g.index.count;i+=3){
    const [a,b,c]=g.index.array.subarray(i,i+3)
    assert(Math.max(a,b,c)<v.count,name)
    tri.setFromAttributeAndIndices(v,a,b,c)
    if(tri.getArea()<=1e-8)zero++
  }
  collapsed+=zero
  if(name.match(/image|dial|arcade|tramArt|inn$/))assert(g.attributes.uv.array.every(v=>v>=-1e-6&&v<=1.000001),name)
  g.computeBoundingBox()
  console.log(name,g.index.count/3,v.count,zero)
}
console.log({triangles,vertices,collapsed,counts})
assert.deepEqual(counts.slice(0,3),[['77401',5,3,3,3,42,2],['77971',2,2,2,2,0,2],['78100',2,0,0,2,0,0]])
assert(karmelitskaRoof.geometry.userData.attachment)
assert.deepEqual(counts.slice(3,9),[
  ['77358',2,4,0,3],['77310',2,6,2,4],['77292',2,4,0,3],
  ['77255',2,5,0,2],['77211',2,5,0,3],['77185',3,2,2,7]
])
assert.deepEqual(counts[9],['77470',17,23,47,14])
// The old 86,700 limit included 4,053 faces on the roof of 262/9.
// Keep its replacement separate so the allowance for the rest is fixed.
const nine=group.children.filter(m=>m.name.startsWith('Karmelitská 77211 ·'))
const nineFaces=nine.reduce((sum,m)=>sum+m.geometry.index.count/3,0)
assert(nineFaces<=5200&&triangles-nineFaces<86700-4053&&triangles<87800)
assert.equal(collapsed,0)
group.updateMatrixWorld(true)
require('./nine_roof.cjs')({T,header,meshes,query,nine,karmelitskaRoof,...mod.exports})
let hits=0
function depth(f,c,u,y,lo,hi){
  const p=new T.Vector3(...f(u,y,2.9))
  const ray=new T.Raycaster(p,new T.Vector3(c.dz,0,-c.dx),.01,5.6)
  const obj=ray.intersectObjects(group.children,false)[0]
  assert(obj,'Leak behind '+[u,y])
  const d=2.9-obj.distance
  assert(d>=lo&&d<=hi,'Unexpected depth '+[u,y,d,lo,hi])
  hits++
}
for(const x of axes33){
  for(const h of [18.6366,22.5409])depth(tower,Z,x+.195,h,-.176,-.159)
}
for(const x of axes33.slice(0,5))depth(tower,Z,x+.228,14.479,-.204,-.169)
for(const x of [2.221,4.709,7.905]){
  for(const h of [15.477,19.181,22.708,25.448])depth(west,W,x+.203,h,-.225,-.156)
}
for(const x of [1.456,4.217,7.042,9.917,12.705])depth(east,E,x+.208,12.029,-.388,-.106)
for(const x of [9.376,15.861]){
  const p=Z.plan(x,-.891),hit=query.lookup(...p)
  assert.equal(hit.id,'77401')
  assert(hit.y>29.091&&hit.y<29.4,'Roof height '+hit.y)
}
assert(karmelitskaBlocked(-561.522,-68.536))
assert(karmelitskaBlocked(-552.041,-66.108))
let checks=0
function clear(x,z,name){
  const y=query.walk(x,z)
  assert(Number.isFinite(y)&&y>7.6&&y<13.2,'Bad grade '+[x,z,y])
  const d=query.lookup(x,z).y-y
  assert(d<1.09&&!karmelitskaBlocked(x,z),'Obstruction '+[name,x,z,d])
  checks++
}
for(const q of [...require('./views.json'),require('./c157.json')]){
  const [x,y,z]=q.eye
  console.log(q.key||'V157','eye',Number((y-query.walk(x,z)).toFixed(3)))
  clear(x,z,q.key)
  if(q.key==='karmel28')for(let i=0;i<36;i++)clear(x+.29*Math.cos(i*Math.PI/18),z+.29*Math.sin(i*Math.PI/18),'camera margin')
}
for(let i=0;i<=320;i++){
  const s=i/320
  clear(...Z.plan(-21+49*s,1.573),'west')
  clear(...E.plan(.45+13.2*s,1.516),'east')
  clear(-562.658+s*10.438,-71.784-.904*s,'crossing')
}
console.log({recesses:hits,routePoints:checks})

const {body,tramBlocked,islandWalk}=mod.exports
const {wheels,shoe,wires}=require('../../../../web/europe/prague/karmelitska/tram.json')
const shot=require('./views.json').find(p=>p.key==='karmel28')
assert.deepEqual(shot.controlGroups.map(g=>g.n),[22,10,8])
assert(shot.controlGroups.every((g,j)=>g.rms<[7.8,16,15.1][j]))
assert.equal(shot.n,40)
assert(Math.abs(shot.eye[1]-query.walk(shot.eye[0],shot.eye[2])-1.63)<.11)
const groundDistance=([x,,z],[u,,v])=>Math.hypot(x-u,z-v)
const midpoint=(p,q)=>p.map((x,i)=>(x+q[i])/2)
const close=(a,b,d=.00002)=>assert(Math.abs(a-b)<d,[a,b])
const axles=wheels.map(points=>midpoint(...points))
for(const contacts of wheels){
  close(groundDistance(...contacts),1.435+.0555)
  for(const [x,y,z]of contacts){
    close(query.walk(x,z),y,.012)
    assert(karmelitskaBlocked(x,z))
  }
}
const pivots=[]
for(const j of [0,2]){
  close(groundDistance(axles[j],axles[j+1]),1.9)
  pivots.push(midpoint(axles[j],axles[j+1]))
}
close(groundDistance(...pivots),6.4)
close(groundDistance(midpoint(...pivots),body(0,0,0)),0)
close(groundDistance(body(-7.6,0),body(7.6,0)),15.2)
const shoePoint=body(...shoe)
assert(wires[1].some(k=>Math.hypot(...k.map((v,i)=>v-shoePoint[i]))<.00005))
for(const t of [-7.6,7.6])for(const d of [0,-.111,.111]){
  const [x,,z]=body(t,.47,d)
  assert(karmelitskaBlocked(x,z))
}
let carFootprint=0,clearLane=0
for(let j=0;j<=140;j++){
  for(const d of [-1.25,0,1.25]){
    const [x,,z]=body((j-70)/10,1,d)
    assert(karmelitskaBlocked(x,z))
    carFootprint++
  }
  for(const d of [-2.33,2.16]){
    const [x,,z]=body((j-70)/10,1,d)
    assert(!tramBlocked(x,z))
    clearLane++
  }
}
for(let j=0;j<=140;j++)clear(-554.29+j*.07,-120.5,'crossing behind 7156')
for(const [x,z]of [[-538.597,-139.876],[-555.065,-126.886]]){
  assert(karmelitskaBlocked(x,z))
  for(let j=0;j<8;j++){
    const u=x+.375*Math.cos(j*Math.PI/4),v=z+.375*Math.sin(j*Math.PI/4)
    assert(!karmelitskaBlocked(u,v))
  }
}
const walk=query.walk
const top=islandWalk(-561.52,-68.21,walk)
assert(top>9.907&&top<9.922)
assert(top>=walk(-561.52,-68.21))
for(let j=0;j<=46;j++){
  const x=-563.53+.076*j
  assert.equal(islandWalk(x,-69.75,walk),null)
  assert.equal(islandWalk(x,-70.,walk),null)
}
console.log({wheels:8,axles:4,pivots:2,carFootprint,clearLane,behind:141,top})

// Drive a 1.96 m body along the entire aisle and out of each individual
// arch. Intersect the visible original survey as well as the new mesh.
const {houses,karmelitskaWalk}=mod.exports
const visible=group.children.slice()
for(const [key,{position,geometry,owners,indices,superseded}]of Object.entries(meshes)){
  if(!/^wall|^roofs/.test(key))continue
  const pos=[]
  for(let i=0;i<owners.length;i++){
    if(superseded?.[i])continue
    const a=3*indices[3*i]
    if(position[a]<-652||position[a]>-540||position[a+2]<-150||position[a+2]>-110)continue
    for(let j=3*i;j<3*i+3;j++){
      const p=3*indices[j]
      pos.push(position[p],position[p+1],position[p+2])
    }
  }
  if(!pos.length)continue
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(pos,3))
  const mesh=new T.Mesh(g,mat.plaster)
  mesh.name='survey '+key
  visible.push(mesh)
}
let aisle=0,exits=0,minHeadroom=10
function testPath(h,n,point){
  let previous
  const ray=new T.Raycaster()
  for(let j=0;j<=n;j++){
    const [u,d]=point(j/n),[x,z]=h.baseLine.plan(u,d)
    const y=karmelitskaWalk(x,z,query.walk)??mod.exports.arcadeWalk(x,z,query.walk)
    assert(Number.isFinite(y)&&!karmelitskaBlocked(x,z),'Blocked '+[h.no,u,d,x,z])
    const p=new T.Vector3(x,y+1.63,z)
    if(previous){
      const delta=p.clone().sub(previous)
      ray.far=delta.length()+.001
      ray.set(previous,delta.normalize())
      const wall=ray.intersectObjects(visible,false)[0]
      assert(!wall,'Cross wall '+[wall?.object.name,h.no,x,z])
    }
    previous=p
    ray.set(new T.Vector3(x,y+.126,z),new T.Vector3(0,1,0))
    ray.far=4
    const hit=ray.intersectObjects(visible,false)[0]
    if(hit){
      const clearance=hit.distance+.126
      assert(clearance>1.96,'Headroom '+[h.no,x,z,clearance,hit.object.name])
      minHeadroom=Math.min(minHeadroom,clearance)
    }
    aisle++
  }
}
for(const h of houses){
  testPath(h,Math.ceil(h.w/.185),u=>[h.no===5?.43+(h.w-.43)*u:h.w*u,-2.339])
  for(const [x,r]of h.arches){
    testPath(h,15,s=>[x,.064-s*2.403])
    assert(karmelitskaBlocked(...h.baseLine.plan(x-r-.081,-.713)))
    exits++
  }
}
console.log({aisle,exits,minHeadroom})
// The arcade of 261/10 continues towards the return visible in V134.
// Trace the full L, including two lanes outside the longitudinal axis.
const inn=houses.at(-1)
const before=aisle
minHeadroom=10
for(const offset of [-.237,0,.237]){
  const mid=inn.arches[0][0]+offset,end=-2.474+offset
  testPath(inn,51,u=>[mid,.064+(end-.064)*u])
  testPath(inn,91,u=>[mid+(inn.w+.261-mid)*u,end])
}
for(const u of [.618,8.477])assert(karmelitskaBlocked(...inn.baseLine.plan(u,.24)))
console.log({sidePassage:aisle-before,minHeadroom})


// Exercise the adjoining arcade builder with real geometry. Textures
// play no role in the ray test and are verified by the browser pass.
async function corner(){
  const {axis,keyWall,mostecka}=mod.exports
  const built=new T.Group(),load=T.TextureLoader.prototype.loadAsync
  let model
  try{
    T.TextureLoader.prototype.loadAsync=async()=>new T.Texture()
    model=await mostecka(built,query.ground)
  }finally{T.TextureLoader.prototype.loadAsync=load}
  built.updateMatrixWorld(true)
  for(const part of built.children){
    if(part.isMesh)visible.push(part)
  }
  const start=aisle
  minHeadroom=10
  // From the seventh arch on the square, under the overhang and
  // through the side arch onto Karmelitská in both directions.
  const from=axis.plan(axis.w-5,-3.223),to=keyWall.plan(2.871,.084)
  const at=t=>local(keyWall,...from.map((v,i)=>v+t*(to[i]-v)))
  for(const dir of [0,1]){
    testPath({no:270,baseLine:keyWall},81,t=>at(dir?1-t:t))
  }
  for(const [u,d]of [[.46,-.091],[5.881,-.155]]){
    assert(karmelitskaBlocked(...keyWall.plan(u,d)))
  }
  console.log({turn:aisle-start,minHeadroom})
  model.dispose()
}
corner().catch(error=>{console.error(error);process.exitCode=1})
