// Read back the actual signed attributes after the ground and ledge builders.
// Include both stitched vertices and geometry shared across levels of detail.
const assert=require('node:assert/strict')
const {buildSync}=require('esbuild')
const {resolve}=require('node:path')
const {createHash}=require('node:crypto')
const item={exports:{}}
const bundle=buildSync({stdin:{resolveDir:resolve(__dirname,'../web/iceland'),contents:`
  export {createGround} from './ground.js'
  export {ledges} from './ledges.js'
  export {tintBeds,southernBeds} from './bench.js'
  export {linkStation,linkEnd,roadside} from './road-profile.js'
  export {skyFraction} from './twilight.js'
  export {coastGeometry} from './headland.js'
  export {PerspectiveCamera,ShaderMaterial} from 'three'
  export {inflateMap} from './decode.js'
`},format:'cjs',platform:'node',target:'node20',bundle:true,write:false})
new Function('module','exports','require',bundle.outputFiles[0].text)(item,item.exports,require)
const {createGround,ledges,tintBeds,southernBeds,skyFraction,coastGeometry,
  PerspectiveCamera,ShaderMaterial,inflateMap}=item.exports
const {linkStation,linkEnd,roadside}=item.exports
const [endE,endN,endSin,endCos]=roadside(linkEnd,0)
const packed=require('../web/iceland/bench.json')
const east=require('../web/iceland/east-ridge.json')
const expected=new Int8Array(inflateMap(east.light).buffer)
const north=coastGeometry()
const crest=require('../web/iceland/head-grain.json')
const grain=new Int8Array(require('node:zlib').inflateSync(Buffer.from(crest.bytes,'base64')))
let northPixels=0,northZero=0
// North of the last southern station, the signed channels are separate
// measurements. Colour or grain can survive zero rock confidence.
function verifyCrest(e,n,attr,k){
  const u=(e-crest.e)/crest.pitch,v=(crest.n-n)/crest.pitch
  const x=Math.floor(u),y=Math.floor(v),a=u-x,b=v-y
  assert(x>=0&&y>=0&&x<crest.nx-1&&y<crest.ny-1)
  for(let c=0;c<3;c++){
    const at=(i,j)=>grain[3*(x+i+crest.nx*(y+j))+c]
    const top=at(0,0)*(1-a)+at(1,0)*a
    const bottom=at(0,1)*(1-a)+at(1,1)*a
    assert.equal(attr[k+c],Math.round(top*(1-b)+bottom*b)||0)
  }
  assert(attr[k+2]<=0)
  if(attr[k]||attr[k+1]||attr[k+2]){
    northPixels++
    if(!attr[k+2])northZero++
  }
}
const terrain=createGround()
const material=new ShaderMaterial({vertexShader:'attribute vec3 bedTint;'})
const tiles=terrain.build(material),cliff=ledges(terrain,material)
const map=southernBeds()
const {data:s,width:w,height:h}=map.image
const digest=a=>createHash('sha256').update(a).digest('hex')
// The scanline predictor restarts on every row. Check both base64 decoders.
const binary=require('node:zlib').inflateSync(Buffer.from(packed.bytes,'base64'))
assert.equal(digest(inflateMap(packed.bytes)),digest(binary))
const old=Object.getOwnPropertyDescriptor(Uint8Array,'fromBase64')
try{
  if(!old)Object.defineProperty(Uint8Array,'fromBase64',{configurable:true,value:t=>Buffer.from(t,'base64')})
  assert.equal(digest(inflateMap(packed.bytes)),digest(binary))
  delete Uint8Array.fromBase64
  assert.equal(digest(inflateMap(packed.bytes)),digest(binary))
}finally{
  if(old)Object.defineProperty(Uint8Array,'fromBase64',old)
  else delete Uint8Array.fromBase64
}
let coverage=0
for(let k=0;k<binary.length;k++){
  if(k%(w*4)>3)binary[k]+=binary[k-4]
  if(k%4===2&&binary[k])coverage++
}
assert.equal(digest(binary),digest(s))
assert(coverage>400000&&coverage<460000)
tintBeds(map,tiles,cliff)
let pins=0,joins=0,south=0,ledge=0,peak=0,gulf=0,rocks=0,shared=0
let verge=0
// Cloudy daylight reuses only the signed luminance. A valid confidence
// channel alone cannot reveal a missing or unsigned contrast channel.
const daylightRange=Array.from({length:5},()=>[0,0])
const levels=new Map(),registered=new Map(),rim=new Map(),seen=new Set()
function verifyVertex(e,z,n,signal,k){
  const u=(e-.23*(n-1024)+96)/.8-.5
  const v=(.62*(n-634)+.7846*(z-36)+18)/.8-.5
  assert(u>=0&&u<w-1&&v>=0&&v<h-1)
  const values=[0,0,0,0]
  for(let y=Math.floor(v);y<=Math.ceil(v);y++)for(let x=Math.floor(u);x<=Math.ceil(u);x++){
    const strength=(1-Math.abs(x-u))*(1-Math.abs(y-v))
    for(let i=0;i<4;i++)values[i]+=strength*s[(y*w+x)*4+i]
  }
  const [a,b,conf,depth]=values
  const d=Math.abs(529+4*depth-n)
  const f=Math.max(0,Math.min(1,(d-3.6)/5.5))
  const weight=conf/248*(1-f*f*(3-2*f))
  const exact=[(a-128)/236,(b-128)/120,1]
  for(let i=0;i<3;i++)assert(Math.abs(signal[k+i]/127-exact[i]*weight)<.0041)
  assert(d<9.1&&conf>0)
  pins++
}
function inspect(mesh){
  if(!mesh.isMesh)return
  const {position:pos,bedTint:bed,normal:norm}=mesh.geometry.attributes
  if(levels.has(pos)){
    shared++
    assert.equal(levels.get(pos),bed)
    return
  }
  levels.set(pos,bed)
  const isEast=mesh.name==='峡湾 · 东部岩脊'
  if(isEast||mesh.name==='峡湾外岸'){
    for(let k=0;k<pos.count;k++){
      const e=-pos.getX(k),n=pos.getZ(k),z=pos.getY(k)
      const x=(e-east.e)/east.step,y=(east.n-n)/east.step
      if(x<0||y<0||x>=east.nx||y>=east.ny)continue
      const index=x+y*east.nx
      assert(Number.isInteger(x)&&Number.isInteger(y))
      if(!isEast)assert(!x||!y||x===east.nx-1||y===east.ny-1,'overlap')
      if(!x||!y||x===east.nx-1||y===east.ny-1){
        const v=[z,norm.getX(k),norm.getY(k),norm.getZ(k)]
        if(!isEast)rim.set(index,v)
        else if(rim.has(index)){
          assert.deepEqual(rim.get(index),v)
          joins++
        }
      }
      if(isEast){
        assert.equal(terrain.elevation(e,n),z)
        assert(e*e+n*n>4100*4100)
        const i=3*index
        for(let j=0;j<3;j++)assert.equal(bed.array[3*k+j],expected[i+j])
        if(bed.array[3*k+2]<0)seen.add(index)
        gulf++
      }
    }
  }
  if(!bed)return
  assert.equal(bed.itemSize,3)
  assert.equal(pos.count,bed.count)
  const attr=bed.array
  // The Route 54 verge uses the same attribute on disjoint tiles.
  // Check its raw station and signed offset, including the last tangent.
  // The confidence component must never enable either face survey.
  if(attr instanceof Int16Array){
    assert(!bed.normalized&&!isEast&&mesh!==cliff)
    const start=verge
    for(let i=0;i<pos.count;i++){
      const e=-pos.getX(i),n=pos.getZ(i),k=i*3
      assert.equal(attr[k+2],0)
      let q
      if(e>=448&&e<=1456&&n<=-42&&n>=-592){
        q=linkStation(e,n)
        if(!q&&e>1310)q=[linkEnd+(e-endE)*endCos+(n-endN)*endSin,
          (n-endN)*endCos-(e-endE)*endSin]
      }
      if(!q){assert(!attr[k]&&!attr[k+1]);continue}
      assert(Math.abs(attr[k]-24*q[0])<=.5)
      assert(Math.abs(attr[k+1]-240*Math.max(-130,Math.min(130,q[1])))<=.5)
      verge++
    }
    assert(verge>start)
    return
  }
  assert(bed.normalized&&attr instanceof Int8Array)
  for(let i=0;i<pos.count;i++){
    const k=i*3
    const e=-pos.getX(i),n=pos.getZ(i),z=pos.getY(i)
    if(!isEast&&n>1594&&n<1900&&z>377&&e>204&&e<354){
      verifyCrest(e,n,attr,k)
      continue
    }
    if(!attr[k+2]){assert(!attr[k]&&!attr[k+1]);continue}
    if(isEast){assert(attr[k+2]<0);continue}
    assert(attr[k+2]>0&&z>=30&&n>=628&&n<=1594&&e<=615&&e>=-95)
    if(attr[k+2]>=56&&Math.abs(attr[k])>6){
      const band=z<119?0:z<173?1:z<270?2:z<347?3:4
      daylightRange[band][attr[k]>0?1:0]++
    }
    if(south%211===0)verifyVertex(e,z,n,attr,k)
    if(mesh===cliff)ledge++
    if(z>350)peak++
    if(z<110)rocks++
    if(mesh!==cliff&&Number.isInteger(e)&&Number.isInteger(n)){
      const key=(n-628)*1024+e
      const match=registered.get(key)
      if(match&&match[0]===z){
        assert(match[1]===attr[k]&&match[2]===attr[k+1]&&match[3]===attr[k+2])
      }else registered.set(key,[z,attr[k],attr[k+1],attr[k+2]])
    }
    south++
  }
}
tiles.traverse(inspect)
cliff.traverse(inspect)
assert.deepEqual(material.defaultAttributeValues.bedTint,[0,0,0])
const coast=north.attributes.position
let top=0
for(let i=0;i<coast.count;i++){
  const x=coast.getX(i),y=coast.getY(i),n=coast.getZ(i)
  assert(Math.hypot(x,n)>22350&&y>=0&&y<1300&&n>0)
  top=Math.max(top,y)
}
for(const index of north.index.array)assert(index<coast.count)
const camera=new PerspectiveCamera(42,16/9,1,32000)
camera.position.set(-40,92,189)
function meter(y){
  camera.lookAt(-200,y,1130)
  camera.updateMatrixWorld(true)
  return skyFraction(camera,terrain)
}
const pitch=[-905,-260,120,430,2010].map(meter)
assert(northPixels>5000&&northZero>500)
for(const [dark,light] of daylightRange)assert(dark>10000&&light>10000)
assert(verge>10000)
console.log({coverage,pins,joins,south,ledge,peak,rocks,shared,gulf,verge,northPixels,northZero,measured:seen.size,
  ridge:coast.count,triangles:north.index.count/3,top,pitch,daylightRange})
assert(pitch[0]===0&&pitch.at(-1)===1&&pitch[2]>0&&pitch[2]<1)
for(let k=1;k<pitch.length;k++)assert(pitch[k]>=pitch[k-1])
assert(pins>100&&joins>1100&&south>50000&&ledge>5000&&peak>5000&&rocks>5000)
assert(gulf>115000&&seen.size===18450&&coast.count===10785&&top>800)
map.dispose()
north.dispose()

