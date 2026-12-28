// Exercise the shipped arrays, UV coordinates and collision tests with the
// production workshop and aperture registry. No server or output package.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import * as T from 'three'
import {workshop} from '../../../web/europe/inside/stone.js'
import {windows,sites,tracery} from '../../../web/europe/inside/aisles/register.js'

const base=new URL('../../../web/europe/inside/agnese/',import.meta.url)
const read=(name,dir=base)=>readFileSync(new URL(name,dir))
const source=name=>JSON.parse(read(name,import.meta.url))
const bundle=await build({
  entryPoints:[fileURLToPath(new URL('index.js',base))],
  format:'esm',bundle:true,platform:'node',target:'node20',write:false,
  loader:{'.webp':'dataurl','.bin':'binary'}
})
const uri=Buffer.from(bundle.outputFiles[0].contents).toString('base64')
const {agnese,agneseOil,agneseGlass,agneseWindow,agneseBlocks}=await import('data:text/javascript;base64,'+uri)
assert.deepEqual(Object.keys(agneseOil).sort(),['agnesCarving','agneseMarble','bustiMarble'])
assert.deepEqual(Object.keys(agneseGlass).sort(),['martinoLights','sacristyLights'])
const materialBytes=Object.values({...agneseOil,...agneseGlass}).reduce((n,src)=>{
  const blob=Buffer.from(src.split(',')[1],'base64')
  assert.equal(blob.toString('ascii',8,12),'WEBP')
  return n+blob.length
},0)

const records={}
let bytes=0,regions=0
for(const tag of ['martyrdom','presentazione','marmi']){
  const data=JSON.parse(read(tag+'.json')),pack=read(tag+'.bin')
  records[tag]=data
  const rects=Object.values(data.plates)
  for(const [i,[x,y,X,Y,u,v,w,h]] of rects.entries()){
    assert.ok(X>x&&Y>y&&u>0&&v>0&&w>0&&h>0&&u+w<1&&v+h<1)
    for(const [,,,,a,b,W,H] of rects.slice(0,i))
      assert.ok(a+W<u||b+H<v||u+w<a||v+h<b,'unintended atlas overlap')
  }
  let offset=0
  for(const [key,[w,h,o,start,step]] of Object.entries(data.fields)){
    assert.ok(key in data.plates&&w>1&&h>1&&step>0)
    assert.equal(o,offset)
    offset+=w*h
    assert.ok(offset<=pack.length)
    for(const sample of pack.subarray(o,offset)){
      const d=start+step*sample
      assert.ok(Number.isFinite(d))
      if(key==='martyrdom')assert.ok(d>.49&&d<1.142)
      else assert.ok(Math.abs(d)<.11,key+' depth '+d)
    }
  }
  for(const [key,[back,rows]] of Object.entries(data.profiles)){
    assert.ok(back>0&&rows.length>1&&data.fields[key])
    for(const [i,[y,x,X,d,D,l,r,v]] of rows.entries()){
      assert.ok(x<X&&d<D&&0<=l&&l<r&&r<=1&&0<=v&&v<=1,key)
      if(i>0)assert.ok(y<rows[i-1][0],key+' height')
    }
  }
  assert.equal(offset,pack.length)
  regions+=rects.length
  bytes+=offset
}
assert.deepEqual(records.martyrdom.measures,source('agnese.json').measures)
assert.deepEqual(records.marmi.measures,source('agnese.json').measures)
assert.deepEqual(records.presentazione.measures,source('busti.json').measures)
assert.equal(records.marmi.measures.ss,2.84)
for(let j=0;j<6;j++)assert.ok(records.marmi.profiles['attic'+j])
for(const name of ['strazza','ambrose','satyrus','soffit'])assert.ok(records.marmi.plates[name])
for(const name of ['nativita','signature','virgin','vault'])assert.ok(records.presentazione.plates[name])

const keys=['respond','stone','dusk','iron','gold','oak','teclaVein',...Object.keys(agneseOil)]
const kit=workshop(Object.fromEntries(keys.map(key=>[key,new T.MeshBasicMaterial()])), 'South')
agnese(kit)
const group=new T.Group()
kit.finish(group)
const meshes=new Map(group.children.map(obj=>[obj.name.split(' / ').at(-1),obj.geometry]))
for(const tag of ['teclaVein','iron','respond','oak',...Object.keys(agneseOil)])assert.ok(meshes.has(tag),tag)
let triangles=0
for(const [name,g] of meshes){
  triangles+=g.index.count/3
  const n=g.attributes.position.count
  for(const i of g.index.array)assert.ok(i>=0&&i<n)
  for(const attribute of Object.values(g.attributes)){
    assert.equal(attribute.count,n)
    for(const value of attribute.array)assert.ok(Number.isFinite(value),name)
  }
  if(agneseOil[name])for(const uv of g.attributes.uv.array)
    assert.ok(uv>=-.00001&&uv<=1.00001,name+' off atlas '+uv)
  g.computeBoundingBox()
  const {min,max}=g.boundingBox
  assert.ok(min.y>=-.025&&min.x>=112.75&&min.z>=17.21,name)
  assert.ok(max.y<=24.19&&max.x<=118.753&&max.z<=38.401,name)
}
const bounds=new T.Box3().setFromObject(group)
assert.ok(bounds.min.x<113.01&&bounds.max.y>=24)
assert.ok(triangles>140000&&triangles<339000)
for(const [x,z] of [[113.21,24],[113.41,33.6],[114,21.61],[116,19.2],[116,28.8],[116,38.4]])
  assert.equal(agneseBlocks(x,z),true,x+' '+z)
for(const [x,z] of [[113.93,28.8],[112.63,34.5],[112.55,24],[111.51,23],[116,-24]])
  assert.equal(agneseBlocks(x,z),false,x+' '+z)
for(let j=0;j<=210;j++)assert.equal(agneseBlocks(112.45,17+j*.1),false)
for(const q of source('pairs.json')){
  const [x,h,z]=q.options.camera.eye
  assert.ok(x>79&&x<116&&h>=1.42&&h<=1.83&&z>19&&z<37.57)
  assert.equal(agneseBlocks(x,z),false,q.key)
  assert.ok(q.options.fov>0&&q.options.fov<111&&q.credit.page.startsWith('https://'))
}
for(const n of [14,17,24,25,31])assert.equal(agneseWindow(n),null)
assert.notEqual(agneseWindow(15).material,agneseWindow(16).material)
const bars={}
for(const n of [15,16]){
  const w=agneseWindow(n),b=windows[n]
  assert.ok(agneseGlass[w.material])
  assert.deepEqual(w.plate,[0,0,1,1])
  const site=sites.find(q=>q.n===n)
  assert.equal(site.x,116.8)
  assert.equal(site.z,n===15?34.303:24)
  const leads=[]
  const line=(p,d,r)=>{
    assert.ok(d>0&&r>0&&p.length>=2)
    for(const [x,y] of p)assert.ok(Number.isFinite(x)&&Number.isFinite(y)&&Math.abs(x)<1.94&&y>5.4&&y<27.32)
  }
  tracery(b,line,(p,d,r)=>{line(p,d,r);leads.push(p)},2)
  const horizontal=leads.filter(p=>p.length===2&&p[0][1]===p[1][1])
  if(n===15){
    assert.equal(horizontal.length,14)
    assert.equal(horizontal.filter(p=>Math.abs(p[0][0]-p[1][0])<1).length,3)
  }else assert.equal(horizontal.length,6)
  for(const level of [0,1])tracery(b,line,()=>assert.fail('distant lead work'),level)
  bars[n]=horizontal.length
}
console.log(JSON.stringify({materialBytes,regions,bytes,triangles,bars,boxes:[bounds.min,bounds.max],poses:source('pairs.json').length}))
