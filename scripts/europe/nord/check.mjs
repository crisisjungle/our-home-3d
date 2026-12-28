import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import * as T from 'three'
import {build} from 'esbuild'
import {workshop} from '../../../web/europe/inside/stone.js'

const source=new URL('../../../web/europe/inside/nord/',import.meta.url)
const data=name=>JSON.parse(fs.readFileSync(new URL(name,import.meta.url)))
const report=data('survey.json'),credits=fs.readFileSync(new URL('CREDITS.txt',source),'utf8')
const sources=data('sources.json')
for(const {url,author}of Object.values(sources))assert.ok(credits.includes(url)&&credits.includes(author))
const bundle=await build({stdin:{resolveDir:fileURLToPath(source),contents:`
  export * from './index.js'
  export * from './filippo.js'
  export * from './window.js'
  export * from './yard.js'
  export * from './crown.js'
  export * from './base.js'
  export * from './saints.js'
  export * from './inlay.js'
  `},platform:'node',bundle:true,write:false,format:'esm',target:'es2022',loader:{'.webp':'empty','.bin':'binary'}})
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const p=report.measures
for(const [i,j] of [[m.glass,83.2-p.axis],[m.wall,p.back],[m.sill,p.sill],[m.stage,p.ledgeY]])assert.ok(Math.abs(i-j)<.00007)
for(const v of Object.values(report.views)){
  if(v.altar)assert.ok(v.altar.rms<6&&v.altar.threeRms<12)
  if(v.leads)assert.ok(v.leads.rms<2.55)
}
assert.equal(report.views['sg63-1920.jpg'].leads.count,116)
assert.ok(report.views['sg63-1920.jpg'].leads.threeRms<1.32)
const face=new T.Triangle(),tmp=new T.Vector3()
const marks=[
 ['summit',0,p.summit,p.d+p.inset],['left',-p.r+p.jeromeX,p.head+p.jeromeY,p.d+p.offsetH],
 ['right',p.r+p.augX,p.head,p.d+p.offsetH],['wood',-.04,p.face,p.d+p.offsetH],
 ['heart',-.214,p.heart,p.d+p.offsetH],['step',p.stepMid+p.stepR,p.pavement,p.stepD],
 ['table',p.edge,p.table,p.front],['shelf',p.frR,p.frieze,p.frD],['doors',p.cab-p.axis,p.cabTop,p.cabD],
 ['pier',p.tab-p.axis,p.tabY,p.tabD],
].map(([label,...position])=>({label,pt:new T.Vector3(...m.world(...position)),d:Infinity}))
let count=0,zero=0,maxUV=0
for(const draw of [m.archintoWall,m.siena,m.altarpiece,m.saints,m.canopy,m.filippo,m.archintoFloor]){
  const k=workshop(new Proxy({},{get:()=>new T.MeshBasicMaterial()}),'north')
  if(draw===m.archintoFloor)draw(k,{lo:78.4,hi:88},{lo:-38.4,hi:-28.8},0xffffff)
  else if(draw===m.archintoWall)draw(k,78.4,88,0xffffff)
  else if(draw===m.siena||draw===m.filippo)draw(k)
  else draw(m.yard(k))
  const group=new T.Group()
  k.finish(group)
  const errors={}
  let n=0
  for(const obj of group.children){
    const {index,attributes}=obj.geometry,{position,uv}=attributes
    const tag=obj.name.slice(obj.name.lastIndexOf(' ')+1)
    for(const data of Object.values(attributes))assert.ok(data.array.every(Number.isFinite))
    if(['sienaMarble','sienaLights','archinto','filippoMarble'].includes(tag))for(const v of uv.array)maxUV=Math.max(maxUV,-v,v-1)
    const fetch=(v,i)=>v.fromBufferAttribute(position,index.array[i])
    for(let i=0;i<index.count;i+=3){
      fetch(face.a,i);fetch(face.b,i+1);fetch(face.c,i+2)
      n++
      if(face.getArea()<1e-12){zero++;errors[tag]=(errors[tag]||0)+1;continue}
      if(draw!==m.filippo&&draw!==m.archintoWall&&draw!==m.siena&&draw!==m.archintoFloor)for(const q of marks){
        face.closestPointToPoint(q.pt,tmp)
        q.d=Math.min(q.d,q.pt.distanceTo(tmp))
      }
    }
  }
  console.log(draw.name,n,errors)
  count+=n
}
console.log('triangles',count,'degenerate',zero,'UV excess',maxUV)
console.log('Nearest surface from fitted anchors, mm',Object.fromEntries(marks.map(q=>[q.label,Math.round(q.d*1000)])))
assert.equal(zero,0)
assert.equal(maxUV,0)
assert.ok(marks.every(q=>q.d<.08))
for(const x of [82,83.23,84.4])assert.ok(m.nordBlocks(x,-35.8)&&!m.nordBlocks(x,-35.149))

const monument=data('memorial.json')
assert.equal(monument.views['fil9.jpg'].altar.count,39)
assert.ok(monument.views['fil9.jpg'].altar.threeRms<12)
const ctr=monument.origin[2]
assert.ok(m.filippoBlocks(79.39,ctr-.385)&&m.filippoBlocks(79.051,ctr+1.13))
assert.ok(!m.nordBlocks(80.102,ctr)&&!m.filippoBlocks(79.51,ctr-1.428))

const app=await build({stdin:{resolveDir:fileURLToPath(source),contents:`
  export {windows,sites} from '../aisles/register.js'
  export * from './apostoli.js'
  `},platform:'node',bundle:true,write:false,format:'esm',target:'es2022',loader:{'.bin':'binary'}})
const m31=await import('data:text/javascript;base64,'+Buffer.from(app.outputFiles[0].contents).toString('base64'))
const aperture=m31.windows[31],wall=m31.sites.find(v=>v.n===31)
const local=(x,y,d)=>[wall.x+d,y,wall.z-x]
const normals=[]
const panes=[]
const facet={grid:(mat,u,v,fn)=>{
  assert.equal(mat,'apostoliLights')
  const a=fn(0,0),b=fn(1,1)
  assert.ok(Math.abs(a[2]-b[2]-.81)<1.e-5)
  assert.ok(Math.abs(b[1]-a[1]-1.17)<1.e-5)
  for(const point of [a,b])for(const q of point.slice(3,5))assert.ok(q>=0&&q<=1)
  panes.push([Math.round((a[1]-aperture.bottom)/1.17)+1,['a','b','c'][1+Math.round((wall.z-.5*(a[2]+b[2]))/aperture.step)]].join(''))
}}
const trace=(points,d,r)=>{
  assert.ok(r>0&&d>0)
  for(const pos of points)assert.ok(pos.every(Number.isFinite))
  normals.push(points.length)
}
m31.apostles(facet,aperture,local,trace,trace)
assert.deepEqual(panes,['2c','3c','4b','5b','4c','5c'])
assert.equal(aperture.width,3.1)
assert.equal(aperture.height,20.86)
console.log('V31 panels',panes.join(' '),'separate lead and tracery runs',normals.length)
