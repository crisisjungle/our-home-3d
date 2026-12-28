/* Local checks on the decoded 2 m survey corrections at runtime spacing,
 * the paired surface channels, tile joins and seeded rock instances.
 * node tests/iceland-east.cjs from the project root. */
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const {inflateSync}=require('node:zlib')
const {buildSync}=require('esbuild')
const root=resolve('web/iceland')
const bundle=buildSync({stdin:{resolveDir:root,contents:[
  "export {createGround} from './ground.js'",
  "export {eastSurvey,eastChips} from './eastern-cover.js'",
  "export {random} from '../outside-art.js'",
  "export {fragments} from './talus.js'"
].join('\n')},bundle:true,format:'cjs',target:'node20',platform:'node',
loader:{'.webp':'dataurl'},write:false})
const mod={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require)
const {createGround,eastSurvey,eastChips,fragments,random}=mod.exports
const patches=require(resolve(root,'detail.json')).filter(x=>x.kind==='eastern-gullies')
assert.equal(patches.length,1)
const patch=patches[0],terrain=createGround(),land=terrain.elevation
const offset=new Int8Array(inflateSync(Buffer.from(patch.offsets,'base64')))
const {e,n,pitch,nx,ny,unit}=patch
assert.deepEqual([e,n,pitch,nx,ny,unit],[474,1626,.5,245,845,.012])
assert.equal(offset.length,nx*ny)
let changed=0
for(let i=0;i<offset.length;i++){
  const u=i%nx,v=Math.floor(i/nx),x=e+pitch*u,z=n-pitch*v
  const h=terrain.stoneLayout(x,z),delta=land(x,z)-h
  assert(Math.abs(delta-unit*offset[i])<.00002,'Restored stone baseline does not match the correction')
  if(offset[i]){
    changed++
    assert(h>103&&h<181&&Math.abs(delta)<.98)
    assert(u>0&&v>0&&u<nx-1&&v<ny-1)
    assert(Math.abs(offset[i]-offset[i-1])<=7&&Math.abs(offset[i]-offset[i-nx])<=7)
  }
}
assert.equal(changed,21241)
const mix=eastSurvey(),base=new Int8Array([71,-11,-72,31])
const spots=new Float32Array([-510,land(510,1485),1485,-477,40,1370])
const samples=mix(spots,477,1370,510,1485,base)
assert.equal(samples.length,8)
assert.deepEqual([...samples.slice(0,2),...samples.slice(4,6)],[...base])
assert.deepEqual([...samples.slice(6)],[0,0])
assert.equal(mix(spots,-431,997,-266,1032,base),base)

// Store only indices on the eastern half-metre grid, independent of tile name.
const tiles=terrain.build(null)
const stride=971,seen=new Int32Array(stride*2275)
const pieces=[],visited=new Set()
let active=0,joins=0,expanded=0,bytes=0
tiles.traverse(o=>{
  if(!o.isMesh)return
  const g=o.geometry,{position:p,normal:t,uv1:f}=g.attributes
  if(visited.has(p.array))return
  visited.add(p.array)
  pieces.push({p,t,f})
  const used=new Uint8Array(p.count)
  if(g.index)for(const i of g.index.array)used[i]=1
  else used.fill(1)
  if(f?.itemSize===4){expanded++;bytes+=f.array.byteLength}
  function sample(a,k,b){return a&&b<a.itemSize?a.array[k*a.itemSize+b]:0}
  for(let i=0;i<p.count;i++){
    if(!used[i])continue
    const x=-p.getX(i),z=p.getZ(i),h=p.getY(i)
    if(x<270||x>755||z<803||z>1940||h<22||h>279)continue
    const u=2*(x-270),v=2*(z-803)
    if(!Number.isInteger(u)||!Number.isInteger(v))continue
    assert(Math.abs(land(x,z)-h)<.00001)
    if(sample(f,i,2)||sample(f,i,3)){
      active++
      assert(f.normalized&&h>=68&&h<=269)
    }
    const idx=u+stride*v,first=seen[idx]
    if(!first){
      assert(i<2**20&&pieces.length<2048)
      seen[idx]=(pieces.length<<20)+i
      continue
    }
    joins++
    const old=pieces[(first>>>20)-1],j=first&0xfffff
    assert.equal(old.p.getY(j),h)
    for(let b=0;b<3;b++)assert.equal(old.t.array[3*j+b],t.array[3*i+b])
    for(let b=0;b<4;b++)assert.equal(sample(old.f,j,b),sample(f,i,b))
  }
})
assert(expanded===65&&active>580000&&joins>19000&&bytes<3700000)

// Reproduce the separate random stream, then locate the same contiguous
// instances in the shared talus draw and check the base against the new ground.
const centres=[],lean=[],deposit=[]
eastChips(land,random(1470163),centres,lean,deposit)
const rocks=fragments(terrain,{}).geometry
const attrs=rocks.attributes,fr=attrs.fragment.array
const begin=fr.findIndex((x,i)=>i%4===0&&x===Math.fround(centres[0])&&fr[i+2]===Math.fround(centres[2]))
assert.equal(centres.length,1960*4)
assert(begin>=0&&begin+centres.length<=fr.length)
for(const [k,values] of [['fragment',centres],['lean',lean],['deposit',deposit]]){
  const attr=attrs[k],start=begin/4*attr.itemSize
  assert.deepEqual(attr.array.subarray(start,start+values.length),new Float32Array(values))
}
for(let i=begin;i<begin+centres.length;i+=4){
  const x=-fr[i],z=fr[i+2],r=fr[i+3],depth=land(x,z)-fr[i+1]
  assert(r>=.077&&r<=.56&&depth>.001&&depth<r*.166)
}
console.log('Eastern relief and rock anchors passed',{changed,active,joins,expanded,instances:centres.length/4})
