// Route 54 eastbound. Exercise the same settlement, water renderer, terrain,
// flight and pedestrian samplers. No browser, GPU or network is required.
const assert=require('node:assert/strict')
const {resolve}=require('node:path')
const mod={exports:{}}
const src=require('esbuild').buildSync({stdin:{resolveDir:resolve(__dirname,'../web/iceland'),contents:`
  export {createIceland,origin} from './scene.js'
  export {lagoonBands,lagoonLevel} from './saebol-lagoon.js'
  export {linkStation,roadside} from './road-profile.js'
  export {tryMooring,findMooring,en,threshold} from './mooring.js'
`},platform:'node',format:'cjs',target:'node20',loader:{'.webp':'empty'},write:false,bundle:true})
new Function('module','exports','require',src.outputFiles[0].text)(mod,mod.exports,require)
globalThis.document={
  createElement:()=>({getContext:()=>new Proxy({},{get:()=>()=>({width:32})})}),
  createElementNS:()=>({addEventListener(){},removeEventListener(){}})
}
globalThis.window=globalThis
globalThis.location={search:''}
const {createIceland,origin,lagoonBands,lagoonLevel,linkStation,roadside,tryMooring,findMooring,en,threshold}=mod.exports
const land=createIceland()
const {terrain,paths,scene}=land,{lagoon}=terrain
const at=(s,r)=>roadside(s,r).slice(0,2)
const flight=(e,n)=>[-e-origin.x,n-origin.z]
const {e,n,east,south,nx,ny,step}=lagoon
assert.equal(lagoon.kind,'saebol-lagoon')
assert.deepEqual([e,n,east,south,step],[656,-260,940,-480,1])
assert.equal(lagoonLevel,.65)
assert.equal(lagoonBands(408),null)
assert.equal(lagoonBands(659),null)

// The parent is a four-metre mesh. All above-water perimeter samples must
// be shared by the two meshes, including the three interpolated vertices.
const seam=new Map(),tile='54 号公路 · 浅水与石堤'
const key=(x,z)=>x-e+nx*(n-z)
for(let j=0;j<ny;j++)for(let i=0;i<nx;i++){
  if(i&&j&&i<nx-1&&j<ny-1)continue
  const x=e+i,z=n-j,h=lagoon.sample(x,z)
  if(h>.1)seam.set(key(x,z),{h,owners:new Set()})
}
let rocks=0,caps=0,roots=0,faces=0,swash=0
scene.traverse(mesh=>{
  if(!mesh.isMesh)return
  const {geometry,name}=mesh
  const {position:p,normal:t,margin}=geometry.attributes
  if(name==='54 号公路 · 海侧块石'){
    assert.equal(mesh.userData.footing,'rock')
    for(let i=0;i<p.count;i++){
      const x=-p.getX(i),z=p.getZ(i),y=p.getY(i)
      const [s,r]=linkStation(x,z)
      assert(Number.isFinite(s+r+y)&&Math.abs(r)>3.67,'Block through asphalt at '+[s,r])
      const gap=y-terrain.elevation(x,z)
      if(gap<-.08)roots++
      if(gap>.111)assert(land.heightAt(...flight(x,z))>=y-.001,'Missing flight clearance at '+[s,r])
      if(gap>.26&&i%79===0){
        const hit=paths.sample(x,z)
        assert(hit.kind==='rock'&&hit.h>=y-.005,'Missing rock contact at '+[s,r])
        caps++
      }
      rocks++
    }
    return
  }
  if(name!==tile&&name!=='教会山')return
  for(let i=0;i<p.count;i++){
    const x=-p.getX(i),z=p.getZ(i)
    if(x<e||x>east||z>n||z<south||x!==e&&x!==east&&z!==n&&z!==south)continue
    const q=seam.get(key(x,z))
    if(!q)continue
    const normal=[t.getX(i),t.getY(i),t.getZ(i)]
    assert.equal(p.getY(i),q.h,'Height discontinuity at '+[x,z])
    if(q.normal)assert.deepEqual(normal,q.normal,'Normal seam at '+[x,z])
    q.normal=normal
    q.owners.add(name)
  }
  if(name!==tile)return
  assert(margin.itemSize===4&&margin.normalized&&margin.count===p.count)
  for(let i=0;i<p.count;i++){
    const y=p.getY(i)
    if(y<0||y>.42)continue
    const [s,r]=linkStation(-p.getX(i),p.getZ(i))
    if(s<425||s>625||r<16)continue
    if(y<=.105){
      assert(margin.getZ(i)>.6,'Dry-looking wet shingle at '+[s,r])
      swash++
    }else if(y>.22)assert.equal(margin.getZ(i),0,'Wet stain above the tide')
  }
  const ix=geometry.index.array
  for(let i=0;i<ix.length;i+=3){
    const mid=f=>(p[f](ix[i])+p[f](ix[i+1])+p[f](ix[i+2]))/3
    assert(Math.abs(terrain.elevation(-mid('getX'),mid('getZ'))-mid('getY'))<.00001)
    faces++
  }
})
assert(seam.size>600&&faces>80000)
for(const [id,q] of seam)assert.equal(q.owners.size,2,'Unpaired seam vertex '+id)
assert(rocks>50000&&roots>12000&&caps>150&&swash>150)

// Seaward toe. The former transition into the four-metre mesh rose
// behind the last observation and formed pointed spits every few metres.
const shore=[]
for(let s=425;s<=625;s+=.5){
  const height=r=>terrain.elevation(...at(s,r))
  let a=16,b=27
  assert(height(a)>height(18)&&height(18)>height(20),'Reverse slope at '+s)
  assert(height(a)>.1&&height(b)<-.1,'Missing waterline at '+s)
  for(let j=0;j<12;j++){
    const r=(a+b)/2
    if(height(r)>0)a=r
    else b=r
  }
  shore.push((a+b)*.5)
  if(s%10===0){
    const wet=at(s,b+2)
    assert(land.waterAt(...flight(...wet))&&!lagoon.wet(...wet),'Sea mislabelled as pond at '+s)
    assert.equal(tryMooring(paths,...wet,0),null)
  }
}
let tip=0
for(let i=4;i<shore.length-4;i++){
  const bend=shore[i]-(shore[i-4]+shore[i+4])*.5
  tip=Math.max(tip,Math.abs(bend))
}
assert(tip<.3,'Triangular shoreline by '+tip+' m')
assert(Math.abs(shore.toSorted((a,b)=>a-b)[200]-20.5)<.3,'Coastal width changed')

// Check actual water triangles. A dry outer edge lets the bed itself cut
// the shoreline and prevents a straight edge or hole appearing in the pool.
const pool=scene.getObjectByName('54 号公路 · 堤后浅水').geometry
const {position:p,sounding}=pool.attributes,ix=pool.index.array
const edges=new Map()
let wet=0
for(let i=0;i<p.count;i++){
  const x=-p.getX(i),z=p.getZ(i),depth=lagoonLevel-terrain.elevation(x,z)
  assert(Math.abs(p.getY(i)-lagoonLevel)<1e-6&&Math.abs(sounding.getX(i)-depth)<1e-6)
  assert.equal(lagoon.wet(x,z),depth>0)
  assert.equal(lagoon.pool(x,z),depth>0?lagoonLevel:undefined)
  if(depth>0)wet++
}
for(let i=0;i<ix.length;i+=3){
  const a=ix[i],b=ix[i+1],c=ix[i+2]
  assert(Math.max(sounding.getX(a),sounding.getX(b),sounding.getX(c))>0)
  assert.equal((p.getX(c)-p.getX(a))*(p.getZ(b)-p.getZ(a))-
    (p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a)),1)
  for(const [u,v] of [[a,b],[b,c],[c,a]]){
    const id=Math.min(u,v)*p.count+Math.max(u,v)
    edges.set(id,(edges.get(id)||0)+1)
  }
}
let rim=0
for(const [id,count] of edges){
  if(count===2)continue
  assert.equal(count,1)
  assert(Math.max(sounding.getX(Math.floor(id/p.count)),sounding.getX(id%p.count))<0,'Exposed pool edge')
  rim++
}
assert(wet>3000&&wet<4100&&rim>350)
// Two lobes separated by a grassy spur, with a continuous wet throat.
for(const s of [480,580])assert(lagoon.wet(...at(s,-33)))
assert(!lagoon.wet(...at(533,-33)))
assert(lagoon.wet(...at(533,-22)))
for(const s of [415,640])assert(!lagoon.wet(...at(s,-22)))

// Both shoulders cross the bridge approach and the 4 m / 1 m seams.
// Previously the landward lane was blocked between stations 68 and 145.
let steps=0,rise=0
for(const r of [-3.3,0,3.3])for(const [from,to] of [[52,220],[220,52],[352,700],[700,352]]){
  let prev=paths.sample(...at(from,r))
  const count=Math.ceil(Math.abs(to-from)/.08)
  for(let i=1;i<=count;i++){
    const s=from+(to-from)*i/count,[x,z]=at(s,r)
    const hit=paths.walk(x,z,prev,x-prev.e,z-prev.n)
    assert(hit&&hit.kind==='road'&&Math.abs(hit.h-hit.bed-.092)<.001,'Blocked or buried lane at '+[s,r])
    rise=Math.max(rise,Math.abs(hit.h-prev.h))
    prev=hit
    steps++
  }
}
assert(rise<.013,'Abrupt step on the asphalt')
for(let s=52;s<=700;s++){
  const y=r=>terrain.elevation(...at(s,r))
  assert(Math.abs(y(3)-y(-3))<.32,'Excess crossfall at '+s)
}

// Approach the visible shoreline from both banks. The first refused step
// must actually enter water. The ship uses its own shifted scene origin.
let banks=0,landings=0
for(const s of [432,450,475,498,532,550,593,615,625]){
  const [toe,mark,near,far,grass]=lagoonBands(s),middle=(near+far)/2
  assert(-4>toe&&toe>mark&&mark>near&&near>far&&far>grass)
  assert(!lagoon.wet(...at(s,15))&&!land.waterAt(...flight(...at(s,0))))
  for(const [start,end,dir] of [[-3.3,near,-1],[grass-1,far,1]]){
    let prev=paths.sample(...at(s,start))
    for(let r=start+dir*.08;dir*(middle-r)>0;r+=dir*.08){
      const [x,z]=at(s,r),hit=paths.walk(x,z,prev,x-prev.e,z-prev.n)
      if(!hit){
        assert(lagoon.wet(x,z)&&Math.abs(r-end)<.45,'Obstruction before shore at '+[s,r])
        assert(!lagoon.wet(prev.e,prev.n))
        banks++
        break
      }
      assert(!lagoon.wet(x,z),'Walked into the pool at '+[s,r])
      prev=hit
    }
  }
  const pos=at(s,middle),hit=paths.sample(...pos)
  assert(hit.h<lagoonLevel&&hit.wet>=lagoonLevel)
  assert.equal(land.heightAt(...flight(...pos)),lagoonLevel)
  assert(land.waterAt(...flight(...pos)))
  assert.equal(tryMooring(paths,...pos,0),null)
  const site=findMooring(paths,...pos,0,75)
  assert(site&&Math.hypot(site.e-pos[0],site.n-pos[1])<=75,'No usable bank near '+s)
  for(const [x,z,,corners] of site.pads){
    for(const [u,v] of [[x,z],...corners.map(([a,,b])=>[a,b])]){
      const q=paths.sample(...en(site,u,v))
      assert(q.h>q.wet,'Wet support at '+[q.e,q.n])
    }
  }
  const exit=paths.sample(...en(site,threshold,-site.end-.3))
  assert(exit.h>exit.wet)
  landings++
}
assert.equal(banks,18)
land.dispose()
console.log('Route 54 east',{faces,seam:seam.size,rocks,caps,shore:shore.length,tip,swash,wet,rim,steps,rise,banks,landings})
