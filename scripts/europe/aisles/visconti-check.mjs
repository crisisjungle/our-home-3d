// Verify the sampled high-relief sculpture and the open space between
// the columns with the same assembled objects used in the city.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import * as T from 'three'
import {visconti} from '../../../web/europe/inside/aisles/south.js'
import {supports,viscontiLight,viscontiReveal,rodDepth,lidSection} from '../../../web/europe/inside/aisles/visconti.js'
import {naveLight,sites,tracery} from '../../../web/europe/inside/aisles/register.js'
import {workshop} from '../../../web/europe/inside/stone.js'

const home=new URL('../../../web/europe/inside/aisles/',import.meta.url)
const asset=name=>fs.readFileSync(new URL(name,home))
const atlas=JSON.parse(asset('visconti.json'))
const cameraData=JSON.parse(asset('ottone.json'))
const fixture=await build({
  entryPoints:[fileURLToPath(new URL('ottone.js',home))],
  platform:'node',format:'esm',bundle:true,write:false,target:'es2022',
  loader:{'.bin':'binary'}
})
const {installOttone}=await import('data:text/javascript;base64,'+
  Buffer.from(fixture.outputFiles[0].contents).toString('base64'))
const entry=Object.entries(atlas.regions)
for(let j=0;j<entry.length;j++){
  const [key,[x,y,w,h]]=entry[j]
  assert.ok(w>0&&h>0&&x>=4&&y>=4&&x+w+4<=atlas.width&&y+h+4<=atlas.height)
  for(const [id,[u,v,a,b]] of entry.slice(0,j))
    assert.ok(x+w+8<=u||y+h+8<=v||u+a+8<=x||v+b+8<=y,key+' and '+id+' overlap')
}

const V=T.Vector3
const group=new T.Group(),parts=new T.Group()
const {x,z,dx,oz}=sites.find(site=>site.n===2)
const p=(u,h,d)=>[x+dx*u,h,z+oz*d]
const mats=new Proxy({},{get(o,key){return o[key]??=new T.MeshLambertMaterial({side:T.DoubleSide})}})
const kit=workshop(mats,'V02')
visconti(kit)
kit.finish(parts)
const lamp=installOttone(group,mats)
assert.equal(group.children.length,1)
const lid=group.children[0]
const {index,attributes:{position:P,normal:N,uv:tex}}=lid.geometry
const {ridge,eave,front,back,x:middle,width}=lidSection
const slope=Math.hypot(ridge-eave,front-back),a=(front-back)/slope,b=(ridge-eave)/slope
const down=new V(0,-a,-oz*b)
const points=new V(),normal=new V()
const data=asset('ottone.bin')
const near=(t,target,eps=3e-6)=>assert.ok(Math.abs(t-target)<eps,t+' differs from '+target)
assert.equal(data.length,641626)
assert.equal(P.count,29225)
assert.equal(index.count/3,58228)
const [s,t,w,h]=atlas.regions.breccia
let peak=0
for(let j=0;j<P.count;j++){
  const off=8+j*10
  const u=data.readUInt16LE(off)/1024,v=data.readUInt16LE(off+2)/208
  const relief=data.readUInt16LE(off+4)*1e-6
  assert.ok(u>=0&&u<=1&&v>=0&&v<=1)
  peak=Math.max(peak,relief)
  near(tex.getX(j)*atlas.width,s+Math.abs(2*u-1)*w,.0003)
  near((1-tex.getY(j))*atlas.height,t+v*h,.0003)
  points.fromBufferAttribute(P,j)
  const expected=new V(...p(middle+width*(u-.5),ridge-v*(ridge-eave),back+v*(front-back)))
  expected.addScaledVector(down,-relief)
  near(points.distanceTo(expected),0)
  normal.fromBufferAttribute(N,j)
  near(normal.length(),1,.008)
  assert.ok(normal.dot(down)<=1e-5)
}
assert.ok(peak>.03&&peak<.06)
const A=new V(),B=new V(),C=new V()
let area=0
for(let i=0;i<index.count;i+=3){
  A.fromBufferAttribute(P,index.getX(i))
  B.fromBufferAttribute(P,index.getX(i+1))
  C.fromBufferAttribute(P,index.getX(i+2))
  const cross=B.sub(A).cross(C.sub(A))
  const projected=-cross.dot(down)*.5
  assert.ok(projected>0,'Winding error on triangle '+i/3)
  area+=projected
}
near(area,width*slope,.00002)
const caster=new T.Raycaster()
caster.far=2.61
let samples=0
for(const u of [.006,.122,.255,.396,.511,.684,.858,.987])
  for(const v of [.006,.173,.358,.452,.679,.835,.991]){
    const pos=new V(...p(middle+width*(u-.5),ridge-v*(ridge-eave),back+v*(front-back)))
    caster.set(pos.addScaledVector(down,-.1),down)
    const hits=caster.intersectObject(lid)
    assert.ok(hits.length&&hits[0].distance>=.1-peak-.0001&&hits[0].distance<=.10001)
    samples++
  }

const sight=(u,y,objects=parts.children)=>{
  caster.set(new V(...p(u,y,1.7)),new V(0,0,-oz))
  return caster.intersectObjects(objects,false)
}
function checkPatch(u,y,tag){
  const hit=sight(u,y)[0],r=atlas.regions[tag]
  assert.ok(hit?.uv,tag)
  const X=hit.uv.x*atlas.width,Y=(1-hit.uv.y)*atlas.height
  assert.ok(X>=r[0]-.001&&X<=r[0]+r[2]+.001&&Y>=r[1]-.001&&Y<=r[1]+r[3]+.001,
    [tag,X,Y,r].join(' '))
  return (hit.point.z-z)*oz
}
for(const u of [-.369,.008,.426]){
  for(const y of [.29,.82,1.63,2.32,2.98,3.055])
    assert.equal(sight(u,y).length,0,'Unexpected occluder '+[u,y])
  near(checkPatch(u,3.085,'iron'),rodDepth+.016,.001)
  near(checkPatch(u,3.61,'letters'),.973)
}
for(const [j,[u,d,neck]] of supports.entries()){
  const mid=1.5+(1.5-.354)/2.301*(neck-2.734)
  near(checkPatch(u,mid,j?'west':'east'),d+.177)
  checkPatch(u,2.961,j?'capR':'capL')
  checkPatch(u,.117,j?'baseR':'baseL')
}
assert.ok(sight(.036,4.118).some(hit=>(hit.point.z-z)*oz>=1.011))
const bay=naveLight(2)
const lights=new T.Group()
viscontiReveal(kit,p,bay.apex-bay.rise,bay.rise)
viscontiLight(kit,bay,p)
kit.finish(lights)
for(const o of lights.children){
  for(const q of Object.values(o.geometry.attributes))assert.ok(q.array.every(Number.isFinite))
}
const glass=lights.children.filter(o=>/ \/ (lowGlass2|aisle)$/.test(o.name))
for(let i=0;i<3;i++){
  const u=(i-1)*bay.step+.023
  for(const y of [5.638,5.926,6.263,6.9553,7.27,9.79,15.18]){
    const hits=sight(u,y,glass)
    assert.ok(hits.length)
    for(const hit of hits)near(hit.point.z,29.311)
    if(y>5.917&&y<6.955)assert.ok(hits[0].object.name.endsWith('lowGlass2'))
  }
}
const bars=[]
tracery(bay,()=>{},pts=>{if(pts[0][0]===-.5*bay.width)bars.push(pts[0][1])},2)
near(Math.min(...bars),6.897)
// Put the cast geometry in the same coordinate system as the scene.
group.add(parts)
checkPatch(-1.338,4.593,'plumage')
checkPatch(-1.053,4.55,'eagle')
checkPatch(1.386,4.543,'breccia')
checkPatch(1.163,4.547,'angelR')
for(const u of [-1.374,-1.339,-1.218,-1.16,1.109,1.184,1.26,1.434])
  for(const h of [4.092,4.127,4.164,4.19]){
    const hits=sight(u,h)
    assert.ok(hits.length && (hits[0].point.z-z)*oz>.986,'Open lip at '+[u,h])
  }
const shader={uniforms:{},fragmentShader:'#include <opaque_fragment>'}
mats.visconti.onBeforeCompile(shader)
assert.equal(shader.uniforms.v02Stone.value,null)
let flash
for(const [key,flag,gain] of [['south2',1,11.8],['ottone3303',2,.824],['ottone6927',3,1],
  ['paoletti',0,1],[undefined,0,1]]){
  mats.lowGlass2.color.setScalar(1.12)
  lamp({userData:{proofKey:key}})
  near(mats.lowGlass2.color.r,1.12*gain)
  assert.equal(shader.uniforms.v02Lamp.value,flag)
  if(flash)assert.equal(shader.uniforms.v02Stone.value,flash)
  flash=shader.uniforms.v02Stone.value
  if(key)assert.ok(cameraData.frames[key])
}
const {data:image,width:spread,height}=flash.image
assert.equal(spread,640)
assert.equal(height,640)
const lit=[0,0,0,0]
for(let y=0;y<height;y++)for(let x=0;x<spread;x++)
  if(image[y*spread+x]>171)lit[Number(x>=320)+2*Number(y>=320)]++
for(const size of lit)assert.ok(size>8000&&size<59500)
assert.notEqual(lit[0],lit[2])
assert.notEqual(lit[1],lit[3])
console.log('Two source positions, eagle and angel coverage',lit)
console.log(entry.length,'separate tiles,',index.count/3,'pitched triangles,',samples,
  'surface rays. Fitted peak',peak*1000,'mm. Open central sight lines and three light strips checked.')
