// Exercise the shipped arrays with the production stone workshop. No web
// server, filesystem bundle or headless browser is needed for this test.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import * as T from 'three'
import {workshop} from '../../../web/europe/inside/stone.js'
import {windows,sites} from '../../../web/europe/inside/aisles/register.js'
import {trace25} from '../../../web/europe/inside/tecla/trace.js'

const base=new URL('../../../web/europe/inside/tecla/',import.meta.url)
const read=(name,dir=base)=>fs.readFileSync(new URL(name,dir))
const table=name=>JSON.parse(read(name))
const study=name=>JSON.parse(read(name,import.meta.url))
const source=await build({
  entryPoints:[fileURLToPath(new URL('index.js',base))],
  format:'esm',bundle:true,platform:'node',target:'node20',write:false,
  loader:{'.webp':'dataurl','.bin':'binary'}
})
const mod=await import('data:text/javascript;base64,'+Buffer.from(source.outputFiles[0].contents).toString('base64'))
const {tecla,teclaOil,teclaGlass,teclaWindow,teclaBlocks}=mod
assert.deepEqual(Object.keys(teclaOil).sort(),['prassedeMarble','teclaMarble','teclaVein'])
assert.deepEqual(Object.keys(teclaGlass).sort(),['prassedeLights','teclaLights'])
for(const n of [16,23,26,29])assert.equal(teclaWindow(n),null)
for(const n of [24,25]){
  const w=teclaWindow(n)
  assert.ok(teclaGlass[w.material])
  assert.deepEqual(w.plate,[0,0,1,1])
}
assert.notEqual(teclaWindow(24).material,teclaWindow(25).material)
const bytes=Object.values({...teclaOil,...teclaGlass}).reduce((total,data)=>{
  const blob=Buffer.from(data.split(',')[1],'base64')
  assert.equal(blob.toString('ascii',8,12),'WEBP')
  return total+blob.length
},0)

const report=table('survey.json'),pra=table('prassede.json')
assert.equal(pra.ppm,(1324-310)/4)
assert.equal(Object.keys(pra.sections).length,9)
assert.equal(Object.keys(report.profiles).length,16)
for(const [r,name] of [[report,'beretta.bin'],[pra,'prestinari.bin']]){
  const pack=read(name)
  const rects=Object.values(r.plates)
  for(const [i,[x,y,X,Y,u,v,w,h]] of rects.entries()){
    assert.ok(X>x&&Y>y&&u>0&&v>0&&w>0&&h>0&&u+w<1&&v+h<1)
    for(const [,,,,a,b,W,H] of rects.slice(0,i))
      assert.ok(a+W<u||b+H<v||u+w<a||v+h<b,'unintended atlas overlap')
  }
  let offset=0
  for(const [key,[w,h,o,start,step]] of Object.entries(r.fields)){
    assert.ok(r.plates[key]&&w>1&&h>1&&step>0)
    assert.equal(o,offset)
    offset+=w*h
    assert.ok(offset<=pack.length)
    for(const sample of pack.subarray(o,offset)){
      const d=start+step*sample
      if(key==='cross')assert.ok(d>.302&&d<1.15)
      else if(key==='bowl')assert.ok(d>.317&&d<.84)
      else assert.ok(Math.abs(d)<.01815)
    }
  }
  assert.equal(offset,pack.length)
}

const keys=['respond','stone','dusk','iron','gold',...Object.keys(teclaOil)]
const kit=workshop(Object.fromEntries(keys.map(key=>[key,new T.MeshBasicMaterial()])), 'East wall')
tecla(kit)
const group=new T.Group()
kit.finish(group)
const meshes=new Map(group.children.map(obj=>[obj.name.split(' / ').at(-1),obj.geometry]))
for(const tag of ['teclaMarble','prassedeMarble','teclaVein','iron','gold','respond'])assert.ok(meshes.has(tag),tag)
let triangles=0
for(const [name,g] of meshes){
  triangles+=g.index.count/3
  const n=g.attributes.position.count
  for(const i of g.index.array)assert.ok(i>=0&&i<n)
  for(const attribute of Object.values(g.attributes)){
    assert.equal(attribute.count,n)
    for(const value of attribute.array)assert.ok(Number.isFinite(value),name)
  }
  if(teclaOil[name])for(const uv of g.attributes.uv.array)
    assert.ok(uv>=-.00001&&uv<=1.00001,name+' off atlas '+uv)
  g.computeBoundingBox()
  const {min,max}=g.boundingBox
  assert.ok(min.y>=-.025&&min.x>=112.75&&min.z>=-38.401,name)
  assert.ok(max.y<=24.19&&max.x<=118.753&&max.z<=-17.21,name)
}
const bounds=new T.Box3().setFromObject(group)
assert.ok(bounds.min.x<112.89&&bounds.max.y>=24)
assert.ok(triangles>95000&&triangles<300000)
const v=meshes.get('prassedeMarble').attributes.position
const far=[],near=[]
for(let i=0;i<v.count;i++){
  const z=Math.abs(v.getZ(i)+33.6)
  if(z>.71)continue
  const y=v.getY(i),d=116.8-v.getX(i)
  if(y>4.22&&y<5.86)far.push(d)
  if(y>2.34&&y<3.35)near.push(d)
}
assert.ok(Math.max(...near)-Math.min(...far)>.68,'projecting kneeling figures')
assert.ok(Math.max(...far)<.806,'upper relief depth')
for(const z of [-19.2,-28.8,-38.4]){
  assert.ok(teclaBlocks(115.96,z))
  assert.ok(!teclaBlocks(114.36,z))
}
for(const [z,w] of [[-24,2.9017],[-33.6,2.375]]){
  for(const dx of [0,w,-w]){
    assert.ok(teclaBlocks(113.09,z+dx))
    assert.ok(!teclaBlocks(112.35,z+dx))
  }
}
for(let z=-37.4;z<=-17;z+=.034)assert.ok(!teclaBlocks(112.011,z))
assert.equal(teclaBlocks(113.01,24),false)

const w=windows[25]
assert.equal(w.width,3.04)
assert.equal(w.height,20.98)
assert.equal(w.step,3.04/3)
assert.equal(w.bottom,5.476)
for(const n of [24,25]){
  const s=sites.find(row=>row.n===n)
  assert.deepEqual([s.x,s.z,s.dx,s.dz],[116.8,n===24?-24:-34.303,0,1])
}
for(const {photo,frame,options:{camera,roll,fov,hShift,shift}} of study('pairs.json')){
  assert.equal(camera.eye.length,3)
  assert.ok(camera.eye.every(Number.isFinite)&&camera.target.every(Number.isFinite))
  assert.ok(Number.isFinite(roll)&&fov>4&&fov<55&&Math.abs(hShift)<.5&&Math.abs(shift)<.5)
  const source=Object.values(study('sources.json')).find(s=>photo.endsWith('/'+s.file))
  assert.ok(source)
  assert.equal(frame[0]*source.size[1],frame[1]*source.size[0])
  assert.ok(!teclaBlocks(camera.eye[0],camera.eye[2]))
}
const elements=[],bars=[]
trace25(w,(p,d,r,s)=>elements.push({p,d,r,s}),(p,d,r)=>bars.push({p,d,r}),2)
assert.equal(bars.length,13)
assert.ok(elements.length>30)
for(const {p} of [...elements,...bars])for(const [u,y] of p)
  assert.ok(Math.abs(u)<=1.521&&y>5.475&&y<26.457)
assert.equal(Object.keys(study('measurements.json')).length,21)
const reference=study('crosscheck.json')
assert.equal(reference.marks,44)
assert.ok(reference.rmsXY[0]<5&&reference.rmsXY[1]<11.3)
const sources=study('sources.json')
for(const [name,info] of Object.entries(sources)){
  assert.match(info.sha256,/^[0-9a-f]{64}$/)
  if(name.startsWith('hime'))assert.equal(info.license,'CC BY-SA 3.0')
}
console.log({triangles,batches:meshes.size,images:bytes,
  geometry:[bounds.min.toArray(),bounds.max.toArray()],
  atlasRegions:Object.keys(report.plates).length+Object.keys(pra.plates).length,
  v25Stone:elements.length,v25Bars:bars.length})
