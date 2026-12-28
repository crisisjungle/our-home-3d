// Numbering, skin orientation, dimension and footprint checks. The exterior
// templates use the same coordinate frame at every level of detail.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import * as T from 'three'
import {paneFraction} from '../../../web/europe/inside/aisles/north-lights.js'
import {sites,windows,naveLight} from '../../../web/europe/inside/aisles/register.js'
import {aisleBlocks,candles,footprint} from '../../../web/europe/inside/aisles/access.js'
import {altars} from '../../../web/europe/inside/aisles/altars.js'
import {fileURLToPath} from 'node:url'
import {build} from 'esbuild'
import {createHash} from 'node:crypto'
import {monuments} from '../../../web/europe/inside/aisles/monuments.js'
import {southMonuments,visconti} from '../../../web/europe/inside/aisles/south.js'
import {brassLine,meridian} from '../../../web/europe/inside/aisles/meridian.js'
import {workshop} from '../../../web/europe/inside/stone.js'
import {lateral} from '../../../web/europe/milan/lateral.js'
import {Stone,AISLE,GLASS} from '../../../web/europe/milan/stone.js'

const base=new URL('../../../web/europe/inside/aisles/',import.meta.url)
// The baptistery now includes the measured reliefs of fonte/panels.bin.
// Load the binary and its source map as the renderer and fonte/check.mjs do.
const fixture=await build({
  entryPoints:[fileURLToPath(new URL('baptistery.js',base))],
  platform:'node',format:'esm',bundle:true,write:false,target:'es2022',
  loader:{'.bin':'binary','.webp':'dataurl'}
})
const {baptistery}=await import('data:text/javascript;base64,'+
  Buffer.from(fixture.outputFiles[0].contents).toString('base64'))
const metadata=name=>JSON.parse(fs.readFileSync(new URL(name,import.meta.url)))
const measures=metadata('plates.json'),art=metadata('altars.json')
const credits=fs.readFileSync(new URL('CREDITS.txt',base),'utf8')
const inventory=[1,2,3,4,5,6,7,8,9,10,14,15,16,24,25,26,30,31,32,33,34,35,36,37,38,39]
const near=(a,b)=>assert.ok(Math.abs(a-b)<.00005,a+' and '+b+' disagree')
assert.deepEqual(sites.map(o=>o.n).sort((a,b)=>a-b),inventory)
assert.equal(new Set(sites.map(o=>o.x+'/'+o.z)).size,26)
assert.equal(Object.keys(measures.windows).length,26)
const rects=[]
for(const site of sites){
  const {n,x,z,dx,dz,ox,oz}=site
  const info=windows[n]
  assert.equal(dx*oz-dz*ox,1)
  assert.equal(dx*ox+dz*oz,0)
  assert.equal(info.lights,[10,14,26,30].includes(n)?4:3)
  assert.ok(info.apex<31.2&&info.bottom>=5.26)
  if(n===24)assert.equal(info.plate,undefined)
  if(info.plate){
    const [l,b,w,h]=info.plate
    assert.ok(l>0&&b>0&&l+w<1&&b+h<1)
    for(const [a,y,i,j] of rects)assert.ok(a+i<l||l+w<a||y+j<b||b+h<y,'Overlap at V'+n)
    rects.push(info.plate)
  }
  if(footprint[n]){
    const blocked=(u,d)=>aisleBlocks(x+u*dx+d*ox,z+u*dz+d*oz)
    const [w,d]=footprint[n]
    for(const u of [-w/2,0,w/2])assert.ok(blocked(u,d),'Unblocked gate at V'+n)
    for(const [u,,far] of candles[n]||[])assert.ok(blocked(u,far),'Unblocked stand at V'+n)
    assert.ok(!blocked(0,d+1.4),'Blocked aisle at V'+n)
  }
}
const references=metadata('fields.json')
let panelCount=0,sampleCount=0
for(const [n,{panels,rings}] of Object.entries(references)){
  assert.ok(measures.windows[n].study&&windows[n].plate)
  panelCount+=panels.length
  for(const strip of panels){
    sampleCount+=strip.length
    for(const [x,y,index,fill] of strip)assert.ok(x>=0&&x<=100&&y>=0&&y<=100&&index>=0&&index<=35&&fill>=25&&fill<=123)
  }
  assert.ok(n==='38'||rings.length>=12)
}
assert.equal(panelCount,119)
assert.equal(sampleCount,2944)
assert.equal(rects.length,24)
near(windows[25].width,3.04)
near(windows[25].height,20.98)
assert.ok(windows[25].plate)
const station=metadata('west.json').fittings['5']
near(station.offset,-2.16)
near(station.adjacent.editto.offset,2.16)
for(const file of [measures,art,metadata('north.json'),metadata('west.json')]){
  for(const item of Object.values(file.sources)){
    assert.ok(credits.includes(item.url),item.url)
    assert.ok(credits.includes(item.license))
    assert.match(item.sha256,/^[0-9a-f]{64}$/)
  }
}
for(const level of [0,1,2]){
  const templates=new Map(),mason=new Stone(level,templates)
  lateral(mason,true)
  lateral(mason,false)
  let checks=0,paired=0
  for(const site of sites){
    const {n,x,z}=site,info=windows[n]
    const part=templates.get('侧廊花窗 V'+n)
    if(info.sacristy){assert.equal(part,undefined);continue}
    const {position:p,milanUv:q}=part.geometry.attributes
    const nave=n<=8||n>=32
    const w=nave?naveLight(n).width:info.width
    if(nave)near(w,({2:2.63408,33:2.433,34:2.451,35:2.439,36:2.466,37:2.487,38:2.383,39:2.427})[n]??2.17)
    if(n===2){
      const cut=templates.get('侧廊外券 3.413/'+info.bottom+'/'+info.height+'/'+w)
      assert.equal(cut?.matrices.length,1)
      assert.notEqual(cut?.geometry,templates.get('侧廊外券 3.413/'+info.bottom+'/'+info.height)?.geometry)
    }
    const left=new T.Vector3(),right=new T.Vector3()
    for(let i=0;i<p.count;i++){
      if(q.getZ(i)!==(info.plate?AISLE:GLASS))continue
      const u=.5-p.getX(i)/w,v=paneFraction(nave?naveLight(n):info,p.getY(i))
      if(info.plate){
        const [a,b,c,d]=info.plate
        near(q.getX(i),a+c*u)
        near(q.getY(i),b+d*v)
      }
      const pt=left.fromBufferAttribute(p,i).applyMatrix4(part.matrices[0])
      if(nave){
        // Exactly the same 3-D glass plane on the nave sides. Test the
        // conversion by comparing the world positions, not just the UVs.
        const offset=(u-.5)*w
        right.set(x+site.dx*offset,p.getY(i),z-.511*site.oz)
        near(right.distanceTo(pt),0)
        paired++
      }
      checks++
    }
  }
  assert.ok(checks>=900&&paired>=630)
  console.log('LOD',level,checks,'vertices checked,',paired,'coincident inside and outside.')
}
const group=new T.Group(),mat=new T.MeshBasicMaterial({side:T.DoubleSide})
const counts={}
for(const [name,draw] of Object.entries({altars,baptistery,monuments,southMonuments,brassLine})){
  const kit=workshop(new Proxy({},{get:()=>mat}),name)
  const start=group.children.length
  draw(kit)
  kit.finish(group)
  counts[name]=group.children.slice(start).reduce((n,o)=>n+o.geometry.index.count/3,0)
}
near(meridian.length,55.07)
near(meridian.z-meridian.length,-28.71446)
near(meridian.hole[1],23.8188)
assert.equal(new Set(meridian.markers.flatMap(v=>v.slice(1))).size,11)
assert.ok(aisleBlocks(16,-19.2)&&!aisleBlocks(16,-16.46))
assert.ok(aisleBlocks(25.6,-27.73)&&!aisleBlocks(25.6,-27.51))
for(const x of [6.4,16,35.2])assert.ok(aisleBlocks(x,27.61)&&!aisleBlocks(x,27.26))
let faces=0
for(const o of group.children){
  const g=o.geometry
  faces+=g.index.count/3
  for(const a of Object.values(g.attributes))assert.ok(a.array.every(Number.isFinite),o.name)
  if(/\/ (aisleAltars|naveNorth|naveWest|agataCase|visconti)$/.test(o.name)){
    assert.ok(g.attributes.uv.array.every(t=>t>=0&&t<=1))
  }
}
const bytes=fs.readdirSync(base).filter(v=>v.endsWith('.webp')).reduce((a,f)=>a+fs.statSync(new URL(f,base)).size,0)
console.log(rects.length,'glass plates including studies,',panelCount,'measured fields,',
  sampleCount,'colour observations,',faces,'fittings faces,',bytes,'texture bytes')
// Before V6/V34 the legacy batch contained 155114 ordinary fittings
// plus 192302 baptistery faces. Keep both contributions explicit. The
// two screens and case add 10452 faces; cap the increase at 10500.
const {baptistery:font,...ordinary}=counts
const others=faces-font
console.log('Fitting faces by assembly',counts)
assert.equal(font,192302)
assert.ok(others>=12000&&others<300000)
// V02 previously contributed 14124 triangles. Measure the new case
// separately so the existing controls on the rest remain meaningful.
const v02=new T.Group(),caseKit=workshop(new Proxy({},{get:()=>mat}),'V02')
visconti(caseKit)
caseKit.finish(v02)
const redCase=v02.children.reduce((n,m)=>n+m.geometry.index.count/3,0)
console.log('Slab and two supports, excluding pitched effigy',redCase)
// Two distinct corner figures. The eagle, talons, angel's face,
// forearm and book edges add 49,198 faces over the first V02 study.
assert.equal(redCase,63204+49198)
assert.ok(others-redCase+14124<=155114+10500)
assert.ok(ordinary.altars<=96184+10500)
assert.equal(ordinary.monuments,2910)
assert.equal(ordinary.southMonuments-redCase,54780-14124)
assert.equal(ordinary.brassLine,1240)
// Optional regression against the measurements made immediately before
// the two grilles changed. Render batch order need not match. Keep this
// separate from the usual budget checks for future work on other bays.
if(process.argv.includes('--sixth-controls')){
  const digest=createHash('sha256')
  let retained=0
  const altars=group.children.filter(o=>o.name.startsWith('altars / '))
  for(const obj of altars.sort((a,b)=>a.name.localeCompare(b.name))){
    const {attributes:{position:p,color:c,uv},index}=obj.geometry
    const buffer=[]
    for(let j=0;j<index.count;j+=3){
      const tri=[index.getX(j),index.getX(j+1),index.getX(j+2)]
      if(tri.some(i=>Math.abs(p.getX(i)-54.4)<=4.8))continue
      for(const i of tri)buffer.push(p.getX(i),p.getY(i),p.getZ(i),
        c.getX(i),c.getY(i),c.getZ(i),uv.getX(i),uv.getY(i))
      retained++
    }
    digest.update(new Float32Array(buffer))
  }
  assert.equal(retained,63862)
  assert.equal(digest.digest('hex').slice(0,16),'7c037f3b9543ef35')
  console.log('Other altar triangles checked',retained)
}
const westSize=fs.statSync(new URL('west.webp',base)).size
assert.ok(westSize<2.6*1024*1024)
const local=['visconti.webp','lowGlass2.webp'].reduce((n,f)=>n+fs.statSync(new URL(f,base)).size,0)
assert.ok(local<768*1024)
assert.ok(bytes-westSize-local<10*1024*1024)
