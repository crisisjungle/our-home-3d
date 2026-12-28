/* Exercise the actual imprint, visibility and ground-contact code. No film
 * files, online services or browser are required. */
const assert=require('node:assert/strict')
const {buildSync}=require('esbuild')
const {resolve}=require('node:path')
const bundle=buildSync({stdin:{contents:`
  export {createGround} from './ground.js'
  export {meadow,valleySurvey} from './fen.js'
  export {fragments} from './talus.js'
  export {surveyedRoads} from './field-lane.js'
  export {Scene,Vector3,PerspectiveCamera,ShaderMaterial} from 'three'
`,resolveDir:resolve(__dirname,'../web/iceland')},
  format:'cjs',target:'node20',platform:'node',write:false,bundle:true})
const mod={exports:{}}
new Function('module','exports','require',bundle.outputFiles[0].text)(mod,mod.exports,require)
const {createGround,meadow,valleySurvey,fragments,Scene,PerspectiveCamera,Vector3,ShaderMaterial}=mod.exports
const land=new ShaderMaterial()
const terrain=createGround(),blocks=terrain.build(land),h=terrain.elevation
const farm=blocks.getObjectByName('教会山 · 西南牧场')
const fields=terrain.fields
assert.equal(fields.length,2)
const key=(x,n)=>x*10000+n
const edges=new Map()
for(const f of fields){
  assert.equal(f.step,1)
  for(let j=0;j<f.ny;j++)for(let i=0;i<f.nx;i++){
    if(i>0&&j>0&&i+1<f.nx&&j+1<f.ny)continue
    const e=f.e+i,n=f.n-j
    const de=i===0?-1e-6:i+1===f.nx?1e-6:0
    const dn=j===0?1e-6:j+1===f.ny?-1e-6:0
    assert(Math.abs(h(e,n)-h(e+de,n+dn))<.0001)
    edges.set(key(-e,n),{levels:0})
  }
}
// An exact match matters at the two three-way junctions at E=-200.
function edge(p,n,k,flag){
  const x=p.getX(k),z=p.getZ(k),entry=edges.get(key(x,z))
  if(!entry)return
  assert.equal(p.getY(k),h(-x,z))
  const normal=[n.getX(k),n.getY(k),n.getZ(k)]
  if(entry.normal)assert.deepEqual(normal,entry.normal)
  entry.normal=normal
  entry.levels|=flag
}
for(const m of blocks.children)if(m.name==='教会山'||m.name==='教会山顶'){
  const {position,normal}=m.geometry.attributes
  for(const k of new Set(m.geometry.index.array))edge(position,normal,k,1)
}
const camera=new PerspectiveCamera(60,1,.5,32000)
blocks.updateMatrixWorld(true)
const faces=[0,0,0]
const shade=new Map()
for(const lod of farm.children){
  assert.equal(lod.levels.length,3)
  for(const [distance,fov,expected] of [[95,60,0],[350,60,1],[1200,60,2],[1200,15,1]]){
    camera.position.copy(lod.position)
    camera.position.y+=distance
    camera.fov=fov
    camera.updateProjectionMatrix()
    camera.updateMatrixWorld(true)
    lod.update(camera)
    assert.equal(lod.getCurrentLevel(),expected)
  }
  const {position:p,normal:n,uv:cover,uv1:field,contact}=lod.levels[0].object.geometry.attributes
  const west=p.getX(0),north=p.getZ(0),last=p.count-1
  const east=p.getX(last),south=p.getZ(last)
  for(const [i,{object:m}] of lod.levels.entries()){
    const {index,attributes}=m.geometry
    assert.equal(p,attributes.position)
    assert.equal(n,attributes.normal)
    assert.equal(contact,attributes.contact)
    assert.equal(m.material.defines.HAYFIELD,1)
    assert.equal(land.defines.HAYFIELD,undefined)
    assert.equal(m.material.uniforms,land.uniforms)
    const used=new Uint8Array(p.count)
    let doubleArea=0
    for(let k=0;k<index.count;k+=3){
      const a=index.getX(k),b=index.getX(k+1),c=index.getX(k+2)
      used[a]=used[b]=used[c]=1
      const ux=p.getX(b)-p.getX(a),uz=p.getZ(b)-p.getZ(a)
      const vx=p.getX(c)-p.getX(a),vz=p.getZ(c)-p.getZ(a)
      const area=uz*vx-ux*vz
      assert(area>0)
      doubleArea+=area
    }
    assert.equal(doubleArea,2*(west-east)*(north-south))
    for(let k=0;k<p.count;k++){
      const x=p.getX(k),z=p.getZ(k)
      const rim=x===west||x===east||z===north||z===south
      if(rim||field.array[2*k]>=59||cover.array[2*k]>=228)assert(used[k])
      if(rim)edge(p,n,k,2<<i)
      if(rim&&i===0){
        const coords=key(x,z),value=contact.array.subarray(4*k,4*k+4)
        if(shade.has(coords))assert.deepEqual(value,shade.get(coords))
        shade.set(coords,value)
      }
      if(i===0)assert.equal(p.getY(k),h(-x,z))
    }
    faces[i]+=index.count/3
  }
}
assert(edges.size>2200)
for(const item of edges.values())assert.equal(item.levels,15)
assert(faces[0]>360000&&faces[1]<.45*faces[0]&&faces[2]<.29*faces[0])

// Each of the four main lines must read as a physical cut on the same
// surface the ship uses. Preserve the two pale crossings in the film.
function cut(e,n){
  const f=fields.find(t=>t.contains(e,n))
  return f.sward[2*(e-f.e+f.nx*(f.n-n))]
}
for(const [e,n] of [[-365,1060],[-310,990],[-264,1000],[-211,1010]]){
  assert(cut(e,n)>120)
  assert((h(e-4,n)+h(e+4,n))*.5-h(e,n)>.17)
}
for(const [e,n] of [[-260,921],[-243,889]])assert.equal(cut(e,n),0)
let ways=0
// Use the route actually drawn at Háls. The old OSM line is several
// metres downhill and can now carry grass like the rest of the field.
for(const [,,line] of mod.exports.surveyedRoads){
  for(let j=1;j<line.length;j++){
    const [a,b]=line[j-1],[u,v]=line[j]
    const steps=Math.ceil(Math.hypot(u-a,v-b))
    for(let i=0;i<steps;i++){
      const e=a+(u-a)*i/steps,n=b+(v-b)*i/steps
      for(const f of fields)if(f.contains(e,n)){
        assert.equal(f.vegetation(e,n),0)
        assert.equal(cut(Math.round(e),Math.round(n)),0)
        ways++
      }
    }
  }
}
assert(ways>50)

const texture=valleySurvey(),eye={position:new Vector3()}
const reeds=meadow(new Scene(),{grass:{value:texture}},terrain)
const cache=reeds.group.children.flatMap(o=>o.children.map(m=>m.geometry))
function sample(e,n,z){
  eye.position.set(-e,h(e,n)+z,n)
  reeds.update(eye)
  if(!reeds.group.visible)return 0
  const counts=[0,0]
  let total=0
  for(const ring of reeds.group.children)if(ring.visible)for(const m of ring.children)if(m.visible){
    const geo=m.geometry,root=geo.attributes.root
    assert(geo.instanceCount<=root.count&&cache.includes(geo))
    for(let i=0;i<geo.instanceCount;i++){
      const x=-root.getX(i),y=root.getY(i),z=root.getZ(i)
      const f=fields.findIndex(t=>t.contains(x,z))
      assert(f>=0&&Math.abs(h(x,z)-y)<.0001&&fields[f].vegetation(x,z)>0)
      if(x>=-352&&x<=-336)counts[f]++
    }
    total+=geo.instanceCount
  }
  // A shared 16 m grass slot spans the gap between parcels.
  if(e===-341)assert(counts.every(count=>count>100))
  return total
}
const initial=sample(-341,1060,4)
assert(initial>10000&&initial<100000)
assert.equal(sample(-178,1130,180),0)
assert(sample(-83,1270,4)>1000)
assert.equal(sample(-341,1060,4),initial)
const stones=fragments(terrain,{})
const mesh=stones.getObjectByName('教会山 · 牧场裸石')
const {fragment:a,position:p,lean:l,deposit:d}=mesh.geometry.attributes
const count=a.count/37
assert(count>200&&count<360&&mesh.geometry.index.count===count*180)
for(let i=0;i<a.count;i+=37){
  const r=a.getW(i)
  assert(r>.2&&r<.9&&a.getY(i)<h(-a.getX(i),a.getZ(i))-.04)
  // Test every bottom ring against the ground after the vertex shader's
  // rotation, tilt and chip profile, including the sub-pixel fade.
  for(let j=i;j<i+36;j+=3)for(const amount of [1,.6,.15]){
    const crest=Math.min(p.getY(j),.52-.27*p.getX(j)+.13*p.getZ(j))
    const scale=1.247-.196*crest
    const dx=(l.getX(j)*p.getX(j)-l.getY(j)*p.getZ(j))*scale
    const dz=(l.getY(j)*p.getX(j)+l.getX(j)*p.getZ(j))*scale
    const x=a.getX(i)+r*amount*dx,z=a.getZ(i)+r*amount*dz
    const y=a.getY(i)+r*amount*(l.getW(j)*crest+d.getX(j)*dx+d.getY(j)*dz)-.07*r*(1-amount)
    assert(y<h(-x,z)-.02)
  }
}
const materials=new Set()
for(const root of [blocks,stones,reeds.group])root.traverse(o=>{
  o.geometry?.dispose()
  if(o.material)materials.add(o.material)
})
for(const material of materials)material.dispose()
texture.dispose()
console.log('Southwest field contacts, mesh LODs, seam vertices and track samples',{count,faces,edges:edges.size,ways})
