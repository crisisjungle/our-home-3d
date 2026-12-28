// Cast rays at all eight faces and the gaps beneath the photographed slabs.
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import * as T from 'three'
import {build} from 'esbuild'
import {workshop} from '../../../web/europe/inside/stone.js'

const root=new URL('../../../web/europe/inside/fonte/',import.meta.url)
const data=(file,dir=import.meta.url)=>JSON.parse(fs.readFileSync(new URL(file,dir),'utf8'))
const layout=data('order.json',root),{height,width,tiles:[nu,nv],front,bottom,split}=layout
const span=width+layout.gap,east=split+layout.gap
const pkg=await build({
 entryPoints:[fileURLToPath(new URL('index.js',root))],
 platform:'node',format:'esm',bundle:true,write:false,target:'es2022',
 loader:{'.webp':'dataurl','.bin':'binary'}
})
const m=await import('data:text/javascript;base64,'+Buffer.from(pkg.outputFiles[0].contents).toString('base64'))
assert.ok(m.fonteOil.veronaReliefs.startsWith('data:image/webp;base64,'))
const kit=workshop(new Proxy({},{get:()=>new T.MeshBasicMaterial({side:T.DoubleSide})}),'V38')
m.saints(kit)
m.lowerMoulding(kit)
const group=new T.Group()
kit.finish(group)
group.updateMatrixWorld()
const totals={},degenerate={},tri=new T.Triangle()
let faces
for(const obj of group.children){
  const tag=obj.name.split(' / ')[1]
  const {index,attributes}=obj.geometry
  for(const attr of Object.values(attributes))assert.ok(attr.array.every(Number.isFinite),tag)
  const {position,uv}=attributes
  if(tag==='veronaReliefs'){
    assert.ok(uv.array.every(v=>v>=0&&v<=1))
    obj.geometry.computeBoundingBox()
    const b=obj.geometry.boundingBox
    assert.ok(Math.abs(b.min.x-16+span/2)<.001)
    assert.ok(Math.abs(b.max.x-16-span/2)<.001)
    assert.ok(b.max.y-bottom-height<.005)
    assert.ok(b.min.z>front-.20&&b.max.z<front+.07)
    faces=obj
  }
  for(let i=0;i<index.count;i+=3){
    for(let j=0;j<3;j++)[tri.a,tri.b,tri.c][j].fromBufferAttribute(position,index.array[i+j])
    if(tri.getArea()<1e-11)degenerate[tag]=(degenerate[tag]||0)+1
  }
  totals[tag]=index.count/3
}
assert.equal(totals.veronaReliefs,4*nu*nv)
assert.deepEqual(degenerate,{})
const fromWall=(x,y)=>{
  const ray=new T.Raycaster(new T.Vector3(16-span/2+x,y,-24),new T.Vector3(0,0,-1))
  return ray.intersectObjects(group.children,false)[0]?.object?.name
}
const brackets=[.091,.691,1.377,2.029,split-.003,east+.004,east+.663,east+1.348,east+2.056,span-.104]
for(let i=0;i<brackets.length;i++){
  const b=brackets[i]
  assert.match(fromWall(b,bottom-.133),/stone|baseCourse/)
  assert.equal(fromWall(b,bottom-.335),undefined)
  if(i)assert.equal(fromWall((brackets[i-1]+b)/2,bottom-.133),undefined)
}
assert.equal(fromWall(span/2,bottom+.85),undefined)
const tested=[]
for(const [side,heads] of [[0,[[123,98],[367,96],[598,93],[823,89]]],[1,[[120,91],[339,101],[578,91],[822,88]]]]){
  const w=side?width-split:split
  const x0=16-span*.5+(side?east:0)
  const [x,y,z]=layout.eye[side]
  const eye=new T.Vector3(x0+w/2+x,bottom+y,front+z)
  for(const [u,v] of heads){
    const aim=new T.Vector3(x0+w*u/960,bottom+height*(1-v/620),front)
    const ray=new T.Raycaster(eye,aim.sub(eye).normalize())
    const hit=ray.intersectObjects(group.children,false)[0]
    assert.ok(hit&&hit.object===faces,[u,v])
    assert.ok(hit.point.z>front-.04)
    tested.push(Math.round(1000*(hit.point.z-front)))
  }
}
assert.equal(new Set(tested).size>=4,true)
assert.deepEqual(data('pairs.json').slice(0,2).map(q=>q.index),[211,212])
const tour=data('tour.json'),views=data('views.json')
for(const [,name] of tour){
  const [eye,target,fov]=views[name]
  assert.ok(eye.every(Number.isFinite)&&target.every(Number.isFinite)&&fov>0&&fov<100)
}
const n=Object.values(totals).reduce((a,b)=>a+b,0)
console.log(JSON.stringify({tested,brackets:brackets.length,totals,degenerate,triangles:n},null,2))

// Check the two windows independently of the lamps and foreground pillars.
const windowsPkg=await build({
  stdin:{contents:"export * from './vetrate.js'; export {windows} from '../aisles/register.js'",resolveDir:fileURLToPath(root)},
  platform:'node',format:'esm',bundle:true,write:false,target:'es2022',loader:{'.webp':'dataurl'}
})
const glass=await import('data:text/javascript;base64,'+Buffer.from(windowsPkg.outputFiles[0].contents).toString('base64'))
assert.equal(glass.observedOpening(glass.windows[37]),undefined)
for(const n of [38,39]){
  const mat=n===38?'mixedLight':'davidColours'
  const lab=workshop(new Proxy({},{get:()=>new T.MeshBasicMaterial({side:T.DoubleSide})}),'lights')
  const plane=(x,y,z)=>[x,y,z]
  const iron=(points,d,rad)=>lab.rib('iron',points.map(([x,y])=>[x,y,d-.507]),rad,0x2f2a25,5)
  const b=glass.observedOpening(glass.windows[n])
  glass.fonteWindow(lab,b,plane,iron)
  const obj=new T.Group()
  lab.finish(obj)
  obj.updateMatrixWorld()
  const walls=obj.children
  const pane=walls.find(m=>m.name.endsWith(mat))
  assert.ok(pane&&glass.fonteGlass[mat].startsWith('data:image/webp;base64,'))
  const {position,uv}=pane.geometry.attributes
  assert.ok(uv.array.every(t=>t>=-1e-7&&t<=1.0000001))
  for(let i=0;i<position.count;i++){
    assert.ok(Math.abs(uv.getY(i)-(position.getY(i)-b.bottom)/b.height)<1e-6)
    assert.ok(Math.abs(uv.getX(i)-(.5+position.getX(i)/b.step*58/176))<1e-6)
  }
  const sample=(x,v)=>{
    const ray=new T.Raycaster(new T.Vector3(x,b.apex-v*b.height/1024,1.15),new T.Vector3(0,0,-1))
    return ray.intersectObjects(walls,false)[0]?.object
  }
  let visible=0
  for(const j of [-1,0,1])for(let i=0;i<11;i++){
    const toe=i===(j?5:6),v=toe?b.bars[i+1]+15:(b.bars[i]+b.bars[i+1])*.5
    const x=j*b.step+(toe?.19:.01)
    assert.equal(sample(x,v)?.name,pane.name,JSON.stringify({n,i,j,x,v}))
    visible++
  }
  for(const j of [-1,0,1])for(const v of [b.bars[2],b.bars[9]]){
    assert.match(sample(j*b.step,v).name,/iron/)
  }
  for(const j of [-1,1])assert.match(sample(j*b.step/2,780).name,/stone/)
  console.log({n,visible,glassTriangles:pane.geometry.index.count/3})
}
