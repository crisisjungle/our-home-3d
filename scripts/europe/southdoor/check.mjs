import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import * as T from 'three'
import {workshop} from '../../../web/europe/inside/stone.js'
import {bishop} from '../../../web/europe/inside/southdoor/bishop.js'
import {frame,glassZ,sill,step,pitch,run,edge,ledge} from '../../../web/europe/inside/southdoor/parts.js'
import {catherine} from '../../../web/europe/inside/southdoor/glass.js'
import {screen} from '../../../web/europe/inside/southdoor/screen.js'
import {masonry} from '../../../web/europe/inside/southdoor/surround.js'
import {canopies} from '../../../web/europe/inside/southdoor/canopies.js'
const source=new URL('../../../web/europe/inside/southdoor/',import.meta.url)
const data=name=>JSON.parse(fs.readFileSync(new URL(name,import.meta.url)))
const report=data('survey.json'),statue=data('bishop.json')
const credits=fs.readFileSync(new URL('CREDITS.txt',source),'utf8')
for(const {url}of Object.values(data('sources.json')))assert.ok(credits.includes(url))
for(const [a,b]of [[step,report.span],[pitch,report.pitch],[sill,report.sill],
  [run,report.door.sillDepth],[edge,report.door.sillEdge],[ledge,report.door.sillWidth/2],
  [glassZ,report.glassDepth+38.4]])assert.ok(Math.abs(a-b)<1e-5)
assert.ok(statue.rms<5 && statue.points.length===24)
assert.ok(report.views['33:42'].rms<2&&report.views['33:42'].doorRMS<6.1)
for(const key of ['ca3.jpg','ca4.jpg','ca5.jpg','ch15.jpg'])assert.ok(report.views[key].rms<2.6)

const face=new T.Triangle(),tmp=new T.Vector3()
const marks=statue.points.map(({feature,world})=>({feature,p:new T.Vector3(...world),min:Infinity}))
for(const draw of [masonry,catherine,screen,bishop,canopies]){
  const k=workshop(new Proxy({},{get:()=>new T.MeshBasicMaterial()}),'part')
  if(draw===bishop||draw===canopies)draw(k)
  else draw(frame(k))
  const group=new T.Group()
  k.finish(group)
  const errors={}
  let count=0,zero=0,maxUV=0
  for(const obj of group.children){
    const {index,attributes}=obj.geometry,{position,uv}=attributes
    const tag=obj.name.slice(obj.name.lastIndexOf(' ')+1)
    const textured=['mitreMarble','exitCatherine','exitPortal'].includes(tag)
    for(const data of Object.values(attributes))assert.ok(data.array.every(Number.isFinite))
    if(textured)for(const v of uv.array)maxUV=Math.max(maxUV,-v,v-1)
    const fetch=(v,i)=>v.fromBufferAttribute(position,index.array[i])
    for(let i=0;i<index.count;i+=3){
      fetch(face.a,i)
      fetch(face.b,i+1)
      fetch(face.c,i+2)
      count++
      if(face.getArea()<1e-12){zero++;errors[tag]=(errors[tag]||0)+1;continue}
      if(tag==='mitreMarble')for(const q of marks){
        face.closestPointToPoint(q.p,tmp)
        q.min=Math.min(q.min,q.p.distanceTo(tmp))
      }
    }
  }
  console.log(draw.name,count,zero,errors,'UV outside',maxUV)
  assert.ok(count>100)
  assert.equal(zero,0)
  assert.equal(maxUV,0)
}
console.log('Fitted landmark to closest projected surface in mm',
  Object.fromEntries(marks.map(q=>[q.feature,Math.round(q.min*1000)])))
// Internal consistency only. These distances compare the traced and fitted
// models, not the stone itself.
for(const q of marks)assert.ok(q.min<.025,'Missing feature '+q.feature)
