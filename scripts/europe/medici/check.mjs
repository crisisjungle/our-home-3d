// Validate the actual emitted geometry independently of WebGL and Chrome.
import {strict as assert} from 'node:assert'
import fs from 'node:fs'
import {fileURLToPath} from 'node:url'
import * as T from 'three'
import {build} from 'esbuild'
import {workshop} from '../../../web/europe/inside/stone.js'

const source=new URL('../../../web/europe/inside/medici/',import.meta.url)
const read=(name,base=import.meta.url)=>fs.readFileSync(new URL(name,base),'utf8')
const data=(name,base=import.meta.url)=>JSON.parse(read(name,base))
const report=data('survey.json'),credits=read('CREDITS.txt',source)
const sources=data('sources.json'),pairs=data('pairs.json')
for(const {url,author}of Object.values(sources))assert.ok(credits.includes(url)&&credits.includes(author))
for(const rec of pairs){
  assert.ok(rec.photo&&rec.credit.license&&rec.credit.page)
  assert.ok(rec.options.camera.eye.every(Number.isFinite)&&rec.options.camera.target.every(Number.isFinite))
  assert.ok(rec.options.fov>0&&rec.options.fov<150)
  assert.ok(rec.index>=190&&rec.index<=197)
}
assert.deepEqual([...new Set(pairs.map(v=>v.index))],[190,191,192,193,194,195,196,197])
const bundle=await build({stdin:{resolveDir:fileURLToPath(source),contents:`
  export * from './index.js'
  export * from './window.js'
  export * from './stone.js'
  export * from './base.js'
  export * from './orders.js'
  export * from './grille.js'
  export * from './cross.js'
  export * from './inlay.js'
  `},platform:'node',bundle:true,write:false,format:'esm',target:'es2022',loader:{'.webp':'empty','.bin':'binary'}})
const m=await import('data:text/javascript;base64,'+Buffer.from(bundle.outputFiles[0].contents).toString('base64'))
const p=report.metres
for(const key of Object.keys(p))assert.ok(Math.abs(m.p[key]-p[key])<.000001)
for(const [key,v]of Object.entries(report.views)){
  assert.ok(v.rms<6.7&&v.threeRms<(key==='facade'?15:7.4))
}
assert.equal(report.views.ja11.count,118)
assert.ok(report.views.ja11.threeRms<2.71)
const face=new T.Triangle(),tmp=new T.Vector3()
const marks=[
  ['summit',0,p.roof,p.front+.027],['mensa',p.tableW,p.table,p.tableD],
  ['shaft',p.big,p.neck,p.front+.05],['step',p.stepN,p.floor,p.stepD],
  ['plaque',-p.slab,p.slabH,.042],['dome',0,p.niche,p.back+.07],
  ['side',p.spur,p.spurY,p.back+.054],['gate',p.gateX,p.lip,p.grille],
  ['pillar',-.396,4.576,.431],['emblem',-.256,4.466,.24],
  ['sill',p.light,p.sill,-p.recess],['window',p.light,p.sill+22.54,-p.recess],
  ['cross',p.centre,p.axis,p.stem],['left',p.centre-p.radius,p.axis,p.stem],
  ['right',p.centre+p.radius,p.axis,p.stem],['foot',p.centre,p.foot,p.stem]
].map(([label,...position])=>({label,pt:new T.Vector3(...m.P(...position)),d:Infinity}))

let count=0,zero=0,maxUV=0,area=0
const art=['mediciMarble','mediciCross','zaironStone','giacomoLight','giacomoLeft']
const bounds=new T.Box3()
const bronze=new Map()
const edge=(a,b)=>{
  const l=a.toArray().join(','),r=b.toArray().join(',')
  const key=l<r?l+'|'+r:r+'|'+l
  bronze.set(key,(bronze.get(key)||0)+1)
}
for(const draw of [m.mediciWall,m.giacomo,m.foundation,m.orders,m.grille,m.crucifix,m.mediciFloor]){
  const k=workshop(new Proxy({},{get:()=>new T.MeshBasicMaterial()}),'south')
  if(draw===m.mediciFloor)draw(k,{lo:79,hi:87.4},{lo:29.4,hi:37.8},0xffffff)
  else if(draw===m.mediciWall)draw(k,78.4,93.265,0xffffff)
  else if(draw===m.giacomo)draw(k)
  else draw(m.workshop(k))
  const group=new T.Group()
  k.finish(group)
  const errors={}
  let n=0
  for(const obj of group.children){
    const {index,attributes}=obj.geometry,{position,uv}=attributes
    const tag=obj.name.slice(obj.name.lastIndexOf(' ')+1)
    for(const data of Object.values(attributes))assert.ok(data.array.every(Number.isFinite))
    if(art.includes(tag))for(const v of uv.array)maxUV=Math.max(maxUV,-v,v-1)
    const fetch=(v,i)=>v.fromBufferAttribute(position,index.array[i])
    for(let i=0;i<index.count;i+=3){
      fetch(face.a,i);fetch(face.b,i+1);fetch(face.c,i+2)
      n++
      if(face.getArea()<1e-12){zero++;errors[tag]=(errors[tag]||0)+1;continue}
      if(draw===m.mediciFloor){
        area+=face.getArea()
        assert.ok(face.a.y===0&&face.b.y===0&&face.c.y===0)
        assert.ok(face.getNormal(tmp).y>.999)
      }else if(draw!==m.mediciWall)for(const q of marks){
        face.closestPointToPoint(q.pt,tmp)
        q.d=Math.min(q.d,q.pt.distanceTo(tmp))
      }
      if(draw===m.crucifix&&tag==='mediciCross'){
        for(const a of [face.a,face.b,face.c])bounds.expandByPoint(a)
      }
      // Only the cast relief is closed. Exclude the separate support.
      if(draw===m.crucifix&&(tag==='mediciCross'||tag==='gold'&&i>=120)){
        edge(face.a,face.b);edge(face.b,face.c);edge(face.c,face.a)
      }
    }
  }
  console.log(draw.name,n,errors)
  count+=n
}
console.log('triangles',count,'degenerate',zero,'UV excess',maxUV,'tile m²',area)
console.log('Nearest surface from fitted anchors, mm',Object.fromEntries(marks.map(q=>[q.label,Math.round(q.d*1000)])))
const crossSize=bounds.getSize(new T.Vector3())
const holes=[...bronze.values()].filter(n=>n%2)
console.log('Cross (m)',crossSize.toArray(),'open edges',holes.length)
assert.ok(Math.abs(area-8.4**2)<.00014)
assert.ok(Math.abs(crossSize.x-2*p.radius)<.11)
assert.ok(Math.abs(crossSize.y-(p.apex-p.foot))<.12)
assert.ok(crossSize.z>.1&&crossSize.z<.36)
assert.equal(holes.length,0)
assert.equal(zero,0)
assert.equal(maxUV,0)
assert.ok(marks.every(q=>q.d<.083))
for(const x of [80.49,81.59,82.57,83.9,85.05,85.91]){
  assert.ok(m.mediciBlocks(x,35.185)&&!m.mediciBlocks(x,34.45))
}
for(const {options}of pairs){
  const [x,,z]=options.camera.eye
  assert.ok(!m.mediciBlocks(x,z))
}
const crossRows=read('crucifix.csv').trim().split('\n').slice(1)
assert.equal(crossRows.length,12)
const delta=crossRows.map(line=>{
  const [, , , , , x,y,u,v]=line.split(',').map(Number)
  return Math.hypot(x-u,y-v)
})
const rms=Math.sqrt(delta.reduce((sum,d)=>sum+d*d,0)/delta.length)
console.log('Oblique still (px)',{rms,max:Math.max(...delta)})
assert.ok(rms<8&&Math.max(...delta)<16)
